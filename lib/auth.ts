import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { NextRequest } from 'next/server';

export const SESSION_COOKIE = 'nexa_session';
export const ADMIN_SESSION_COOKIE = 'nexa_admin_session';

if (!process.env.JWT_SECRET) {
  console.warn('⚠️ WARNING: JWT_SECRET is not set in environment variables!');
}

const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'fallback-secret-key');

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSession(payload: { userId: string; phone: string }): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(secret);
}

// Regular user session — rejects admin tokens
export async function verifySession(token: string) {
  try {
    const { payload } = await jwtVerify(token, secret);
    const data = payload as { userId: string; phone: string };
    if (data.phone === 'admin') return null;
    return data;
  } catch {
    return null;
  }
}

// Admin-only session
export async function verifyAdminSession(token: string) {
  try {
    const { payload } = await jwtVerify(token, secret);
    const data = payload as { userId: string; phone: string };
    if (data.phone !== 'admin' || !data.userId) return null;
    return data;
  } catch {
    return null;
  }
}

// Helper: read admin token from Authorization header first, then cookie
export async function getAdminSessionFromRequest(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const cookieToken = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  const token = bearerToken || cookieToken;
  if (!token) return null;
  return verifyAdminSession(token);
}