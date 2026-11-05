import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(req: NextRequest) {
  const { token } = await req.json();
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from('guest_links')
    .select('id, status')
    .eq('token', token)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Invalid link' }, { status: 401 });
  }

  if (data.status === 'PENDING') {
    return NextResponse.json({ error: 'PENDING', message: 'Waiting for Admin Approval' }, { status: 403 });
  }

  if (data.status === 'REJECTED') {
    return NextResponse.json({ error: 'Access Denied by Administrator' }, { status: 403 });
  }

  // If APPROVED, set the cookie
  const response = NextResponse.json({ success: true });
  response.cookies.set('bi_guest_token', token, {
    httpOnly: false, 
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  });

  return response;
}