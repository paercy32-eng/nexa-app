import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { comparePassword, signSession } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = String(body.username || '').trim();
    const password = String(body.password || '');

    if (!username || !password) {
      return NextResponse.json({ error: 'Username and password required' }, { status: 400 });
    }

    const { data: admin, error } = await supabaseAdmin
      .from('admins')
      .select('id, username, password_hash')
      .eq('username', username)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: `DB Error: ${error.message}` }, { status: 500 });
    }

    if (!admin) {
      const { count, error: countErr } = await supabaseAdmin
        .from('admins')
        .select('id', { count: 'exact', head: true });

      return NextResponse.json(
        { error: `Invalid username or password (no row found; visible admins=${count ?? 'error:' + countErr?.message})` },
        { status: 401 }
      );
    }

    const isValid = await comparePassword(password, admin.password_hash);
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid username or password (hash mismatch)' }, { status: 401 });
    }

    const token = await signSession({ userId: admin.id, phone: 'admin' });
    const res = NextResponse.json({ success: true });

    res.cookies.set('nexa_admin_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    return res;
  } catch (err: any) {
    return NextResponse.json({ error: `Server crash: ${err.message}` }, { status: 500 });
  }
}