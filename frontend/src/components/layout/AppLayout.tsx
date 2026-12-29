import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  FileBarChart2,
  GitCompare,
  History,
  LayoutDashboard,
  Menu,
  SearchCheck,
  Settings,
  Shield,
  ShieldAlert,
  X,
} from 'lucide-react';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

const navItems: NavItem[] = [
  { label: 'Overview Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'BAS Playbook Library', to: '/playbooks', icon: BookOpen },
  { label: 'Simulation Workspace', to: '/simulation', icon: Activity },
  { label: 'Detection Center', to: '/detection', icon: SearchCheck },
  { label: 'MITRE ATT&CK Explorer', to: '/mitre', icon: ShieldAlert },
  { label: 'Sigma Detection Rules', to: '/sigma', icon: Shield },
  { label: 'Control Effectiveness Reports', to: '/reports', icon: FileBarChart2 },
  { label: 'Playbook Comparison', to: '/comparison', icon: GitCompare },
  { label: 'Session History', to: '/history', icon: History },
  { label: 'Settings', to: '/settings', icon: Settings },
];

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const currentNav =
    navItems.find((item) =>
      item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to),
    ) || navItems[0];

  return (
    <div className="min-h-screen bg-[#080D18] text-[#F8FAFC] flex">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0B1120] border-r border-slate-800 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-[#2563EB] flex items-center justify-center shadow-sm">
              <BarChart3 className="h-4 w-4 text-white" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-wide text-white">PWNDORA BASLab</div>
              <div className="text-[10px] uppercase tracking-wider text-cyan-400">
                T-03 EPME Training
              </div>
            </div>
          </div>
          <button
            className="lg:hidden text-slate-400 hover:text-white"
            onClick={() => setMobileOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#2563EB]/15 text-blue-400 border border-[#2563EB]/30'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Environment Badge */}
        <div className="p-4 border-t border-slate-800">
          <div className="rounded-lg bg-[#111827] border border-slate-800 p-3">
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Synthetic Training Mode
            </div>
            <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
              Controlled local environment. No live attacks or production endpoints.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-16 bg-[#080D18]/90 backdrop-blur border-b border-slate-800 px-4 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <button
              className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-400 truncate">
              <span className="hidden sm:inline">PWNDORA BASLab</span>
              <span className="hidden sm:inline text-slate-600">/</span>
              <span className="text-slate-100 font-medium truncate">{currentNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
              PoC Active
            </span>
            <button
              className="relative p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
              title="Notifications"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-blue-500" />
            </button>
            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-800">
              <div className="h-8 w-8 rounded-full bg-[#2563EB]/20 border border-[#2563EB]/40 flex items-center justify-center text-xs font-semibold text-blue-300">
                SA
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-xs font-medium text-slate-100">SOC Analyst</div>
                <div className="text-[11px] text-slate-400">analyst.soc</div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 lg:p-8 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
