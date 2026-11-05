'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, BarChart3, Database, Sparkles, Target, Activity, Zap } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans selection:bg-indigo-100 overflow-hidden relative">
      
      {/* Background Mesh */}
      <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-100 via-slate-50 to-white"></div>
      <div className="absolute top-0 right-0 -mr-40 -mt-40 w-[500px] h-[500px] rounded-full bg-indigo-500/10 blur-3xl"></div>
      <div className="absolute bottom-0 left-0 -ml-40 -mb-40 w-[500px] h-[500px] rounded-full bg-purple-500/10 blur-3xl"></div>

      {/* Navigation */}
      <nav className="relative z-10 flex items-center justify-between px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center group cursor-pointer">
          <div className="bg-gradient-to-tr from-indigo-600 to-purple-600 p-1.5 rounded-xl text-white mr-2.5 shadow-lg shadow-indigo-500/30 group-hover:scale-105 transition-transform">
            <Activity className="h-5 w-5" />
          </div>
          <span className="font-extrabold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-700">
            Analysis
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/login" className="text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors">
            Sign In
          </Link>
          <Link href="/login" className="bg-slate-900 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-md hover:bg-slate-800 hover:shadow-lg transition-all active:scale-95">
            Try Demo
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 max-w-7xl mx-auto px-8 pt-20 pb-32 flex flex-col items-center text-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold mb-8 shadow-sm"
        >
          <Sparkles className="w-4 h-4" />
          <span>The Next Generation of Business Intelligence</span>
        </motion.div>

        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-5xl md:text-7xl font-extrabold tracking-tight text-slate-900 max-w-4xl leading-[1.1]"
        >
          Turn your Excel files into <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">stunning dashboards</span> in seconds.
        </motion.h1>

        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-6 text-lg md:text-xl text-slate-500 max-w-2xl font-medium"
        >
          Upload your messy spreadsheets and instantly generate interactive charts, smart insights, and executive reports. No coding or complex setup required.
        </motion.p>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-10 flex flex-col sm:flex-row gap-4"
        >
          <Link href="/login" className="flex items-center justify-center bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-8 py-4 rounded-2xl font-bold text-lg shadow-xl shadow-indigo-500/30 hover:shadow-indigo-500/50 hover:-translate-y-1 transition-all">
            Launch Dashboard <ArrowRight className="ml-2 w-5 h-5" />
          </Link>
          <a href="#features" className="flex items-center justify-center bg-white text-slate-700 border border-slate-200 px-8 py-4 rounded-2xl font-bold text-lg shadow-sm hover:bg-slate-50 transition-all">
            Explore Features
          </a>
        </motion.div>

        {/* Feature Grid */}
        <motion.div 
          id="features"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.4 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-32 w-full"
        >
          <div className="glass-card p-8 rounded-3xl text-left hover:-translate-y-2 transition-transform duration-300">
            <div className="bg-blue-100 w-12 h-12 rounded-2xl flex items-center justify-center mb-6">
              <Database className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-3">Smart Excel Import</h3>
            <p className="text-slate-500 font-medium leading-relaxed">Map your columns once. Our system automatically detects dates, currency, and transaction types.</p>
          </div>

          <div className="glass-card p-8 rounded-3xl text-left hover:-translate-y-2 transition-transform duration-300">
            <div className="bg-purple-100 w-12 h-12 rounded-2xl flex items-center justify-center mb-6">
              <BarChart3 className="w-6 h-6 text-purple-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-3">Interactive Charts</h3>
            <p className="text-slate-500 font-medium leading-relaxed">Click on any bar or pie slice to cross-filter the entire dashboard instantly, just like Power BI.</p>
          </div>

          <div className="glass-card p-8 rounded-3xl text-left hover:-translate-y-2 transition-transform duration-300">
            <div className="bg-amber-100 w-12 h-12 rounded-2xl flex items-center justify-center mb-6">
              <Zap className="w-6 h-6 text-amber-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-3">AI Smart Insights</h3>
            <p className="text-slate-500 font-medium leading-relaxed">Our engine reads your data and auto-generates text insights like "Sales grew by 15% this month."</p>
          </div>
        </motion.div>
      </main>
    </div>
  );
}