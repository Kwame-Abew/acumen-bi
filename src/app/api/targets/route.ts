import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCurrentOrgId } from '@/lib/get-org';

export async function GET() {
  const orgId = await getCurrentOrgId();
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = createAdminClient();
  const { data: targets } = await supabase.from('targets').select('*').eq('organization_id', orgId).order('period_start', { ascending: false });
  const { data: filters } = await supabase.rpc('get_distinct_filters', { target_org_id: orgId });

  return NextResponse.json({ 
    targets: targets || [], 
    datasetId: orgId,
    available_years: filters?.years?.length > 0 ? filters.years : [new Date().getFullYear()],
    available_branches: filters?.branches || []
  });
}

export async function POST(req: NextRequest) {
  const orgId = await getCurrentOrgId();
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = createAdminClient();
  const { amount, periodStart, branch, periodType } = await req.json();

  const { error } = await supabase.from('targets').upsert({
    organization_id: orgId,
    period_type: periodType,
    period_start: periodStart,
    target_metric: 'SALES',
    target_amount: Number(amount),
    branch: (branch === 'All' || !branch) ? null : branch,
  }, { onConflict: 'organization_id,period_type,period_start,target_metric,branch' });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}