import React, { useEffect, useState } from 'react';
import { RefreshCw, Server } from 'lucide-react';
import { api } from '../services/api';

export const Settings: React.FC = () => {
  const [health, setHealth] = useState<Record<string, unknown> | null>(null);
  const [resetting, setResetting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth({ status: 'unreachable' }));
  }, []);

  const handleReset = async () => {
    setResetting(true);
    setMessage(null);
    try {
      const res = await api.resetDemoData();
      setMessage(res.message);
    } catch (e: unknown) {
      setMessage(e instanceof Error ? e.message : 'Reset failed.');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Settings &amp; Platform Status</h1>
        <p className="text-sm text-slate-400 mt-1">
          Inspect backend health, dataset metadata, and manage demonstration data.
        </p>
      </div>

      <div className="rounded-xl bg-[#111827] border border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Server className="h-4 w-4 text-cyan-400" />
          Backend Health &amp; Dataset Information
        </div>
        {health ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {Object.entries(health).map(([k, v]) => (
              <div key={k} className="p-3 rounded-lg bg-[#0B1120] border border-slate-800">
                <div className="text-slate-400 uppercase text-[10px] tracking-wider">{k.replace(/_/g, ' ')}</div>
                <div className="font-mono text-slate-100 mt-1">{String(v)}</div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400">Checking backend status...</p>
        )}
      </div>

      <div className="rounded-xl bg-[#111827] border border-slate-800 p-6 space-y-4">
        <h2 className="text-sm font-semibold text-white">Hackathon Demo Data Management</h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          Safely resets all simulation sessions, scores, and generated reports back to the initial demonstration seed without deleting playbook definitions.
        </p>
        <button
          onClick={handleReset}
          disabled={resetting}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-medium"
        >
          <RefreshCw className={`h-4 w-4 ${resetting ? 'animate-spin' : ''}`} />
          {resetting ? 'Resetting Demo Data...' : 'Reset Demo Data'}
        </button>
        {message && <div className="text-xs text-emerald-400">{message}</div>}
      </div>
    </div>
  );
};
