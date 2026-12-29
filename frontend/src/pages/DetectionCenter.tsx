import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, SearchCheck } from 'lucide-react';

export const DetectionCenter: React.FC = () => {
  const navigate = useNavigate();
  const activeSession = localStorage.getItem('pwndora_active_session');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Security Event Investigation</h1>
        <p className="text-sm text-slate-400 mt-1">
          Analyze synthetic security evidence and identify the corresponding MITRE ATT&amp;CK technique, detection indicator, and defensive response.
        </p>
      </div>

      <div className="rounded-xl bg-[#111827] border border-slate-800 p-8 flex flex-col items-center text-center max-w-2xl">
        <div className="h-12 w-12 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center mb-4">
          <SearchCheck className="h-6 w-6 text-blue-400" />
        </div>
        <h2 className="text-lg font-semibold text-white">Interactive Detection Center</h2>
        <p className="text-sm text-slate-400 mt-2 leading-relaxed">
          All event triage, ATT&amp;CK technique selection, indicator identification, and immediate scoring feedback are executed live inside the step-by-step Simulation Workspace so future events stay protected server-side.
        </p>
        <div className="mt-6 flex flex-wrap gap-3 justify-center">
          {activeSession && (
            <button
              onClick={() => navigate(`/simulation/${activeSession}`)}
              className="px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-blue-600 text-white text-sm font-medium inline-flex items-center gap-2"
            >
              Resume Active Session ({activeSession})
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={() => navigate('/playbooks')}
            className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium"
          >
            Start New Investigation
          </button>
        </div>
      </div>
    </div>
  );
};
