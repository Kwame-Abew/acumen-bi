import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCurrentOrgId } from '@/lib/get-org';

export async function GET(req: NextRequest) {
  const orgId = await getCurrentOrgId();
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = createAdminClient();
  const { searchParams } = new URL(req.url);
  
  const module = searchParams.get('module') || 'SALE';
  const dateFrom = searchParams.get('date_from') || '1900-01-01';
  const dateTo = searchParams.get('date_to') || '2100-01-01';
  const branch = searchParams.get('branch') || 'All';
  const customer = searchParams.get('customer') || null;
  const employee = searchParams.get('employee') || null;
  const day = searchParams.get('day') || null;

  const { data: metrics, error } = await supabase.rpc('get_dashboard_metrics', {
    target_org_id: orgId,
    target_module: module,
    date_from: dateFrom,
    date_to: dateTo,
    target_branch: branch,
    target_customer: customer,
    target_employee: employee,
    target_day: day
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(metrics);
}