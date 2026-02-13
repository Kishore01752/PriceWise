const API_BASE = import.meta.env.VITE_API_URL || '/api';

export interface User {
  id: string;
  email: string;
  name?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

async function parseJsonResponse(res: Response): Promise<Record<string, unknown>> {
  const text = await res.text();
  if (!text.trim()) {
    if (!res.ok) throw new Error('Server returned an empty response. Is the backend running?');
    return {};
  }
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error(res.ok ? 'Invalid server response' : text || 'Request failed');
  }
}

export const signup = async (
  email: string,
  password: string,
  name?: string
): Promise<AuthResponse> => {
  const res = await fetch(`${API_BASE}/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, name }),
  });
  const data = await parseJsonResponse(res) as AuthResponse & { error?: string };
  if (!res.ok) throw new Error(data.error || 'Signup failed');
  if (!data.token || !data.user) throw new Error('Invalid signup response');
  return data as AuthResponse;
};

export const login = async (email: string, password: string): Promise<AuthResponse> => {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await parseJsonResponse(res) as AuthResponse & { error?: string };
  if (!res.ok) throw new Error(data.error || 'Login failed');
  if (!data.token || !data.user) throw new Error('Invalid login response');
  return data as AuthResponse;
};
