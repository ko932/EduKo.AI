import React, { useEffect, useState } from 'react';
import { ShieldAlert, Loader2, ArrowLeft } from 'lucide-react';
import { AppView, User } from '../types';
import { verifyFounderSession } from '../services/subscriptionService';
import AdminSubscriptionPanel from './AdminSubscriptionPanel';

interface FounderConsoleGateProps {
  user: User | null;
  onNavigate: (view: AppView) => void;
}

const FounderConsoleGate: React.FC<FounderConsoleGateProps> = ({ user, onNavigate }) => {
  const [status, setStatus] = useState<'checking' | 'authorized' | 'denied'>('checking');

  useEffect(() => {
    let active = true;
    setStatus('checking');

    if (!user || user.id === 'guest') {
      setStatus('denied');
      return;
    }

    verifyFounderSession()
      .then((res) => {
        if (!active) return;
        setStatus(res.authorized && res.role === 'founder' ? 'authorized' : 'denied');
      })
      .catch(() => {
        if (!active) return;
        setStatus('denied');
      });

    return () => {
      active = false;
    };
  }, [user]);

  if (status === 'checking') {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm text-zinc-400">
          <Loader2 size={18} className="animate-spin text-[#00d1ff]" />
          Verifying access...
        </div>
      </div>
    );
  }

  if (status === 'denied') {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl card-glass p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center mx-auto text-rose-400">
            <ShieldAlert size={22} />
          </div>
          <h1 className="text-xl font-bold text-white">Access Restricted</h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            This environment is restricted to authorized founder accounts verified by the server.
          </p>
          <button
            type="button"
            onClick={() => {
              if (window.location.pathname === '/founder-console') {
                window.history.replaceState({}, '', '/');
              }
              onNavigate(AppView.HOME);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 text-xs font-bold cursor-pointer shadow-lg shadow-cyan-500/20"
          >
            <ArrowLeft size={14} />
            Return to Eduko
          </button>
        </div>
      </div>
    );
  }

  return <AdminSubscriptionPanel onNavigate={onNavigate} />;
};

export default FounderConsoleGate;
