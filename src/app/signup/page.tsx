'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Activity, Mail, Lock, User, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import { createClient } from '@/lib/supabase/client';

export default function SignupPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
  const supabase = createClient();

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    // If email confirmation is disabled in Supabase, this logs them in immediately
    router.push('/workspace/dashboard');
    router.refresh();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] p-4 relative overflow-hidden">
      <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-100 via-slate-50 to-white"></div>
      
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md bg-white/70 backdrop-blur-xl border border-white/60 rounded-3xl shadow-2xl p-8 relative z-10">
        <Link href="/login" className="inline-flex items-center text-sm font-bold text-slate-400 hover:text-indigo-600 mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Login
        </Link>

        <div className="flex flex-col items-center mb-8">
          <div className="bg-gradient-to-tr from-indigo-600 to-purple-600 p-2.5 rounded-2xl text-white mb-4 shadow-lg shadow-indigo-500/30">
            <Activity className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Create your Workspace</h1>
          <p className="text-slate-500 text-sm mt-1">Create your Kleron BI Workspace</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <User className="absolute left-4 top-3.5 w-5 h-5 text-slate-400" />
            <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Company / Full Name" required className="w-full bg-white/80 border border-slate-200 text-slate-800 rounded-xl pl-12 pr-4 py-3 font-semibold outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm" />
          </div>
          <div className="relative">
            <Mail className="absolute left-4 top-3.5 w-5 h-5 text-slate-400" />
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Work Email" required className="w-full bg-white/80 border border-slate-200 text-slate-800 rounded-xl pl-12 pr-4 py-3 font-semibold outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm" />
          </div>
          <div className="relative">
            <Lock className="absolute left-4 top-3.5 w-5 h-5 text-slate-400" />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 6 chars)" required minLength={6} className="w-full bg-white/80 border border-slate-200 text-slate-800 rounded-xl pl-12 pr-4 py-3 font-semibold outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm" />
          </div>

          {error && <p className="text-sm font-bold text-rose-500 text-center bg-rose-50 py-2 rounded-lg">{error}</p>}

          <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl py-3 font-bold shadow-lg hover:shadow-indigo-500/40 hover:-translate-y-0.5 disabled:bg-slate-300 transition-all mt-4">
            {loading ? 'Creating Workspace...' : 'Sign Up'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}