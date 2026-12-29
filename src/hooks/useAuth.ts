import { useCallback, useState } from 'react';
import { DEFAULT_USER_TIMEZONE } from '../config/constants';
import {
  AuthUserDTO,
  loginAccount,
  logoutAccount,
  registerAccount,
  updateAccountProfile,
} from '../repositories/authClient';

export const GUEST_USER_ID = 'local_guest';

export interface ActiveSession {
  user: AuthUserDTO | null;
  token: string | null;
  isGuest: boolean;
  activeUserId: string;
}

export function useAuth() {
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => setError(null), []);

  const register = useCallback(
    async (payload: { name: string; email: string; password: string; timezone?: string }) => {
      setSubmitting(true);
      setError(null);
      try {
        const result = await registerAccount({
          ...payload,
          timezone: payload.timezone || DEFAULT_USER_TIMEZONE,
        });
        setUser(result.user);
        setToken(result.token);
        setIsGuest(false);
        return result.user;
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unable to create account.';
        setError(message);
        throw err;
      } finally {
        setSubmitting(false);
      }
    },
    [],
  );

  const login = useCallback(async (payload: { email: string; password: string }) => {
    setSubmitting(true);
    setError(null);
    try {
      const result = await loginAccount(payload);
      setUser(result.user);
      setToken(result.token);
      setIsGuest(false);
      return result.user;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to sign in.';
      setError(message);
      throw err;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const updateProfile = useCallback(
    async (payload: { name: string; timezone: string }) => {
      if (!token) {
        throw new Error('Sign in required to update your profile.');
      }
      setSubmitting(true);
      setError(null);
      try {
        const updated = await updateAccountProfile(token, payload);
        setUser(updated);
        return updated;
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unable to update profile.';
        setError(message);
        throw err;
      } finally {
        setSubmitting(false);
      }
    },
    [token],
  );

  const logout = useCallback(async () => {
    const activeToken = token;
    setUser(null);
    setToken(null);
    setIsGuest(true);
    setError(null);
    if (activeToken) {
      try {
        await logoutAccount(activeToken);
      } catch {
        // Ignore network errors on logout
      }
    }
  }, [token]);

  const continueAsGuest = useCallback(() => {
    setUser(null);
    setToken(null);
    setIsGuest(true);
    setError(null);
  }, []);

  return {
    user,
    token,
    isAuthenticated: Boolean(user && token),
    isGuest,
    activeUserId: user ? user.id : GUEST_USER_ID,
    submitting,
    error,
    clearError,
    register,
    login,
    updateProfile,
    logout,
    continueAsGuest,
  };
}
