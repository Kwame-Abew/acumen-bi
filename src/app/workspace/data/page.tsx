'use client';

import { useEffect, useState } from 'react';
import { Database, ChevronLeft, ChevronRight, Search, UploadCloud, Filter, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';

const DATA_TYPES = [
  { id: 'SALE', label: 'SALES' },
  { id: 'PURCHASE', label: 'PURCHASES' },
  { id: 'EXPIRY', label: 'EXPIRIES' },
  { id: 'TRANSFER', label: 'TRANSFERS' },
  { id: 'ADJUSTMENT', label: 'ADJUSTMENTS' },
];

const formatMoney = (value: number | string | null) => {
  if (value === null || value === undefined || value === '') return '-';
  const num = Number(value);
  if (isNaN(num)) return '-';
  return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export default function DataPage() {
  const [records, setRecords] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [branches, setBranches] = useState<string[]>([]);
  
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeTab, setActiveTab] = useState('SALE');
  const [activeBranch, setActiveBranch] = useState('All');
  const [loading, setLoading] = useState(true);
  const limit = 50;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1); 
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/records?page=${page}&search=${debouncedSearch}&type=${activeTab}&branch=${activeBranch}`)
      .then(res => res.json())
      .then(data => {
        setRecords(data.records || []);
        setTotal(data.total || 0);
        if (data.available_branches) setBranches(data.available_branches);
        setLoading(false);
      });
  }, [page, debouncedSearch, activeTab, activeBranch]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setPage(1); 
    setSearch(''); 
  };

  const totalPages = Math.ceil(total / limit);

  // 👇 UPDATED TABLE HEADERS BASED ON YOUR LIST
  const getTableHeaders = () => {
    switch (activeTab) {
      case 'PURCHASE': return ['Date', 'PO Number', 'Supplier', 'Branch', 'Amount (GHS)'];
      case 'EXPIRY': return ['Product', 'Branch', 'Price (GHS)', 'Stock Qty', 'Total (GHS)'];
      case 'TRANSFER': return ['Date', 'Reference', 'From', 'To', 'Product', 'Price (GHS)', 'Qty', 'Total (GHS)'];
      case 'ADJUSTMENT': return ['Date', 'Reference', 'Branch', 'Product', 'Direction', 'Qty', 'Total (GHS)', 'Reason'];
      default: return ['Date', 'Invoice/Ref', 'Customer', 'Employee', 'Branch', 'Amount (GHS)'];
    }
  };

  return (
    <div className="max-w-[1500px] mx-auto space-y-6">
      
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-center">
            <div className="bg-gradient-to-tr from-indigo-100 to-indigo-50 p-2.5 rounded-2xl mr-3 border border-indigo-100 shadow-sm">
              <Database className="w-6 h-6 text-indigo-600" /> 
            </div>
            Data Explorer
          </h1>
          <p className="text-slate-500 mt-2 font-medium">Search, filter, and export raw records.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
          <div className="relative group">
            <select 
              value={activeBranch} 
              onChange={(e) => { setActiveBranch(e.target.value); setPage(1); }}
              className="appearance-none bg-white/70 backdrop-blur-md border border-white/60 text-slate-700 text-sm font-bold rounded-2xl pl-10 pr-10 py-2.5 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer shadow-sm min-w-[160px] hover:bg-white transition-colors"
            >
              <option value="All">All Branches</option>
              {branches.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
            <Filter className="absolute left-3.5 top-3 w-4 h-4 text-indigo-500 pointer-events-none" />
            <ChevronDown className="absolute right-3.5 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>

          <div className="relative flex-1 md:flex-none md:w-72">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder={`Search ${activeTab.toLowerCase()}s...`} 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white/70 backdrop-blur-md border border-white/60 text-slate-700 text-sm font-medium rounded-2xl pl-10 pr-4 py-2.5 outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm hover:bg-white transition-colors"
            />
          </div>

          <Link 
            href={`/workspace/upload?type=${activeTab}`}
            className="flex items-center bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-5 py-2.5 rounded-2xl text-sm font-bold shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 transition-all active:scale-95 whitespace-nowrap"
          >
            <UploadCloud className="w-4 h-4 mr-2" /> Import {activeTab.charAt(0) + activeTab.slice(1).toLowerCase()}s
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto hide-scrollbar bg-white/50 backdrop-blur-xl p-1.5 rounded-2xl border border-white/60 shadow-sm w-fit">
        {DATA_TYPES.map(tab => (
          <button
            key={tab.id}
            onClick={() => handleTabChange(tab.id)}
            className={`relative px-6 py-2.5 text-sm font-bold whitespace-nowrap rounded-xl transition-all duration-300 ${
              activeTab === tab.id 
                ? 'text-indigo-700 bg-white shadow-sm border border-slate-100' 
                : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="glass-card rounded-3xl overflow-hidden relative">
        <AnimatePresence>
          {loading && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex items-center justify-center"
            >
              <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="overflow-x-auto">
          <table className="w-full text-left whitespace-nowrap">
            <thead className="bg-slate-50/50 border-b border-white/60">
              <tr>
                {getTableHeaders().map((header, idx) => (
                  <th key={idx} className={`px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider ${header.includes('Amount') || header.includes('Qty') || header.includes('Total') || header.includes('Price') ? 'text-right' : ''}`}>
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/40">
              {records.length === 0 && !loading ? (
                <tr><td colSpan={8} className="px-6 py-16 text-center text-slate-400 font-bold">No {activeTab.toLowerCase()} records found.</td></tr>
              ) : records.map((r, i) => (
                <tr key={i} className="hover:bg-white/60 transition-colors group">
                  
                  {activeTab === 'SALE' && (
                    <>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-700">{r.transaction_date || '-'}</td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-500">{r.record_key || '-'}</td>
                      <td className="px-6 py-4 text-sm font-bold text-slate-800">{r.customer || '-'}</td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-600">{r.employee || '-'}</td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100/50 text-slate-700 group-hover:bg-indigo-50 transition-colors border border-slate-200/50 group-hover:border-indigo-100">
                          {r.branch || 'Unknown'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-extrabold text-slate-900 text-right">{formatMoney(r.sales_amount)}</td>
                    </>
                  )}

                  {activeTab === 'PURCHASE' && (
                    <>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-700">{r.transaction_date || '-'}</td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-500">{r.record_key || '-'}</td>
                      <td className="px-6 py-4 text-sm font-bold text-slate-800">{r.supplier || '-'}</td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100/50 text-slate-700 group-hover:bg-indigo-50 transition-colors border border-slate-200/50 group-hover:border-indigo-100">
                          {r.branch || 'Warehouse / Unassigned'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-extrabold text-slate-900 text-right">{formatMoney(r.purchase_amount)}</td>
                    </>
                  )}

                  {activeTab === 'EXPIRY' && (
                    <>
                      <td className="px-6 py-4 text-sm font-bold text-slate-800">{r.product || '-'}</td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100/50 text-slate-700 group-hover:bg-indigo-50 transition-colors border border-slate-200/50 group-hover:border-indigo-100">
                          {r.branch || 'Unknown'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-700 text-right">{formatMoney(r.cost_amount)}</td>
                      <td className="px-6 py-4 text-sm font-extrabold text-slate-900 text-right">{r.stock_quantity || '-'}</td>
                      <td className="px-6 py-4 text-sm font-extrabold text-rose-600 text-right">{formatMoney((r.stock_quantity || 0) * (r.cost_amount || 0))}</td>
                    </>
                  )}

                  {activeTab === 'TRANSFER' && (
                    <>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-700">{r.transaction_date || '-'}</td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-500">{r.record_key || '-'}</td>
                      <td className="px-6 py-4 text-sm font-bold text-slate-700">{r.branch || '-'}</td>
                      <td className="px-6 py-4 text-sm font-bold text-indigo-600">{r.to_branch || '-'}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-800">{r.product || '-'}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-700 text-right">{formatMoney(r.cost_amount)}</td>
                      <td className="px-6 py-4 text-sm font-extrabold text-slate-900 text-right">{r.quantity || '-'}</td>
                      <td className="px-6 py-4 text-sm font-extrabold text-indigo-600 text-right">{formatMoney((r.quantity || 0) * (r.cost_amount || 0))}</td>
                    </>
                  )}

                  {activeTab === 'ADJUSTMENT' && (
                    <>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-700">{r.transaction_date || '-'}</td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-500">{r.record_key || '-'}</td>
                      <td className="px-6 py-4 text-sm font-bold text-slate-700">{r.branch || '-'}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-800">{r.product || '-'}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold border ${r.adjustment_direction === 'IN' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-rose-50 text-rose-700 border-rose-100'}`}>
                          {r.adjustment_direction || '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-extrabold text-slate-900 text-right">{r.quantity || '-'}</td>
                      <td className="px-6 py-4 text-sm font-extrabold text-rose-600 text-right">{formatMoney((r.quantity || 0) * (r.cost_amount || 0))}</td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-600">{r.adjustment_reason || '-'}</td>
                    </>
                  )}

                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-white/60 bg-white/30">
            <span className="text-sm font-bold text-slate-500">
              Page <span className="text-indigo-600">{page}</span> of <span className="text-indigo-600">{totalPages}</span>
            </span>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="p-2 rounded-xl border border-white/60 bg-white/50 hover:bg-white disabled:opacity-50 transition-colors shadow-sm">
                <ChevronLeft className="w-5 h-5 text-slate-600" />
              </button>
              <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="p-2 rounded-xl border border-white/60 bg-white/50 hover:bg-white disabled:opacity-50 transition-colors shadow-sm">
                <ChevronRight className="w-5 h-5 text-slate-600" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}