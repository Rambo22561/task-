import crypto from 'crypto';
import { NextFunction, Request, Response, Router } from 'express';
import { z } from 'zod';

export interface ServerUserRecord {
  id: string;
  name: string;
  email: string;
  timezone: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicUserPayload {
  id: string;
  name: string;
  email: string;
  timezone: string;
  createdAt: string;
  updatedAt: string;
}

interface SessionRecord {
  userId: string;
  expiresAt: number;
}

const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_LOGIN_ATTEMPTS = 10;
const LOGIN_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

const usersByEmail = new Map<string, ServerUserRecord>();
const usersById = new Map<string, ServerUserRecord>();
const sessions = new Map<string, SessionRecord>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(60, 'Name is too long.'),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address.').max(120),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters.')
    .max(128, 'Password is too long.'),
  timezone: z.string().trim().min(1).max(80).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address.').max(120),
  password: z.string().min(1, 'Please enter your password.').max(128),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(60, 'Name is too long.'),
  timezone: z.string().trim().min(1, 'Timezone is required.').max(80),
});

function toPublicUser(user: ServerUserRecord): PublicUserPayload {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    timezone: user.timezone,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function hashPassword(password: string, saltHex: string): Promise<string> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, saltHex, 64, (err, derivedKey) => {
      if (err) return reject(err);
      resolve(derivedKey.toString('hex'));
    });
  });
}

async function verifyPassword(password: string, saltHex: string, storedHashHex: string): Promise<boolean> {
  const derivedHex = await hashPassword(password, saltHex);
  const derivedBuf = Buffer.from(derivedHex, 'hex');
  const storedBuf = Buffer.from(storedHashHex, 'hex');
  if (derivedBuf.length !== storedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(derivedBuf, storedBuf);
}

function createSessionToken(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, {
    userId,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return token;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function getAuthenticatedUser(req: Request): { user: ServerUserRecord; token: string } | null {
  const token = extractBearerToken(req);
  if (!token) return null;

  const session = sessions.get(token);
  if (!session) return null;

  if (Date.now() > session.expiresAt) {
    sessions.delete(token);
    return null;
  }

  const user = usersById.get(session.userId);
  if (!user) {
    sessions.delete(token);
    return null;
  }

  return { user, token };
}

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_LOGIN_ATTEMPTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

function clearRateLimit(key: string): void {
  loginAttempts.delete(key);
}

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  (req as Request & { authUser?: ServerUserRecord; authToken?: string }).authUser = auth.user;
  (req as Request & { authUser?: ServerUserRecord; authToken?: string }).authToken = auth.token;
  next();
}

export function createAuthRouter(): Router {
  const router = Router();

  router.post('/register', async (req: Request, res: Response) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message ?? 'Invalid registration details.';
      res.status(400).json({ error: firstError });
      return;
    }

    const { name, email, password, timezone } = parsed.data;
    if (usersByEmail.has(email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    try {
      const saltHex = crypto.randomBytes(16).toString('hex');
      const passwordHash = await hashPassword(password, saltHex);
      const now = new Date().toISOString();
      const userId = `usr_${crypto.randomUUID()}`;

      const record: ServerUserRecord = {
        id: userId,
        name,
        email,
        timezone: timezone || 'UTC',
        passwordSalt: saltHex,
        passwordHash,
        createdAt: now,
        updatedAt: now,
      };

      usersByEmail.set(email, record);
      usersById.set(userId, record);

      const token = createSessionToken(userId);
      res.status(201).json({
        token,
        user: toPublicUser(record),
      });
    } catch (error) {
      console.error('[JANAN Auth] Register error:', error);
      res.status(500).json({ error: 'Unable to create account right now.' });
    }
  });

  router.post('/login', async (req: Request, res: Response) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message ?? 'Invalid sign-in details.';
      res.status(400).json({ error: firstError });
      return;
    }

    const { email, password } = parsed.data;
    const rateKey = `${req.ip ?? 'local'}:${email}`;
    if (!checkRateLimit(rateKey)) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait a few minutes.' });
      return;
    }

    const user = usersByEmail.get(email);
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    try {
      const valid = await verifyPassword(password, user.passwordSalt, user.passwordHash);
      if (!valid) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      clearRateLimit(rateKey);
      const token = createSessionToken(user.id);
      res.json({
        token,
        user: toPublicUser(user),
      });
    } catch (error) {
      console.error('[JANAN Auth] Login error:', error);
      res.status(500).json({ error: 'Unable to sign in right now.' });
    }
  });

  router.get('/me', requireAuth, (req: Request, res: Response) => {
    const authUser = (req as Request & { authUser?: ServerUserRecord }).authUser!;
    res.json({ user: toPublicUser(authUser) });
  });

  router.patch('/profile', requireAuth, (req: Request, res: Response) => {
    const authUser = (req as Request & { authUser?: ServerUserRecord }).authUser!;
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message ?? 'Invalid profile details.';
      res.status(400).json({ error: firstError });
      return;
    }

    authUser.name = parsed.data.name;
    authUser.timezone = parsed.data.timezone;
    authUser.updatedAt = new Date().toISOString();

    res.json({ user: toPublicUser(authUser) });
  });

  router.post('/logout', requireAuth, (req: Request, res: Response) => {
    const authToken = (req as Request & { authToken?: string }).authToken;
    if (authToken) {
      sessions.delete(authToken);
    }
    res.json({ ok: true });
  });

  return router;
}
