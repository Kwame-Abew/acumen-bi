import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCurrentOrgId } from '@/lib/get-org';

export async function POST() {
  const orgId = await getCurrentOrgId();
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = createAdminClient();
  
  // Delete only the datasets belonging to THIS organization
  const { error } = await supabase.from('datasets').delete().eq('organization_id', orgId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}