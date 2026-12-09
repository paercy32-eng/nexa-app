import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { comparePassword, signSession } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();

    if (!username || !password) {
      return NextResponse.json({ error: 'Username and password required' }, { status: 400 });
    }

    // Find the admin in the database
    const { data: admin, error } = await supabaseAdmin
      .from('admins')
      .select('id, username, password_hash')
      .eq('username', username)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: `DB Error: ${error.message}` }, { status: 500 });
    }

    if (!admin) {
      return NextResponse.json({ error: 'Invalid username or password' }, { status: 401 });
    }

    // Verify the password hash
    const isValid = await comparePassword(password, admin.password_hash);
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid username or password' }, { status: 401 });
    }

    // Create the secure session token
    const token = await signSession({ userId: admin.id, phone: 'admin' });
    const res = NextResponse.json({ success: true });
    
    // Set the secure cookie
    res.cookies.set('nexa_admin_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 1 week
      path: '/',
    });

    return res;

  } catch (err: any) {
    return NextResponse.json({ error: `Server crash: ${err.message}` }, { status: 500 });
  }
}