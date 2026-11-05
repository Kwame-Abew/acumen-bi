'use client';

import { useEffect, useState, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AlertCircle, Clock, ShieldCheck } from 'lucide-react';

function GuestViewContent() {
  const { token } = useParams();
  const router = useRouter();
  const [status, setStatus] = useState<'loading' | 'pending' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!token) return;

    // Function to check status
    const checkStatus = () => {
      fetch('/api/shares/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
        .then(async (res) => {
          const data = await res.json();
          
          if (res.status === 403 && data.error === 'PENDING') {
            setStatus('pending'); // Stay in the lobby
          } else if (!res.ok) {
            throw new Error(data.error || 'Invalid link');
          } else {
            // Admin admitted them! 
            setStatus('loading'); // Show a quick loading state before redirect
            router.push('/workspace/dashboard'); 
          }
        })
        .catch(err => {
          setErrorMsg(err.message);
          setStatus('error');
        });
    };

    // Check immediately
    checkStatus();

    // Then poll every 3 seconds
    const interval = setInterval(checkStatus, 3000);

    return () => clearInterval(interval); // Cleanup
  }, [token, router]);

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4">
      
      {/* Loading (Verifying) */}
      {status === 'loading' && (
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
          <p className="text-slate-500 font-bold">Verifying secure link...</p>
        </div>
      )}

      {/* The Zoom-Style Waiting Room */}
      {status === 'pending' && (
        <div className="bg-white p-12 rounded-3xl shadow-xl text-center max-w-md border border-slate-200 relative overflow-hidden">
          {/* Subtle pulsing background effect */}
          <div className="absolute inset-0 bg-indigo-50/50 animate-pulse pointer-events-none"></div>
          
          <div className="relative z-10">
            <div className="bg-amber-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Clock className="w-10 h-10 text-amber-600 animate-pulse" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mb-2">Waiting Room</h1>
            <p className="text-slate-500 mb-8 font-medium">
              The host has been notified. Please wait, you will be let in automatically once approved.
            </p>
            <div className="flex items-center justify-center gap-2 text-sm text-slate-400 font-bold">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
              Waiting for host to admit you...
            </div>
          </div>
        </div>
      )}

      {/* Error / Kicked Out */}
      {status === 'error' && (
        <div className="bg-white p-12 rounded-3xl shadow-xl text-center max-w-md border border-slate-200">
          <AlertCircle className="w-16 h-16 text-rose-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Access Denied</h1>
          <p className="text-slate-500">{errorMsg}</p>
        </div>
      )}

    </div>
  );
}

export default function GuestViewPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fafc]"></div>}>
      <GuestViewContent />
    </Suspense>
  );
}