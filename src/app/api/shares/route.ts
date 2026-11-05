import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCurrentOrgId } from '@/lib/get-org';
import { v4 as uuidv4 } from 'uuid';

export async function GET() {
  const orgId = await getCurrentOrgId();
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = createAdminClient();
  const { data } = await supabase.from('guest_links').select('*').eq('organization_id', orgId).order('created_at', { ascending: false });
  return NextResponse.json({ links: data || [] });
}

export async function POST() {
  const orgId = await getCurrentOrgId();
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = createAdminClient();
  const token = uuidv4();
  const { data, error } = await supabase.from('guest_links').insert({ organization_id: orgId, token, status: 'PENDING' }).select().single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ link: data });
}

export async function PATCH(req: NextRequest) {
  const orgId = await getCurrentOrgId();
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = createAdminClient();
  const { id, status } = await req.json();
  const { error } = await supabase.from('guest_links').update({ status }).eq('id', id).eq('organization_id', orgId);
  
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest) {
  const orgId = await getCurrentOrgId();
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = createAdminClient();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  
  if (!id) return NextResponse.json({ error: 'Missing ID' }, { status: 400 });
  const { error } = await supabase.from('guest_links').delete().eq('id', id).eq('organization_id', orgId);
  
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}