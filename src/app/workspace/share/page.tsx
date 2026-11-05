'use client';

import { useEffect, useState } from 'react';
import { Link as LinkIcon, Trash2, Copy, Check, ShieldCheck, XCircle, Clock, Users } from 'lucide-react';

export default function SharePage() {
  const [links, setLinks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchLinks = () => {
    fetch('/api/shares').then(res => res.json()).then(data => {
      setLinks(data.links || []);
      setLoading(false);
    });
  };

  useEffect(() => { 
    fetchLinks(); 
    // Poll every 5 seconds so the Admin sees new guests waiting in real-time
    const interval = setInterval(fetchLinks, 5000);
    return () => clearInterval(interval);
  }, []);

  const generateLink = async () => {
    setLoading(true);
    await fetch('/api/shares', { method: 'POST' });
    fetchLinks();
  };

  const handleStatusChange = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    await fetch('/api/shares', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status })
    });
    fetchLinks();
  };

  const revokeLink = async (id: string) => {
    if (!confirm('Kick this user out? They will immediately lose access.')) return;
    await fetch(`/api/shares?id=${id}`, { method: 'DELETE' });
    fetchLinks();
  };

  const copyToClipboard = (token: string, id: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/view/${token}`);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (loading) return <div className="p-12 text-center text-slate-500 font-bold">Loading Lobby...</div>;

  const pendingLinks = links.filter(l => l.status === 'PENDING');
  const activeLinks = links.filter(l => l.status === 'APPROVED');

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-center">
            <div className="bg-gradient-to-tr from-indigo-100 to-indigo-50 p-2.5 rounded-2xl mr-3 border border-indigo-100 shadow-sm">
              <Users className="w-6 h-6 text-indigo-600" /> 
            </div>
            Meeting Host Controls
          </h1>
          <p className="text-slate-500 font-medium mt-2">Admit guests from the waiting room, or kick them out.</p>
        </div>
        <button onClick={generateLink} className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-bold shadow-md hover:bg-indigo-700 transition-all">
          + Create Guest Link
        </button>
      </div>

      {/* WAITING ROOM */}
      {pendingLinks.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-3xl p-6 shadow-sm">
          <h2 className="text-lg font-bold text-amber-900 flex items-center mb-4">
            <Clock className="w-5 h-5 mr-2 animate-pulse" /> Waiting Room ({pendingLinks.length})
          </h2>
          <div className="space-y-3">
            {pendingLinks.map(link => (
              <div key={link.id} className="bg-white p-4 rounded-2xl flex items-center justify-between shadow-sm border border-amber-100">
                <div>
                  <p className="text-sm font-bold text-slate-800">Guest Request</p>
                  <p className="text-xs text-slate-500 font-medium">Link: ...{link.token.substring(0,8)}</p>
                </div>
                <div className="space-x-2">
                  <button onClick={() => handleStatusChange(link.id, 'APPROVED')} className="bg-emerald-500 text-white px-5 py-2 rounded-xl text-sm font-bold hover:bg-emerald-600 shadow-md transition-all">
                    Admit
                  </button>
                  <button onClick={() => handleStatusChange(link.id, 'REJECTED')} className="bg-slate-200 text-slate-700 px-5 py-2 rounded-xl text-sm font-bold hover:bg-slate-300 transition-all">
                    Deny
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ACTIVE MEETINGS */}
      <div className="glass-card rounded-3xl overflow-hidden">
        <div className="p-6 border-b border-white/60 bg-white/40">
          <h2 className="text-lg font-bold text-slate-800 flex items-center">
            <ShieldCheck className="w-5 h-5 mr-2 text-emerald-500" /> Active Viewers ({activeLinks.length})
          </h2>
        </div>
        <table className="w-full text-left">
          <thead className="bg-slate-50/50">
            <tr>
              <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase">Link</th>
              <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase">Status</th>
              <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/40">
            {activeLinks.length === 0 ? (
              <tr><td colSpan={3} className="px-6 py-12 text-center text-slate-500 font-medium">No active guests. Generate a link to invite someone.</td></tr>
            ) : activeLinks.map((link) => (
              <tr key={link.id} className="hover:bg-white/60 transition-colors">
                <td className="px-6 py-4 text-sm font-medium text-slate-700">
                  {window.location.origin}/view/{link.token.substring(0, 8)}...
                </td>
                <td className="px-6 py-4">
                  <span className="bg-emerald-50 text-emerald-700 px-2 py-1 rounded-md text-xs font-bold border border-emerald-100 flex items-center w-fit">
                    <ShieldCheck className="w-3 h-3 mr-1"/> In Meeting
                  </span>
                </td>
                <td className="px-6 py-4 text-right space-x-2">
                  <button onClick={() => copyToClipboard(link.token, link.id)} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Copy Link">
                    {copiedId === link.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </button>
                  <button onClick={() => revokeLink(link.id)} className="px-3 py-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors text-xs font-bold border border-rose-200" title="Kick Out">
                    Kick Out
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}