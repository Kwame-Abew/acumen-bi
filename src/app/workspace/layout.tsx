'use client';

import { createClient } from '@/lib/supabase/client';
import { Activity, UploadCloud, Home, LogOut, Database, Target, Link as LinkIcon, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isGuest, setIsGuest] = useState(false);

  useEffect(() => {
    // Check if the user is a guest
    setIsGuest(document.cookie.includes('bi_guest_token'));
  }, []);

  const navItems = [
    { name: 'Dashboard', href: '/workspace/dashboard', icon: Home },
    ...(isGuest ? [] : [
      { name: 'Data Explorer', href: '/workspace/data', icon: Database },
      { name: 'Targets', href: '/workspace/targets', icon: Target },
      { name: 'Share', href: '/workspace/share', icon: LinkIcon },
      { name: 'Import Data', href: '/workspace/upload', icon: UploadCloud },
    ])
  ];

  const handleLogout = async () => {
    const supabase = createClient(); 
    await supabase.auth.signOut();
    document.cookie = "bi_guest_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    router.push('/login');
  };

  return (
    <div className="flex flex-col h-screen bg-[#f8fafc] text-slate-900 font-sans selection:bg-indigo-100 relative overflow-hidden print:bg-white">
      
      <div className="premium-mesh"></div>

      <header className="h-16 bg-white/60 backdrop-blur-xl border-b border-white/60 flex items-center justify-between px-6 sticky top-0 z-50 print:hidden shadow-sm">
        <div className="flex items-center gap-10">
          <Link href="/workspace/dashboard" className="flex items-center group">
            <div className="bg-gradient-to-tr from-indigo-600 to-purple-600 p-1.5 rounded-xl text-white mr-2.5 shadow-lg shadow-indigo-500/30 group-hover:scale-105 transition-transform">
              <Activity className="h-5 w-5" />
            </div>
            <span className="font-extrabold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-700">
              Analysis
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = pathname.startsWith(item.href);
              return (
                <Link key={item.name} href={item.href} className={`flex items-center px-3.5 py-2 rounded-xl text-sm font-bold transition-all ${isActive ? 'bg-indigo-50/80 text-indigo-700 shadow-sm border border-indigo-100/50' : 'text-slate-500 hover:bg-slate-100/50 hover:text-slate-900'}`}>
                  <item.icon className={`h-4 w-4 mr-2 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} /> 
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-4">
          {isGuest ? (
            <div className="flex items-center gap-2 bg-amber-50 px-3 py-1.5 rounded-full border border-amber-200">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <span className="text-xs font-bold text-amber-800">Guest View</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 bg-white/50 px-2 py-1.5 rounded-full border border-white/60">
              <div className="h-7 w-7 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-xs shadow-sm">AD</div>
              <div className="hidden sm:flex flex-col pr-2"><span className="text-xs font-bold text-slate-800">Admin</span></div>
            </div>
          )}
          <button onClick={handleLogout} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors">
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto relative z-10">
        <div className="p-6 md:p-8 max-w-[1600px] mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}