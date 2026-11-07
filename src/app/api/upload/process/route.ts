import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCurrentOrgId } from '@/lib/get-org';

function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) chunks.push(array.slice(i, i + size));
  return chunks;
}

const sanitizeString = (val: any) => val ? String(val).replace(/<[^>]*>?/gm, '').trim() : null;
const cleanNumber = (val: any) => {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return val;
  const cleaned = String(val).replace(/[^0-9.-]+/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
};
const cleanDate = (val: any) => {
  if (!val) return null;
  if (typeof val === 'number') return new Date(Math.round((val - 25569) * 86400 * 1000)).toISOString().split('T')[0];
  const date = new Date(val);
  return isNaN(date.getTime()) ? null : date.toISOString().split('T')[0];
};

export async function POST(req: NextRequest) {
  try {
    const orgId = await getCurrentOrgId();
    if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { storagePath, recordType, mapping, fileName } = await req.json();
    const supabase = createAdminClient();

    // 1. Create dataset
    const { data: dataset, error: dsError } = await supabase
      .from('datasets').insert({ organization_id: orgId, name: `Upload - ${fileName}` }).select().single();
    if (dsError || !dataset) throw new Error(`Dataset failed: ${dsError?.message}`);

    // 2. Download file from Supabase Storage
    const { data: fileData, error: downloadError } = await supabase.storage.from('Excel-uploads').download(storagePath);
    if (downloadError || !fileData) throw new Error(`Download failed: ${downloadError?.message}`);

    const buffer = Buffer.from(await fileData.arrayBuffer());

    // 3. Parse Excel
    const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
    if (rawData.length < 2) throw new Error('File is empty');

    const headers = rawData[0] as string[];
    const rows = rawData.slice(1);
    const headerIndexMap: Record<string, number> = {};
    
    for (const [targetField, excelHeader] of Object.entries(mapping)) {
      const idx = headers.indexOf(excelHeader as string);
      if (idx !== -1) headerIndexMap[targetField] = idx;
    }

    // 4. Transform Data
    const mappedData = rows.map((row) => {
      const getValue = (field: string) => headerIndexMap[field] !== undefined ? row[headerIndexMap[field]] : null;
      const rawObj = row.reduce((acc: any, cell: any, i: number) => { acc[headers[i]] = cell; return acc; }, {});

      return {
        dataset_id: dataset.id, record_type: recordType, 
        record_key: sanitizeString(getValue('record_key')),
        transaction_date: cleanDate(getValue('transaction_date')),
        sales_amount: cleanNumber(getValue('sales_amount')),
        purchase_amount: cleanNumber(getValue('purchase_amount')),
        cost_amount: cleanNumber(getValue('cost_amount')),
        quantity: cleanNumber(getValue('quantity')),
        customer: sanitizeString(getValue('customer')),
        supplier: sanitizeString(getValue('supplier')),
        employee: sanitizeString(getValue('employee')),
        product: sanitizeString(getValue('product')),
        category: sanitizeString(getValue('category')),
        branch: sanitizeString(getValue('branch')),
        payment_method: sanitizeString(getValue('payment_method')),
        expiry_date: cleanDate(getValue('expiry_date')),
        batch_number: sanitizeString(getValue('batch_number')),
        stock_quantity: cleanNumber(getValue('stock_quantity')),
        to_branch: sanitizeString(getValue('to_branch')),
        adjustment_direction: sanitizeString(getValue('adjustment_direction'))?.toUpperCase(),
        adjustment_reason: sanitizeString(getValue('adjustment_reason')),
        raw: rawObj,
      };
    }).filter((r) => {
      const hasDate = r.transaction_date !== null || r.expiry_date !== null;
      const hasAmount = r.sales_amount !== null || r.purchase_amount !== null || r.quantity !== null;
      if (!hasDate || !hasAmount) return false;
      const rowText = Object.values(r).join(' ').toLowerCase();
      if (rowText.includes('grand total') || rowText.includes('subtotal')) return false;
      return true;
    });

    // 5. Insert in chunks
    const chunks = chunkArray(mappedData, 1000); 
    for (const chunk of chunks) {
      const { error: insertError } = await supabase.from('records').insert(chunk);
      if (insertError) throw new Error(`Insert failed: ${insertError.message}`);
    }

    await supabase.from('dataset_files').insert({ dataset_id: dataset.id, file_name: fileName, storage_path: storagePath, row_count: mappedData.length });

    return NextResponse.json({ success: true, rowsInserted: mappedData.length });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}  