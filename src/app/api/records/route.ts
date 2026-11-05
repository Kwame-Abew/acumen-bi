import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCurrentOrgId } from '@/lib/get-org';

export async function GET(req: NextRequest) {
  const orgId = await getCurrentOrgId();
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = createAdminClient();
  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get('page') || '1');
  const search = searchParams.get('search') || '';
  const type = searchParams.get('type') || 'SALE';
  const branch = searchParams.get('branch') || 'All';
  const limit = 50; 
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data: datasets } = await supabase.from('datasets').select('id').eq('organization_id', orgId);
  if (!datasets || datasets.length === 0) return NextResponse.json({ records: [], total: 0, available_branches: [] });
  const datasetIds = datasets.map(d => d.id);

  const { data: branchData } = await supabase.rpc('get_distinct_filters', { target_org_id: orgId });
  const available_branches = branchData?.branches || [];

  let query = supabase.from('records').select('*', { count: 'exact' }).in('dataset_id', datasetIds).eq('record_type', type);
  if (branch !== 'All') query = query.eq('branch', branch);
  if (search) query = query.or(`product.ilike.%${search}%,employee.ilike.%${search}%,record_key.ilike.%${search}%,customer.ilike.%${search}%,supplier.ilike.%${search}%`);

  const { data: records, count, error } = await query.order('transaction_date', { ascending: false }).range(from, to);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ records: records || [], total: count || 0, available_branches });
}