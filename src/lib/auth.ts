import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const SECRET_KEY = new TextEncoder().encode(
  process.env.ADMIN_JWT_SECRET || 'dev_mohani_clinic_secure_jwt_secret_key_2026_minimum_32_chars'
);

export function validateAdminCredentials(username?: string, password?: string): boolean {
  const configuredUser = process.env.ADMIN_USERNAME;
  const configuredPass = process.env.ADMIN_PASSWORD;

  // In production, require explicitly configured environment variables.
  // In development, fall back to default only if not configured.
  const expectedUser = configuredUser || (process.env.NODE_ENV !== 'production' ? 'admin' : '');
  const expectedPass = configuredPass || (process.env.NODE_ENV !== 'production' ? 'MohaniGuelph2026!' : '');

  if (!expectedUser || !expectedPass) {
    return false;
  }

  return username === expectedUser && password === expectedPass;
}

export async function createAdminSessionToken(username: string): Promise<string> {
  return new SignJWT({ username, role: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('12h')
    .sign(SECRET_KEY);
}

export async function verifyAdminSession(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('mohani_admin_session')?.value;
    if (!token) return false;

    const { payload } = await jwtVerify(token, SECRET_KEY);
    return payload.role === 'admin';
  } catch {
    return false;
  }
}
