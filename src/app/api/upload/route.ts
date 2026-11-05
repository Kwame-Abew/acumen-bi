import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCurrentOrgId } from '@/lib/get-org';

function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) chunks.push(array.slice(i, i + size));
  return chunks;
}

function parseNumber(val: any): number | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return val;
  const cleaned = String(val).replace(/[^0-9.-]+/g, '');
  const parts = cleaned.split('.');
  let finalNumStr = cleaned;
  if (parts.length > 2) finalNumStr = parts.slice(0, -1).join('') + '.' + parts[parts.length - 1];
  const num = parseFloat(finalNumStr);
  return isNaN(num) ? null : num;
}

function parseDate(val: any): string | null {
  if (!val) return null;
  if (typeof val === 'number') {
    const date = new Date(Math.round((val - 25569) * 86400 * 1000));
    return date.toISOString().split('T')[0];
  }
  const date = new Date(val);
  if (isNaN(date.getTime())) return null;
  return date.toISOString().split('T')[0];
}

export async function POST(req: NextRequest) {
  try {
    const orgId = await getCurrentOrgId();
    if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const formData = await req.formData();
    const file = formData.get('file') as File;
    const recordType = formData.get('recordType') as string;
    const mappingStr = formData.get('mapping') as string;
    
    if (!file || !recordType || !mappingStr) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });

    const mapping = JSON.parse(mappingStr);
    const supabase = createAdminClient();

    const { data: dataset, error: dsError } = await supabase
      .from('datasets').insert({ organization_id: orgId, name: `Upload ${new Date().toLocaleDateString()} - ${file.name}` }).select().single();
    if (dsError || !dataset) throw new Error(`Dataset failed: ${dsError?.message}`);

    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const storagePath = `${dataset.id}/${Date.now()}-${file.name}`;
    await supabase.storage.from('Excel-uploads').upload(storagePath, fileBuffer);

    const workbook = XLSX.read(fileBuffer, { type: 'buffer', cellDates: true });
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

    const mappedData = rows.map((row) => {
      const getValue = (field: string) => {
        const idx = headerIndexMap[field];
        return idx !== undefined ? row[idx] : null;
      };
      const rawObj = row.reduce((acc: any, cell: any, i: number) => { acc[headers[i]] = cell; return acc; }, {});

      return {
        dataset_id: dataset.id, record_type: recordType, record_key: getValue('record_key') ? String(getValue('record_key')) : null,
        transaction_date: parseDate(getValue('transaction_date')), sales_amount: parseNumber(getValue('sales_amount')),
        purchase_amount: parseNumber(getValue('purchase_amount')), cost_amount: parseNumber(getValue('cost_amount')),
        quantity: parseNumber(getValue('quantity')), customer: getValue('customer') ? String(getValue('customer')) : null,
        supplier: getValue('supplier') ? String(getValue('supplier')) : null, employee: getValue('employee') ? String(getValue('employee')) : null,
        product: getValue('product') ? String(getValue('product')) : null, category: getValue('category') ? String(getValue('category')) : null,
        branch: getValue('branch') ? String(getValue('branch')) : null, payment_method: getValue('payment_method') ? String(getValue('payment_method')) : null,
        expiry_date: parseDate(getValue('expiry_date')), batch_number: getValue('batch_number') ? String(getValue('batch_number')) : null,
        stock_quantity: parseNumber(getValue('stock_quantity')), to_branch: getValue('to_branch') ? String(getValue('to_branch')) : null,
        adjustment_direction: getValue('adjustment_direction') ? String(getValue('adjustment_direction')).toUpperCase() : null,
        adjustment_reason: getValue('adjustment_reason') ? String(getValue('adjustment_reason')) : null, raw: rawObj,
      };
    });

    const validRecords = mappedData.filter((r) => {
      const hasDate = r.transaction_date !== null || r.expiry_date !== null;
      const hasAmount = r.sales_amount !== null || r.purchase_amount !== null || r.quantity !== null;
      if (!hasDate || !hasAmount) return false;
      const rowText = Object.values(r).join(' ').toLowerCase();
      if (rowText.includes('grand total') || rowText.includes('subtotal')) return false;
      return true;
    });

    const chunks = chunkArray(validRecords, 500); 
    for (const chunk of chunks) {
      const { error: insertError } = await supabase.from('records').insert(chunk);
      if (insertError) throw new Error(`Insert failed: ${insertError.message}`);
    }

    await supabase.from('dataset_files').insert({ dataset_id: dataset.id, file_name: file.name, storage_path: storagePath, row_count: validRecords.length });

    return NextResponse.json({ success: true, datasetId: dataset.id, rowsInserted: validRecords.length });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}