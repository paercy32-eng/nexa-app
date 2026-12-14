import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';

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

// Used for regular users
export async function verifySession(token: string) {
  try {
    const { payload } = await jwtVerify(token, secret);
    const data = payload as { userId: string; phone: string };
    
    // 👈 Regular user tokens must NOT be admin tokens
    if (data.phone === 'admin') return null;
    
    return data;
  } catch (error) {
    return null;
  }
}

// 👈 NEW: Used ONLY for admin routes
export async function verifyAdminSession(token: string) {
  try {
    const { payload } = await jwtVerify(token, secret);
    const data = payload as { userId: string; phone: string };
    
    // 👈 Must have admin marker and valid userId
    if (data.phone !== 'admin' || !data.userId) return null;
    
    return data;
  } catch (error) {
    return null;
  }
}