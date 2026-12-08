export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { cookies } from 'next/headers';
import { verifySession } from '@/lib/auth';

function generateCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'VASL-';
  for (let i = 0; i < 5; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export async function POST(req: NextRequest) {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('nexa_admin_session')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const session = await verifySession(token);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { maxUses } = await req.json();
    const codeMaxUses = Number(maxUses) || 10;

    // 👈 Calculate expiration time: Current time + 5 minutes
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    const newCode = {
      code: generateCode(),
      amount: 0, 
      max_uses: codeMaxUses,
      times_used: 0,
      is_used: false,
      expires_at: expiresAt // 👈 Save it to the database
    };

    const { data, error } = await supabaseAdmin
      .from('gift_codes')
      .insert([newCode])
      .select('*');

    if (error) throw error;

    return NextResponse.json({ success: true, codes: data });
  } catch (err) {
    console.error('Generate codes error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}