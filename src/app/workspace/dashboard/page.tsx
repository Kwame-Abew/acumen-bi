'use client';

import { useEffect, useState } from 'react';
import { 
  AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend
} from 'recharts';
import { DollarSign, ShoppingCart, AlertCircle, Target, Download, Filter, Sparkles, TrendingUp, TrendingDown, Lightbulb, Users, X, ArrowRightLeft, ClipboardEdit, Clock } from 'lucide-react';
import { motion, Variants, AnimatePresence } from 'framer-motion';
import Link from 'next/link';

const containerVariants: Variants = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.1 } } };
const itemVariants: Variants = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } } };

const MODULES = [
  { id: 'SALE', label: 'Sales', icon: DollarSign },
  { id: 'PURCHASE', label: 'Purchases', icon: ShoppingCart },
  { id: 'EXPIRIES', label: 'Expiries', icon: Clock },
  { id: 'TRANSFER', label: 'Transfers', icon: ArrowRightLeft },
  { id: 'ADJUSTMENT', label: 'Adjustments', icon: ClipboardEdit },
];

const formatCompactNumber = (number: number) => {
  if (number === null || number === undefined) return '0';
  return Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(number);
};

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [activeModule, setActiveModule] = useState('SALE');
  const [dateFrom, setDateFrom] = useState('2020-01-01');
  const [dateTo, setDateTo] = useState(''); 
  const [activeYear, setActiveYear] = useState('All');
  const [activeBranch, setActiveBranch] = useState('All');
  const [activeCustomer, setActiveCustomer] = useState<string | null>(null);
  const [activeEmployee, setActiveEmployee] = useState<string | null>(null);

  // Chart Types
  const [trendType, setTrendType] = useState('area');
  const [chart1Type, setChart1Type] = useState('bar');
  const [chart2Type, setChart2Type] = useState('bar');

  const fetchData = (
    module = activeModule, from = dateFrom, to = dateTo, branch = activeBranch,
    customer = activeCustomer, employee = activeEmployee
  ) => {
    setLoading(true);
    let url = `/api/dashboard?module=${module}&date_from=${from}&date_to=${to}&branch=${branch}`;
    if (customer) url += `&customer=${encodeURIComponent(customer)}`;
    if (employee) url += `&employee=${encodeURIComponent(employee)}`;

    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        setData(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setDateTo(today);
    fetchData('SALE', '2020-01-01', today, 'All', null, null);
  }, []); 

  const handleModuleChange = (module: string) => {
    setActiveModule(module);
    setActiveCustomer(null);
    setActiveEmployee(null);
    fetchData(module, dateFrom, dateTo, activeBranch, null, null);
  };

  const handleYearFilter = (year: string) => {
    setActiveYear(year);
    let from = '2020-01-01';
    let to = new Date().toISOString().split('T')[0];
    if (year !== 'All') {
      from = `${year}-01-01`;
      to = `${year}-12-31`;
    }
    setDateFrom(from);
    setDateTo(to);
    fetchData(activeModule, from, to, activeBranch, activeCustomer, activeEmployee);
  };

  const handleBranchFilter = (branch: string) => {
    setActiveBranch(branch);
    fetchData(activeModule, dateFrom, dateTo, branch, activeCustomer, activeEmployee);
  };

  const clearCrossFilters = () => {
    setActiveCustomer(null);
    setActiveEmployee(null);
    fetchData(activeModule, dateFrom, dateTo, activeBranch, null, null);
  };

  const formatMonth = (monthStr: any) => {
    if (!monthStr || typeof monthStr !== 'string' || monthStr.length < 7) return monthStr;
    const [year, month] = monthStr.split('-');
    return new Date(Number(year), Number(month) - 1, 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
  };

  const renderChart = (type: string, data: any[], color: string) => {
    const commonProps = { data, margin: { top: 10, right: 10, bottom: 0, left: 10 } };
    const axisProps = {
      x: { dataKey: "name", tick: { fontSize: 12, fill: '#64748b', fontWeight: 600 }, axisLine: false, tickLine: false, dy: 10, tickFormatter: (val: any) => formatMonth(val) },
      y: { tick: { fontSize: 12, fill: '#64748b', fontWeight: 600 }, axisLine: false, tickLine: false, tickFormatter: (val: any) => formatCompactNumber(val) }
    };

    if (type === 'line') {
      return (
        <LineChart {...commonProps}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis {...axisProps.x} />
          <YAxis {...axisProps.y} />
          <Tooltip formatter={(value: any) => [`GHS ${Number(value).toLocaleString()}`, 'Value']} />
          <Line type="monotone" dataKey="value" stroke={color} strokeWidth={3} dot={{ r: 4, fill: color }} activeDot={{ r: 6 }} />
        </LineChart>
      );
    }
    if (type === 'bar') {
      return (
        <BarChart {...commonProps}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis {...axisProps.x} />
          <YAxis {...axisProps.y} />
          <Tooltip cursor={{ fill: 'rgba(0,0,0,0.02)' }} formatter={(value: any) => [`GHS ${Number(value).toLocaleString()}`, 'Value']} />
          <Bar dataKey="value" fill={color} radius={[6, 6, 0, 0]} maxBarSize={40} />
        </BarChart>
      );
    }
    // Default Area
    return (
      <AreaChart {...commonProps}>
        <defs>
          <linearGradient id={`grad-${color}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.4}/>
            <stop offset="95%" stopColor={color} stopOpacity={0}/>
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis {...axisProps.x} />
        <YAxis {...axisProps.y} />
        <Tooltip formatter={(value: any) => [`GHS ${Number(value).toLocaleString()}`, 'Value']} />
        <Area type="monotone" dataKey="value" stroke={color} strokeWidth={3} fillOpacity={1} fill={`url(#grad-${color})`} />
      </AreaChart>
    );
  };

  if (loading && !data) return <div className="flex h-[60vh] items-center justify-center"><div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div></div>;
  if (data?.error) return <div className="p-12 text-center text-rose-500 font-bold">{data.error}</div>;

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="show" className="max-w-[1500px] mx-auto flex flex-col lg:flex-row gap-6 pb-12">
      
      {/* LEFT SIDEBAR FILTERS */}
      <motion.div variants={itemVariants} className="w-full lg:w-56 shrink-0 space-y-6">
        <div className="glass-card p-5 rounded-2xl">
          <div className="flex items-center text-slate-800 font-bold mb-4">
            <Filter className="w-4 h-4 mr-2 text-indigo-500" /> Filters
          </div>
          <div className="mb-6">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Years</h3>
            <div className="flex flex-col gap-1">
              <button onClick={() => handleYearFilter('All')} className={`text-left px-3 py-2 rounded-xl text-sm font-bold transition-all ${activeYear === 'All' ? 'bg-indigo-100/50 text-indigo-700' : 'text-slate-500 hover:bg-white/50'}`}>All Years</button>
              {data?.available_years?.map((y: number) => (
                <button key={y} onClick={() => handleYearFilter(y.toString())} className={`text-left px-3 py-2 rounded-xl text-sm font-bold transition-all ${activeYear === y.toString() ? 'bg-indigo-100/50 text-indigo-700' : 'text-slate-500 hover:bg-white/50'}`}>{y}</button>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Branches</h3>
            <div className="flex flex-col gap-1 max-h-[400px] overflow-y-auto pr-2 hide-scrollbar">
              <button onClick={() => handleBranchFilter('All')} className={`text-left px-3 py-2 rounded-xl text-sm font-bold transition-all ${activeBranch === 'All' ? 'bg-indigo-100/50 text-indigo-700' : 'text-slate-500 hover:bg-white/50'}`}>All Branches</button>
              {data?.available_branches?.map((b: string) => (
                <button key={b} onClick={() => handleBranchFilter(b)} className={`text-left px-3 py-2 rounded-xl text-sm font-bold transition-all ${activeBranch === b ? 'bg-indigo-100/50 text-indigo-700' : 'text-slate-500 hover:bg-white/50'}`}>{b}</button>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* MAIN DASHBOARD CONTENT */}
      <div className="flex-1 space-y-6 min-w-0">
        
        {/* Module Switcher */}
        <motion.div variants={itemVariants} className="flex overflow-x-auto hide-scrollbar bg-white/50 backdrop-blur-xl p-1.5 rounded-2xl border border-white/60 shadow-sm w-fit mb-4">
          {MODULES.map((mod) => (
            <button
              key={mod.id}
              onClick={() => handleModuleChange(mod.id)}
              className={`flex items-center px-6 py-2.5 text-sm font-bold whitespace-nowrap rounded-xl transition-all duration-300 ${
                activeModule === mod.id 
                  ? 'text-indigo-700 bg-white shadow-sm border border-slate-100' 
                  : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'
              }`}
            >
              <mod.icon className={`w-4 h-4 mr-2 ${activeModule === mod.id ? 'text-indigo-600' : 'text-slate-400'}`} />
              {mod.label}
            </button>
          ))}
        </motion.div>

        <motion.div variants={itemVariants} className="flex justify-between items-end mb-2">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600 capitalize">{activeModule} Dashboard</h1>
            <p className="text-sm font-medium text-slate-500 mt-1">Viewing: <span className="font-bold text-indigo-600">{activeYear} • {activeBranch}</span></p>
          </div>
        </motion.div>

        {/* Cross-Filter Bar */}
        <AnimatePresence>
          {(activeCustomer || activeEmployee) && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-2 overflow-hidden">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Filtered By:</span>
              {activeCustomer && (
                <span className="flex items-center bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1 rounded-lg text-xs font-bold">
                  {activeCustomer} <button onClick={() => setActiveCustomer(null)} className="ml-2 hover:text-blue-900"><X className="w-3 h-3"/></button>
                </span>
              )}
              {activeEmployee && (
                <span className="flex items-center bg-purple-50 text-purple-700 border border-purple-200 px-3 py-1 rounded-lg text-xs font-bold">
                  {activeEmployee} <button onClick={() => setActiveEmployee(null)} className="ml-2 hover:text-purple-900"><X className="w-3 h-3"/></button>
                </span>
              )}
              <button onClick={clearCrossFilters} className="text-xs font-bold text-rose-500 hover:text-rose-700 ml-2 underline underline-offset-2">Clear All</button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dynamic KPI Cards */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {data?.kpis?.map((kpi: any, idx: number) => (
            <div key={idx} className="glass-card p-6 rounded-3xl relative overflow-hidden group hover:-translate-y-1 transition-transform duration-300">
              <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 group-hover:opacity-10 transition-all">
                {activeModule === 'SALE' && <DollarSign className="w-20 h-20 text-indigo-600"/>}
                {activeModule === 'PURCHASE' && <ShoppingCart className="w-20 h-20 text-blue-600"/>}
                {activeModule === 'EXPIRY' && <Clock className="w-20 h-20 text-rose-600"/>}
                {activeModule === 'TRANSFER' && <ArrowRightLeft className="w-20 h-20 text-emerald-600"/>}
                {activeModule === 'ADJUSTMENT' && <ClipboardEdit className="w-20 h-20 text-amber-600"/>}
              </div>
              <p className="text-sm font-bold text-slate-500 mb-1">{kpi.label}</p>
              <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight truncate">
                {kpi.format === 'currency' && <span className="text-sm text-slate-400 mr-1">GHS</span>}
                {kpi.format === 'currency' ? formatCompactNumber(kpi.value) : 
                 kpi.format === 'number' ? Number(kpi.value).toLocaleString() : kpi.value}
              </h3>
            </div>
          ))}
        </motion.div>

        {/* Charts Area */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Trend Chart */}
          <div className="glass-card p-6 rounded-3xl lg:col-span-2">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold text-slate-800 capitalize">{activeModule} Trend</h2>
              <select 
                value={trendType} 
                onChange={(e) => setTrendType(e.target.value)}
                className="bg-indigo-50/80 border border-indigo-100 text-indigo-700 text-xs font-bold rounded-lg px-3 py-1.5 outline-none cursor-pointer"
              >
                <option value="area">Area Chart</option>
                <option value="line">Line Chart</option>
                <option value="bar">Bar Chart</option>
              </select>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {renderChart(trendType, data?.charts?.trend || [], '#6366f1')}
              </ResponsiveContainer>
            </div>
          </div>

          {/* Breakdown Chart 1 */}
          <div className="glass-card p-6 rounded-3xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold text-slate-800">
                {activeModule === 'SALE' ? 'Top Customers' : 
                 activeModule === 'PURCHASE' ? 'Top Suppliers' : 
                 activeModule === 'EXPIRY' ? 'Top Expiring Products' : 
                 activeModule === 'TRANSFER' ? 'Top Transferred Products' : 
                 'Adjustment Reasons'}
              </h2>
              <select 
                value={chart1Type} 
                onChange={(e) => setChart1Type(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-slate-600 text-xs font-bold rounded-lg px-2 py-1.5 outline-none cursor-pointer"
              >
                <option value="bar">Bar</option>
                <option value="line">Line</option>
              </select>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.charts?.chart1 || []} layout="vertical" margin={{ top: 0, right: 30, bottom: 0, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} tickFormatter={(val) => formatCompactNumber(val)} />
                  <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12, fill: '#475569', fontWeight: 700 }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: 'rgba(0,0,0,0.02)' }} formatter={(value: any) => [Number(value).toLocaleString(), 'Value']} />
                  <Bar dataKey="value" fill="#3b82f6" radius={[0, 6, 6, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </motion.div>

        {/* Breakdown Chart 2 */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="glass-card p-6 rounded-3xl lg:col-span-2">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold text-slate-800">
                {activeModule === 'SALE' ? 'Sales by Employee' : 
                 activeModule === 'PURCHASE' ? 'Purchases by Branch' : 
                 activeModule === 'EXPIRY' ? 'Expiries by Branch' : 
                 activeModule === 'TRANSFER' ? 'Transfers by Source' : 
                 'Adjustments by Product'}
              </h2>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.charts?.chart2 || []} layout="vertical" margin={{ top: 0, right: 30, bottom: 0, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} tickFormatter={(val) => formatCompactNumber(val)} />
                  <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12, fill: '#475569', fontWeight: 700 }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: 'rgba(0,0,0,0.02)' }} formatter={(value: any) => [Number(value).toLocaleString(), 'Value']} />
                  <Bar dataKey="value" fill="#8b5cf6" radius={[0, 6, 6, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </motion.div>

      </div>
    </motion.div>
  );
}