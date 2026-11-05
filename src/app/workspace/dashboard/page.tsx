'use client';

import { useEffect, useState } from 'react';
import { 
  AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend
} from 'recharts';
import { DollarSign, ShoppingCart, AlertCircle, Target, Download, Filter, Sparkles, TrendingUp, TrendingDown, Lightbulb, Users, X, BarChart2, LineChartIcon } from 'lucide-react';
import { motion, Variants, AnimatePresence } from 'framer-motion';
import Link from 'next/link';

const containerVariants: Variants = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.1 } } };
const itemVariants: Variants = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } } };

const formatCompactNumber = (number: number) => {
  if (number === null || number === undefined) return '0';
  return Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(number);
};

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  const [dateFrom, setDateFrom] = useState('2020-01-01');
  const [dateTo, setDateTo] = useState(''); 
  const [activeYear, setActiveYear] = useState('All');
  const [activeBranch, setActiveBranch] = useState('All');

  const [activeCustomer, setActiveCustomer] = useState<string | null>(null);
  const [activeEmployee, setActiveEmployee] = useState<string | null>(null);
  const [activeDay, setActiveDay] = useState<string | null>(null);

  // ✨ CHART TYPE STATES ✨
  const [dayChartType, setDayChartType] = useState<'bar' | 'line'>('bar');
  const [employeeChartType, setEmployeeChartType] = useState<'bar' | 'line'>('bar');

  const fetchData = (
    from = dateFrom, to = dateTo, branch = activeBranch,
    customer = activeCustomer, employee = activeEmployee, day = activeDay
  ) => {
    setLoading(true);
    let url = `/api/dashboard?date_from=${from}&date_to=${to}&branch=${branch}`;
    if (customer) url += `&customer=${encodeURIComponent(customer)}`;
    if (employee) url += `&employee=${encodeURIComponent(employee)}`;
    if (day) url += `&day=${encodeURIComponent(day)}`;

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
    fetchData('2020-01-01', today, 'All', null, null, null);
  }, []); 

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
    fetchData(from, to, activeBranch, activeCustomer, activeEmployee, activeDay);
  };

  const handleBranchFilter = (branch: string) => {
    setActiveBranch(branch);
    fetchData(dateFrom, dateTo, branch, activeCustomer, activeEmployee, activeDay);
  };

  const handleCustomerClick = (customer: string) => {
    const newVal = activeCustomer === customer ? null : customer;
    setActiveCustomer(newVal);
    fetchData(dateFrom, dateTo, activeBranch, newVal, activeEmployee, activeDay);
  };

  const handleEmployeeClick = (employee: string) => {
    const newVal = activeEmployee === employee ? null : employee;
    setActiveEmployee(newVal);
    fetchData(dateFrom, dateTo, activeBranch, activeCustomer, newVal, activeDay);
  };

  const handleDayClick = (day: string) => {
    const newVal = activeDay === day ? null : day;
    setActiveDay(newVal);
    fetchData(dateFrom, dateTo, activeBranch, activeCustomer, activeEmployee, newVal);
  };

  const clearCrossFilters = () => {
    setActiveCustomer(null);
    setActiveEmployee(null);
    setActiveDay(null);
    fetchData(dateFrom, dateTo, activeBranch, null, null, null);
  };

  const downloadCSV = () => {
    if (!data?.monthly_trend) return;
    const headers = "Month,Sales\n";
    const rows = data.monthly_trend.map((row: any) => `${row.month},${row.amount}`).join("\n");
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Kleron_Sales_${activeYear}_${activeBranch}.csv`;
    a.click();
  };

  if (loading && !data) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (data?.error || !data?.kpis) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-12 rounded-3xl text-center max-w-2xl mx-auto mt-12">
        <AlertCircle className="w-16 h-16 text-slate-300 mx-auto mb-6" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">No Data Found</h2>
        <p className="text-slate-500 mb-8">{data?.error || "Upload an Excel file to see your metrics."}</p>
        <Link href="/workspace/upload" className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-semibold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/30">
          Go to Upload
        </Link>
      </motion.div>
    );
  }

  const { kpis, monthly_trend, yoy_sales, sales_by_day, top_customers, top_employees, available_years, available_branches } = data;

  const monthTarget = kpis.current_month_target;
  const monthSales = kpis.current_month_sales;
  const monthProgress = monthTarget > 0 ? Math.min((monthSales / monthTarget) * 100, 100) : 0;

  const yearTarget = kpis.current_year_target;
  const yearSales = kpis.current_year_sales;
  const yearProgress = yearTarget > 0 ? Math.min((yearSales / yearTarget) * 100, 100) : 0;

  const formatMonth = (monthStr: any) => {
    if (!monthStr || typeof monthStr !== 'string' || monthStr.length < 7) return monthStr;
    const [year, month] = monthStr.split('-');
    return new Date(Number(year), Number(month) - 1, 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
  };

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
              <button onClick={() => handleYearFilter('All')} className={`text-left px-3 py-2 rounded-xl text-sm font-bold transition-all ${activeYear === 'All' ? 'bg-indigo-100/50 text-indigo-700' : 'text-slate-500 hover:bg-white/50 hover:text-slate-900'}`}>All Years</button>
              {available_years?.map((y: number) => (
                <button key={y} onClick={() => handleYearFilter(y.toString())} className={`text-left px-3 py-2 rounded-xl text-sm font-bold transition-all ${activeYear === y.toString() ? 'bg-indigo-100/50 text-indigo-700' : 'text-slate-500 hover:bg-white/50 hover:text-slate-900'}`}>{y}</button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Branches</h3>
            <div className="flex flex-col gap-1 max-h-[400px] overflow-y-auto pr-2 hide-scrollbar">
              <button onClick={() => handleBranchFilter('All')} className={`text-left px-3 py-2 rounded-xl text-sm font-bold transition-all ${activeBranch === 'All' ? 'bg-indigo-100/50 text-indigo-700' : 'text-slate-500 hover:bg-white/50 hover:text-slate-900'}`}>All Branches</button>
              {available_branches?.map((b: string) => (
                <button key={b} onClick={() => handleBranchFilter(b)} className={`text-left px-3 py-2 rounded-xl text-sm font-bold transition-all ${activeBranch === b ? 'bg-indigo-100/50 text-indigo-700' : 'text-slate-500 hover:bg-white/50 hover:text-slate-900'}`}>{b}</button>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* MAIN DASHBOARD CONTENT */}
      <div className="flex-1 space-y-6 min-w-0">
        
        <motion.div variants={itemVariants} className="flex justify-between items-end mb-2">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600">Kleron Dashboard</h1>
            <p className="text-sm font-medium text-slate-500 mt-1">Viewing: <span className="font-bold text-indigo-600">{activeYear} • {activeBranch}</span></p>
          </div>
        </motion.div>

        {/* Active Cross-Filters Bar */}
        <AnimatePresence>
          {(activeCustomer || activeEmployee || activeDay) && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-2 overflow-hidden">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Filters:</span>
              {activeCustomer && (
                <span className="flex items-center bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1 rounded-lg text-xs font-bold">
                  Customer: {activeCustomer} <button onClick={() => handleCustomerClick(activeCustomer)} className="ml-2 hover:text-blue-900"><X className="w-3 h-3"/></button>
                </span>
              )}
              {activeEmployee && (
                <span className="flex items-center bg-purple-50 text-purple-700 border border-purple-200 px-3 py-1 rounded-lg text-xs font-bold">
                  Employee: {activeEmployee} <button onClick={() => handleEmployeeClick(activeEmployee)} className="ml-2 hover:text-purple-900"><X className="w-3 h-3"/></button>
                </span>
              )}
              {activeDay && (
                <span className="flex items-center bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-lg text-xs font-bold">
                  Day: {activeDay} <button onClick={() => handleDayClick(activeDay)} className="ml-2 hover:text-emerald-900"><X className="w-3 h-3"/></button>
                </span>
              )}
              <button onClick={clearCrossFilters} className="text-xs font-bold text-rose-500 hover:text-rose-700 ml-2 underline underline-offset-2">Clear All</button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top KPI Cards */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card p-6 rounded-3xl relative overflow-hidden group hover:-translate-y-1 transition-transform duration-300">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 group-hover:opacity-10 transition-all"><DollarSign className="w-24 h-24 text-indigo-600"/></div>
            <p className="text-sm font-bold text-slate-500 mb-1">Total Sales</p>
            <h3 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              <span className="text-lg text-slate-400 mr-1">GHS</span>
              {formatCompactNumber(kpis.total_sales)}
            </h3>
          </div>

          <div className="glass-card p-6 rounded-3xl relative overflow-hidden group hover:-translate-y-1 transition-transform duration-300">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 group-hover:opacity-10 transition-all"><ShoppingCart className="w-24 h-24 text-indigo-600"/></div>
            <p className="text-sm font-bold text-slate-500 mb-1">Transactions</p>
            <h3 className="text-3xl font-extrabold text-slate-900 tracking-tight">{kpis.total_transactions.toLocaleString()}</h3>
          </div>

          {/* Dual Target Card */}
          <div className="bg-slate-900 p-6 rounded-3xl shadow-xl shadow-indigo-900/10 relative overflow-hidden text-white flex flex-col justify-between hover:-translate-y-1 transition-transform duration-300 border border-slate-700/50">
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/20 to-purple-600/20 opacity-50"></div>
            <div className="z-10 flex justify-between items-start mb-4">
              <div>
                <p className="text-xs font-bold text-slate-300 mb-1">Sales vs Target</p>
                <Link href="/workspace/targets" className="text-[11px] font-bold text-indigo-300 hover:text-indigo-200 underline underline-offset-2">Manage Targets</Link>
              </div>
              <Target className="w-5 h-5 text-emerald-400" />
            </div>
            
            <div className="z-10 grid grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1">This Month</p>
                <h3 className="text-2xl font-extrabold">{monthProgress.toFixed(1)}%</h3>
                <div className="w-full bg-slate-700/50 rounded-full h-1.5 mt-2 overflow-hidden">
                  <div className="bg-emerald-400 h-1.5 rounded-full shadow-[0_0_10px_rgba(52,211,153,0.5)]" style={{ width: `${monthProgress}%` }}></div>
                </div>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1">This Year</p>
                <h3 className="text-2xl font-extrabold">{yearProgress.toFixed(1)}%</h3>
                <div className="w-full bg-slate-700/50 rounded-full h-1.5 mt-2 overflow-hidden">
                  <div className="bg-indigo-400 h-1.5 rounded-full shadow-[0_0_10px_rgba(129,140,248,0.5)]" style={{ width: `${yearProgress}%` }}></div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Charts Area */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Sales Performance */}
          <div className="glass-card p-6 rounded-3xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold text-slate-800">Sales Performance</h2>
              <button onClick={downloadCSV} className="flex items-center text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50/80 px-4 py-2 rounded-xl transition-colors border border-indigo-100">
                <Download className="w-4 h-4 mr-1.5" /> Export
              </button>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthly_trend} margin={{ top: 10, right: 10, bottom: 0, left: 10 }}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="month" tickFormatter={(val) => formatMonth(val)} tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} dy={10} minTickGap={20} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} tickFormatter={(val) => formatCompactNumber(val)} />
                  <Tooltip labelFormatter={(label) => formatMonth(label as string)} formatter={(value: any) => [`GHS ${Number(value).toLocaleString()}`, 'Sales']} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)', backgroundColor: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(10px)' }} />
                  <Area type="monotone" dataKey="amount" stroke="#6366f1" strokeWidth={4} fillOpacity={1} fill="url(#colorSales)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* YoY Comparison Chart */}
          <div className="glass-card p-6 rounded-3xl">
            <h2 className="text-lg font-bold text-slate-800 mb-6">Year-over-Year Comparison</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={yoy_sales} margin={{ top: 10, right: 10, bottom: 0, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} dy={10} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} tickFormatter={(val) => formatCompactNumber(val)} />
                  <Tooltip cursor={{ fill: 'rgba(0,0,0,0.02)' }} formatter={(value: any, name: any) => [`GHS ${Number(value).toLocaleString()}`, name === 'current_year' ? 'This Year' : 'Last Year']} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)' }} />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '10px' }} />
                  <Bar name="Last Year" dataKey="previous_year" fill="#cbd5e1" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  <Bar name="This Year" dataKey="current_year" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </motion.div>

        {/* Bottom Charts */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Sales by Day (WITH TOGGLE) */}
          <div className="glass-card p-6 rounded-3xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold text-slate-800 flex items-center">
                Sales by Day
                {activeDay && <span className="ml-2 text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full uppercase">Filtered</span>}
              </h2>
              {/* TOGGLE BUTTONS */}
              <div className="flex bg-slate-100 p-1 rounded-lg">
                <button onClick={() => setDayChartType('bar')} className={`p-1.5 rounded-md transition-all ${dayChartType === 'bar' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}>
                  <BarChart2 className="w-4 h-4" />
                </button>
                <button onClick={() => setDayChartType('line')} className={`p-1.5 rounded-md transition-all ${dayChartType === 'line' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}>
                  <LineChartIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
            
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {dayChartType === 'bar' ? (
                  <BarChart data={sales_by_day} margin={{ top: 10, right: 0, bottom: 0, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} dy={10} interval={0} />
                    <YAxis tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} tickFormatter={(val) => formatCompactNumber(val)} />
                    <Tooltip cursor={{ fill: 'rgba(99, 102, 241, 0.05)' }} formatter={(value: any) => [`GHS ${Number(value).toLocaleString()}`, 'Sales']} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)', backgroundColor: 'rgba(255,255,255,0.9)' }} />
                    <Bar dataKey="amount" fill="#8b5cf6" radius={[6, 6, 0, 0]} maxBarSize={30} onClick={(data: any) => handleDayClick(data.name)} className="cursor-pointer hover:opacity-80 transition-opacity">
                      {sales_by_day.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={activeDay === entry.name ? '#4f46e5' : '#8b5cf6'} />
                      ))}
                    </Bar>
                  </BarChart>
                ) : (
                  <LineChart data={sales_by_day} margin={{ top: 10, right: 10, bottom: 0, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} dy={10} />
                    <YAxis tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} tickFormatter={(val) => formatCompactNumber(val)} />
                    <Tooltip formatter={(value: any) => [`GHS ${Number(value).toLocaleString()}`, 'Sales']} contentStyle={{ borderRadius: '16px', border: 'none' }} />
                    <Line type="monotone" dataKey="amount" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4, fill: '#8b5cf6' }} activeDot={{ r: 6 }} />
                  </LineChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Customers */}
          <div className="glass-card p-6 rounded-3xl">
            <h2 className="text-lg font-bold text-slate-800 mb-6 flex justify-between items-center">
              Top Customers
              {activeCustomer && <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full uppercase">Filtered</span>}
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={top_customers} layout="vertical" margin={{ top: 0, right: 30, bottom: 0, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} tickFormatter={(val) => formatCompactNumber(val)} />
                  <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 12, fill: '#475569', fontWeight: 700 }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: 'rgba(59, 130, 246, 0.05)' }} formatter={(value: any) => [`GHS ${Number(value).toLocaleString()}`, 'Sales']} contentStyle={{ borderRadius: '16px', border: 'none' }} />
                  <Bar dataKey="amount" radius={[0, 6, 6, 0]} barSize={24} onClick={(data: any) => handleCustomerClick(data.name)} className="cursor-pointer hover:opacity-80 transition-opacity">
                    {top_customers.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={activeCustomer === entry.name ? '#1e40af' : (index === 0 ? '#2563eb' : '#93c5fd')} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Sales by Employee (WITH TOGGLE) */}
          <div className="glass-card p-6 rounded-3xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold text-slate-800 flex items-center">
                Sales by Employee
                {activeEmployee && <span className="ml-2 text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full uppercase">Filtered</span>}
              </h2>
              {/* TOGGLE BUTTONS */}
              <div className="flex bg-slate-100 p-1 rounded-lg">
                <button onClick={() => setEmployeeChartType('bar')} className={`p-1.5 rounded-md transition-all ${employeeChartType === 'bar' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}>
                  <BarChart2 className="w-4 h-4" />
                </button>
                <button onClick={() => setEmployeeChartType('line')} className={`p-1.5 rounded-md transition-all ${employeeChartType === 'line' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}>
                  <LineChartIcon className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {employeeChartType === 'bar' ? (
                  <BarChart data={top_employees} layout="vertical" margin={{ top: 0, right: 30, bottom: 0, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                    <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} tickFormatter={(val) => formatCompactNumber(val)} />
                    <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 12, fill: '#475569', fontWeight: 700 }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: 'rgba(139, 92, 246, 0.05)' }} formatter={(value: any) => [`GHS ${Number(value).toLocaleString()}`, 'Sales']} contentStyle={{ borderRadius: '16px', border: 'none' }} />
                    <Bar dataKey="amount" radius={[0, 6, 6, 0]} barSize={24} onClick={(data: any) => handleEmployeeClick(data.name)} className="cursor-pointer hover:opacity-80 transition-opacity">
                      {top_employees.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={activeEmployee === entry.name ? '#5b21b6' : (index === 0 ? '#7c3aed' : '#c4b5fd')} />
                      ))}
                    </Bar>
                  </BarChart>
                ) : (
                  <LineChart data={top_employees} layout="vertical" margin={{ top: 0, right: 30, bottom: 0, left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                    <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} tickFormatter={(val) => formatCompactNumber(val)} />
                    <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 12, fill: '#475569', fontWeight: 700 }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(value: any) => [`GHS ${Number(value).toLocaleString()}`, 'Sales']} contentStyle={{ borderRadius: '16px', border: 'none' }} />
                    <Line type="monotone" dataKey="amount" stroke="#7c3aed" strokeWidth={3} dot={{ r: 4, fill: '#7c3aed' }} activeDot={{ r: 6 }} />
                  </LineChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

        </motion.div>
      </div>
    </motion.div>
  );
}