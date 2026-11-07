'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import * as XLSX from 'xlsx';
import { FileSpreadsheet, Upload, Trash2, AlertCircle, ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

const FIELD_CONFIG = {
  SALE: [
    { id: 'transaction_date', label: 'Transaction Date', required: true },
    { id: 'sales_amount', label: 'Amount (GHS)', required: true },
    { id: 'record_key', label: 'Invoice / Ref', required: false },
    { id: 'customer', label: 'Customer', required: false },
    { id: 'employee', label: 'Employee / Cashier', required: false },
    { id: 'branch', label: 'Branch', required: false },
    { id: 'cost_amount', label: 'Cost Amount (for profit calc)', required: false },
    { id: 'quantity', label: 'Quantity', required: false },
    { id: 'category', label: 'Category', required: false },
    { id: 'payment_method', label: 'Payment Method', required: false },
  ],
  PURCHASE: [
    { id: 'transaction_date', label: 'Purchase Date', required: true },
    { id: 'purchase_amount', label: 'Amount (GHS)', required: true },
    { id: 'record_key', label: 'PO Number', required: false },
    { id: 'supplier', label: 'Supplier', required: false },
    { id: 'branch', label: 'Destination (Branch/Warehouse)', required: false },
    { id: 'quantity', label: 'Quantity Received', required: false },
  ],
  EXPIRY: [
    { id: 'expiry_date', label: 'Expiry Date', required: true },
    { id: 'product', label: 'Product / Item', required: true },
    { id: 'stock_quantity', label: 'Stock Qty', required: true },
    { id: 'cost_amount', label: 'Price', required: true },
    { id: 'branch', label: 'Branch', required: false },
    { id: 'batch_number', label: 'Batch Number', required: false },
  ],
  TRANSFER: [
    { id: 'transaction_date', label: 'Transfer Date', required: true },
    { id: 'product', label: 'Product / Item', required: true },
    { id: 'quantity', label: 'Qty Transferred', required: true },
    { id: 'branch', label: 'From Branch (Source)', required: true },
    { id: 'to_branch', label: 'To Branch (Destination)', required: true },
    { id: 'cost_amount', label: 'Price', required: false },
    { id: 'record_key', label: 'Reference', required: false },
  ],
  ADJUSTMENT: [
    { id: 'transaction_date', label: 'Adjustment Date', required: true },
    { id: 'product', label: 'Product / Item', required: true },
    { id: 'quantity', label: 'Qty', required: true },
    { id: 'adjustment_direction', label: 'Direction (IN / OUT)', required: true },
    { id: 'branch', label: 'Branch', required: true },
    { id: 'cost_amount', label: 'Price', required: false },
    { id: 'adjustment_reason', label: 'Reason', required: false },
    { id: 'record_key', label: 'Reference', required: false },
  ],
};

type RecordType = 'SALE' | 'PURCHASE' | 'EXPIRY' | 'TRANSFER' | 'ADJUSTMENT';

// Browser-side data cleaners
const cleanNumber = (val: any) => {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return val;
  const cleaned = String(val).replace(/[^0-9.-]+/g, '');
  const parts = cleaned.split('.');
  let finalStr = cleaned;
  if (parts.length > 2) finalStr = parts.slice(0, -1).join('') + '.' + parts[parts.length - 1];
  const num = parseFloat(finalStr);
  return isNaN(num) ? null : num;
};

const cleanDate = (val: any) => {
  if (!val) return null;
  if (typeof val === 'number') {
    const date = new Date(Math.round((val - 25569) * 86400 * 1000));
    return date.toISOString().split('T')[0];
  }
  const date = new Date(val);
  if (isNaN(date.getTime())) return null;
  return date.toISOString().split('T')[0];
};

function UploadForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialType = (searchParams.get('type') as RecordType) || 'SALE';

  const [file, setFile] = useState<File | null>(null);
  const [recordType, setRecordType] = useState<RecordType>(initialType);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<any[][]>([]); // Store the raw excel data
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [notification, setNotification] = useState<{type: 'success' | 'error', message: string} | null>(null);

  useEffect(() => {
    const typeParam = searchParams.get('type') as RecordType;
    if (typeParam && ['SALE', 'PURCHASE', 'EXPIRY', 'TRANSFER', 'ADJUSTMENT'].includes(typeParam)) {
      setRecordType(typeParam);
      setMapping({});
    }
  }, [searchParams]);

  const handleTypeChange = (type: RecordType) => {
    setRecordType(type);
    setMapping({}); 
    setNotification(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (!uploadedFile) return;
    setFile(uploadedFile);
    setNotification(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      const data = new Uint8Array(event.target?.result as ArrayBuffer);
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 }) as any[][];
      
      if (jsonData.length > 0) {
        setHeaders(jsonData[0] as string[]);
        setRawRows(jsonData.slice(1)); // Save the rest of the rows for processing
      }
    };
    reader.readAsArrayBuffer(uploadedFile);
  };

  const handleImport = async () => {
    if (!file || isProcessing || rawRows.length === 0) return;
    setIsProcessing(true);
    setNotification(null);

    try {
      // 1. Map indices
      const headerIndexMap: Record<string, number> = {};
      for (const [targetField, excelHeader] of Object.entries(mapping)) {
        const idx = headers.indexOf(excelHeader as string);
        if (idx !== -1) headerIndexMap[targetField] = idx;
      }

      // 2. Parse and transform IN THE BROWSER
      const parsedRecords = rawRows.map((row) => {
        const getValue = (field: string) => {
          const idx = headerIndexMap[field];
          return idx !== undefined ? row[idx] : null;
        };
        const rawObj = row.reduce((acc: any, cell: any, i: number) => { acc[headers[i]] = cell; return acc; }, {});

        return {
          record_key: getValue('record_key'),
          transaction_date: cleanDate(getValue('transaction_date')),
          sales_amount: cleanNumber(getValue('sales_amount')),
          purchase_amount: cleanNumber(getValue('purchase_amount')),
          cost_amount: cleanNumber(getValue('cost_amount')),
          quantity: cleanNumber(getValue('quantity')),
          customer: getValue('customer'),
          supplier: getValue('supplier'),
          employee: getValue('employee'),
          product: getValue('product'),
          category: getValue('category'),
          branch: getValue('branch'),
          payment_method: getValue('payment_method'),
          expiry_date: cleanDate(getValue('expiry_date')),
          batch_number: getValue('batch_number'),
          stock_quantity: cleanNumber(getValue('stock_quantity')),
          to_branch: getValue('to_branch'),
          adjustment_direction: getValue('adjustment_direction')?.toUpperCase(),
          adjustment_reason: getValue('adjustment_reason'),
          raw: rawObj,
        };
      }).filter((r) => {
        const hasDate = r.transaction_date !== null || r.expiry_date !== null;
        const hasAmount = r.sales_amount !== null || r.purchase_amount !== null || r.quantity !== null;
        if (!hasDate || !hasAmount) return false;
        const rowText = JSON.stringify(r).toLowerCase();
        if (rowText.includes('grand total') || rowText.includes('subtotal')) return false;
        return true;
      });

      if (parsedRecords.length === 0) {
        throw new Error('No valid records found. Check your mapped columns.');
      }

      // 3. Send JSON to API
      const response = await fetch('/api/upload', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records: parsedRecords, recordType, fileName: file.name }) 
      });
      
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Upload failed');
      
      setNotification({ type: 'success', message: `Success! Inserted ${result.rowsInserted} rows. Redirecting...` });
      setFile(null); setHeaders([]); setRawRows([]); setMapping({});
      
      setTimeout(() => { router.push(`/workspace/data`); }, 2000);

    } catch (error: any) {
      setNotification({ type: 'error', message: error.message });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClearData = async () => {
    if (!confirm("Are you sure? This will delete ALL uploaded data and cannot be undone.")) return;
    setIsClearing(true);
    try {
      const res = await fetch('/api/clear', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to clear');
      setNotification({ type: 'success', message: 'All data cleared successfully!' });
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message });
    } finally {
      setIsClearing(false);
    }
  };

  const activeFields = FIELD_CONFIG[recordType] || [];
  const isValid = activeFields.length > 0 && activeFields.filter((f) => f.required).every((f) => mapping[f.id]);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Notification Banner */}
      <AnimatePresence>
        {notification && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className={`p-4 rounded-2xl flex items-center justify-between shadow-lg ${notification.type === 'success' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}
          >
            <div className="flex items-center gap-3">
              {notification.type === 'success' ? <CheckCircle2 className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
              <p className="font-bold text-sm">{notification.message}</p>
            </div>
            <button onClick={() => setNotification(null)} className="p-1 hover:bg-white/20 rounded-lg transition-colors">
              <XCircle className="w-5 h-5 opacity-70" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between mb-2">
        <div>
          <Link href="/workspace/data" className="text-sm font-bold text-slate-500 hover:text-indigo-600 flex items-center mb-2 transition-colors">
            <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Data Explorer
          </Link>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Import Data</h1>
          <p className="text-slate-500 font-medium mt-1">Upload your Excel files to update your workspace.</p>
        </div>
        <button onClick={handleClearData} disabled={isClearing} className="flex items-center px-4 py-2 text-sm font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 disabled:opacity-50 transition-colors shadow-sm">
          <Trash2 className="w-4 h-4 mr-2" /> {isClearing ? 'Clearing...' : 'Clear All Data'}
        </button>
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-8 rounded-3xl">
        <h2 className="text-xl font-bold text-slate-900 flex items-center mb-6">
          <Upload className="mr-2.5 h-5 w-5 text-indigo-500" /> Upload Excel File
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">1. Select File</label>
            <div className="border-2 border-dashed border-indigo-200/60 rounded-2xl p-8 text-center hover:bg-indigo-50/50 hover:border-indigo-400 transition-colors cursor-pointer group bg-white/50">
              <input type="file" accept=".xlsx, .xls" onChange={handleFileUpload} className="block w-full text-sm text-slate-500 file:mr-4 file:py-2.5 file:px-5 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 cursor-pointer shadow-sm" />
              <FileSpreadsheet className="w-10 h-10 text-indigo-200 mx-auto mt-4 group-hover:text-indigo-400 transition-colors" />
            </div>
            {file && <p className="mt-3 text-sm text-emerald-700 font-bold flex items-center bg-emerald-50 px-3 py-2 rounded-xl w-fit border border-emerald-100"><CheckCircle2 className="w-4 h-4 mr-2"/> {file.name}</p>}
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">2. Data Type</label>
            <div className="grid grid-cols-2 gap-2">
              {(['SALE', 'PURCHASE', 'EXPIRY', 'TRANSFER', 'ADJUSTMENT'] as RecordType[]).map((type) => (
                <button
                  key={type}
                  onClick={() => handleTypeChange(type)}
                  className={`py-3 px-4 rounded-xl text-sm font-bold border transition-all ${
                    recordType === type 
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-600/20' 
                      : 'bg-white/70 border-white/60 text-slate-600 hover:border-indigo-200 hover:bg-white'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {headers.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-3xl overflow-hidden">
          <div className="p-6 border-b border-white/60 bg-white/40 flex justify-between items-center">
            <div>
              <h2 className="font-bold text-slate-900 text-lg">3. Map Columns</h2>
              <p className="text-sm text-slate-500 font-medium mt-0.5">Match your Excel columns to the database fields.</p>
            </div>
            <span className="bg-white/80 border border-indigo-100 text-xs font-bold px-3 py-1.5 rounded-lg text-indigo-600 shadow-sm">
              {activeFields.length} fields available
            </span>
          </div>
          
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
            {activeFields.map((field) => (
              <div key={field.id} className="flex flex-col">
                <label className="text-sm font-bold text-slate-700 mb-1.5">
                  {field.label} {field.required && <span className="text-rose-500">*</span>}
                </label>
                <select
                  className="block w-full py-2.5 px-3 border border-white/60 bg-white/70 backdrop-blur-md rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm font-semibold text-slate-700 transition-all hover:bg-white"
                  value={mapping[field.id] || ''}
                  onChange={(e) => setMapping({ ...mapping, [field.id]: e.target.value })}
                >
                  <option value="">-- Ignore --</option>
                  {headers.map((header) => (
                    <option key={header} value={header}>{header}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div className="p-6 border-t border-white/60 bg-white/40 flex items-center justify-between">
            <p className={`text-sm font-bold flex items-center ${isValid ? 'text-emerald-600' : 'text-slate-500'}`}>
              {!isValid && <AlertCircle className="w-4 h-4 mr-1.5" />}
              {!isValid ? 'Map all required (*) fields to continue.' : 'All required fields mapped.'}
            </p>
            <button
              onClick={handleImport}
              disabled={isProcessing || !isValid}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 disabled:bg-slate-300 disabled:shadow-none disabled:cursor-not-allowed transition-all active:scale-95 flex items-center"
            >
              {isProcessing ? (
                <><div className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin mr-2"></div> Processing...</>
              ) : 'Confirm Import'}
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}

export default function UploadPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-500 font-medium">Loading...</div>}>
      <UploadForm />
    </Suspense>
  );
}