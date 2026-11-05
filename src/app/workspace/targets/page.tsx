'use client';

import { useEffect, useState } from 'react';
import { Target, Save, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export default function TargetsPage() {
  const [datasetId, setDatasetId] = useState('');
  const [targets, setTargets] = useState<any[]>([]);
  const [years, setYears] = useState<number[]>([]);
  const [branches, setBranches] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [amount, setAmount] = useState('');
  const [month, setMonth] = useState('1');
  const [year, setYear] = useState('');
  const [branch, setBranch] = useState('All');
  const [periodType, setPeriodType] = useState<'MONTH' | 'YEAR'>('MONTH');
  const [isSaving, setIsSaving] = useState(false);

  const fetchTargets = () => {
    fetch('/api/targets')
      .then(res => res.json())
      .then(data => {
        if (data.datasetId) setDatasetId(data.datasetId);
        if (data.targets) setTargets(data.targets);
        
        if (data.available_years && data.available_years.length > 0) {
          setYears(data.available_years);
          setYear(data.available_years[0].toString());
        }
        if (data.available_branches) {
          setBranches(data.available_branches);
        }
        
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => { fetchTargets(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!datasetId || !amount || !year || (periodType === 'MONTH' && !month)) {
      return alert('Please fill all required fields');
    }
    setIsSaving(true);

    const periodStart = periodType === 'MONTH' 
      ? `${year}-${month.padStart(2, '0')}-01` 
      : `${year}-01-01`;

    try {
      const res = await fetch('/api/targets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ datasetId, amount, periodStart, branch, periodType })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save target');
      
      setAmount(''); 
      fetchTargets(); 
      alert('Target saved successfully!');
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return <div className="p-12 text-center text-slate-500 font-bold">Loading targets...</div>;

  if (!datasetId) {
    return (
      <div className="glass-card p-12 rounded-3xl text-center max-w-2xl mx-auto mt-12">
        <AlertCircle className="w-16 h-16 text-slate-300 mx-auto mb-6" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">No Data Found</h2>
        <p className="text-slate-500 mb-8 font-medium">Upload an Excel file to start setting targets.</p>
        <a href="/workspace/upload" className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-indigo-600/30 hover:bg-indigo-700 transition-all">
          Go to Upload
        </a>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-center">
          <div className="bg-gradient-to-tr from-indigo-100 to-indigo-50 p-2.5 rounded-2xl mr-3 border border-indigo-100 shadow-sm">
            <Target className="w-6 h-6 text-indigo-600" /> 
          </div>
          Target Management
        </h1>
        <p className="text-slate-500 font-medium mt-2">Set monthly or yearly sales goals for your branches.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Form */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6 rounded-3xl md:col-span-1 h-fit">
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center">New Target</h2>
          
          {/* Toggle */}
          <div className="flex bg-slate-100/80 p-1 rounded-xl mb-5">
            <button type="button" onClick={() => setPeriodType('MONTH')} className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${periodType === 'MONTH' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Monthly</button>
            <button type="button" onClick={() => setPeriodType('YEAR')} className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${periodType === 'YEAR' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Yearly</button>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Branch</label>
              <select value={branch} onChange={e => setBranch(e.target.value)} className="w-full border border-white/60 bg-white/70 backdrop-blur-md rounded-xl p-3 text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none transition-all hover:bg-white">
                <option value="All">Company Wide (All Branches)</option>
                {branches.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            
            <div className={`grid ${periodType === 'MONTH' ? 'grid-cols-2' : 'grid-cols-1'} gap-4`}>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Year</label>
                <select value={year} onChange={e => setYear(e.target.value)} className="w-full border border-white/60 bg-white/70 backdrop-blur-md rounded-xl p-3 text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none transition-all hover:bg-white">
                  {years.map(y => <option key={y} value={y.toString()}>{y}</option>)}
                </select>
              </div>
              {periodType === 'MONTH' && (
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Month</label>
                  <select value={month} onChange={e => setMonth(e.target.value)} className="w-full border border-white/60 bg-white/70 backdrop-blur-md rounded-xl p-3 text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none transition-all hover:bg-white">
                    {Array.from({ length: 12 }, (_, i) => (i + 1).toString()).map(m => (
                      <option key={m} value={m}>{new Date(2024, Number(m)-1, 1).toLocaleString('default', { month: 'short' })}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Target Amount (GHS)</label>
              <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="e.g. 50000" className="w-full border border-white/60 bg-white/70 backdrop-blur-md rounded-xl p-3 text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none transition-all hover:bg-white" />
            </div>
            
            <button type="submit" disabled={isSaving} className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold py-3 rounded-xl hover:shadow-lg hover:shadow-indigo-500/30 transition-all flex justify-center items-center active:scale-95">
              <Save className="w-4 h-4 mr-2" /> {isSaving ? 'Saving...' : 'Save Target'}
            </button>
          </form>
        </motion.div>

        {/* Table */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card rounded-3xl md:col-span-2 overflow-hidden">
          <div className="p-6 border-b border-white/60 bg-white/40">
            <h2 className="text-lg font-bold text-slate-800">Active Targets</h2>
          </div>
          <table className="w-full text-left">
            <thead className="bg-slate-50/50">
              <tr>
                <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Period</th>
                <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Branch</th>
                <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider text-right">Target (GHS)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/40">
              {targets.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-12 text-center text-slate-500 font-medium">No targets set yet.</td></tr>
              ) : targets.map((t, i) => (
                <tr key={i} className="hover:bg-white/60 transition-colors group">
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${t.period_type === 'YEAR' ? 'bg-amber-50 text-amber-700 border-amber-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100'}`}>
                      {t.period_type}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm font-bold text-slate-800">
                    {new Date(t.period_start).toLocaleDateString('en-US', { month: t.period_type === 'MONTH' ? 'long' : undefined, year: 'numeric', timeZone: 'UTC' })}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${!t.branch ? 'bg-indigo-50 text-indigo-700 border-indigo-100' : 'bg-slate-100/50 text-slate-700 border-slate-200/50'}`}>
                      {t.branch || 'Company Wide'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm font-extrabold text-indigo-600 text-right">
                    {t.target_amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      </div>
    </div>
  );
}