export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { cookies } from 'next/headers';
import { verifyAdminSession } from '@/lib/auth';

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = 'NUVITA-';
  for (let i = 0; i < 5; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// GET — list all gift codes
export async function GET(req: NextRequest) {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('nexa_admin_session')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const session = await verifyAdminSession(token);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { data, error } = await supabaseAdmin
      .from('gift_codes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return NextResponse.json({ codes: data ?? [] });
  } catch (err: any) {
    console.error('Admin giftcodes GET error:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

// POST — generate a new gift code
export async function POST(req: NextRequest) {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('nexa_admin_session')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const session = await verifyAdminSession(token);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const maxUses = Number(body.maxUses) || 10;

    // 5-minute expiration (as requested earlier)
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    const newCode = {
      code: generateCode(),
      amount: 0,
      max_uses: maxUses,
      times_used: 0,
      is_used: false,
      expires_at: expiresAt,
    };

    const { data, error } = await supabaseAdmin
      .from('gift_codes')
      .insert([newCode])
      .select('*');

    if (error) throw error;

    return NextResponse.json({ success: true, codes: data });
  } catch (err: any) {
    console.error('Generate codes error:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}