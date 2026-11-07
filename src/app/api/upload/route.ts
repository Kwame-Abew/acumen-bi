import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCurrentOrgId } from '@/lib/get-org';

function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) chunks.push(array.slice(i, i + size));
  return chunks;
}

// Security: Strip HTML tags to prevent XSS
function sanitizeString(val: any): string | null {
  if (val === null || val === undefined) return null;
  return String(val).replace(/<[^>]*>?/gm, '').trim();
}

export async function POST(req: NextRequest) {
  try {
    // 1. Secure the endpoint
    const orgId = await getCurrentOrgId();
    if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // 2. Parse JSON payload
    const body = await req.json();
    const { records, recordType, fileName } = body;

    // 3. Validation
    if (!Array.isArray(records) || records.length === 0) {
      return NextResponse.json({ error: 'No records provided' }, { status: 400 });
    }
    if (records.length > 50000) {
      return NextResponse.json({ error: 'Payload too large. Max 50,000 rows per upload.' }, { status: 413 });
    }

    const supabase = createAdminClient();

    // 4. Create Dataset Record
    const { data: dataset, error: dsError } = await supabase
      .from('datasets')
      .insert({ organization_id: orgId, name: `Upload - ${fileName || 'Data'}` })
      .select()
      .single();

    if (dsError || !dataset) throw new Error(`Dataset creation failed: ${dsError?.message}`);

    // 5. Secure and format the data
    const validRecords = records.map((r: any) => ({
      dataset_id: dataset.id,
      record_type: recordType,
      record_key: sanitizeString(r.record_key),
      transaction_date: r.transaction_date,
      sales_amount: Number(r.sales_amount) || null,
      purchase_amount: Number(r.purchase_amount) || null,
      cost_amount: Number(r.cost_amount) || null,
      quantity: Number(r.quantity) || null,
      customer: sanitizeString(r.customer),
      supplier: sanitizeString(r.supplier),
      employee: sanitizeString(r.employee),
      product: sanitizeString(r.product),
      category: sanitizeString(r.category),
      branch: sanitizeString(r.branch),
      payment_method: sanitizeString(r.payment_method),
      expiry_date: r.expiry_date,
      batch_number: sanitizeString(r.batch_number),
      stock_quantity: Number(r.stock_quantity) || null,
      to_branch: sanitizeString(r.to_branch),
      adjustment_direction: sanitizeString(r.adjustment_direction),
      adjustment_reason: sanitizeString(r.adjustment_reason),
      raw: r.raw,
    }));

    // 6. PARALLEL INSERTS (The Speed Hack)
    console.log(`[UPLOAD] Inserting ${validRecords.length} records in parallel...`);
    const chunks = chunkArray(validRecords, 500); 
    
    // Fire all database inserts at the exact same time
    const insertPromises = chunks.map(chunk => supabase.from('records').insert(chunk));
    const results = await Promise.all(insertPromises);

    // Check for any errors in the parallel inserts
    for (const res of results) {
      if (res.error) throw new Error(`Insert failed: ${res.error.message}`);
    }

    console.log('[UPLOAD] Success!');
    return NextResponse.json({ success: true, rowsInserted: validRecords.length });

  } catch (error: any) {
    console.error('[UPLOAD] CRITICAL ERROR:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}