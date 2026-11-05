import { SignJWT, jwtVerify } from 'jose';

export type Role = 'admin' | 'viewer';

const secret = new TextEncoder().encode(process.env.AUTH_SECRET || 'fallback-secret-change-me');
const COOKIE_NAME = 'bi_session';

export async function createSessionToken(role: Role): Promise<string> {
  return await new SignJWT({ role })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(secret);
}

export async function verifySessionToken(token: string): Promise<Role | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload.role as Role;
  } catch {
    return null;
  }
}

export { COOKIE_NAME };