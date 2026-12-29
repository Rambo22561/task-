export interface AuthUserDTO {
  id: string;
  name: string;
  email: string;
  timezone: string;
  createdAt: string;
  updatedAt: string;
}

interface AuthSuccessResponse {
  token: string;
  user: AuthUserDTO;
}

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string };
    return data.error || fallback;
  } catch {
    return fallback;
  }
}

export async function registerAccount(payload: {
  name: string;
  email: string;
  password: string;
  timezone: string;
}): Promise<AuthSuccessResponse> {
  const response = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Unable to create account.'));
  }
  return (await response.json()) as AuthSuccessResponse;
}

export async function loginAccount(payload: {
  email: string;
  password: string;
}): Promise<AuthSuccessResponse> {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Invalid email or password.'));
  }
  return (await response.json()) as AuthSuccessResponse;
}

export async function updateAccountProfile(
  token: string,
  payload: { name: string; timezone: string },
): Promise<AuthUserDTO> {
  const response = await fetch('/api/auth/profile', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, 'Unable to update profile.'));
  }
  const data = (await response.json()) as { user: AuthUserDTO };
  return data.user;
}

export async function logoutAccount(token: string): Promise<void> {
  await fetch('/api/auth/logout', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}
