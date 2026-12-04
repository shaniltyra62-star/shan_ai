import React, { useState, useEffect } from 'react';
import {
  Activity,
  Brain,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  Globe,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Mic,
  Monitor,
  Settings,
  Smartphone,
  X,
} from 'lucide-react';
import { useShan } from '../context/ShanContext';
import { PageId } from '../types/shan';

interface NavItem {
  id: PageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'chat', label: 'AI Chat', icon: MessageSquare },
  { id: 'voice', label: 'Voice Assistant', icon: Mic },
  { id: 'brain', label: 'AI Brain', icon: Brain },
  { id: 'control', label: 'Computer Control', icon: Monitor },
  { id: 'web', label: 'Web Intelligence', icon: Globe },
  { id: 'tasks', label: 'Task Manager', icon: CheckSquare },
  { id: 'memory', label: 'Memory', icon: Database },
  { id: 'devices', label: 'Connected Devices', icon: Smartphone },
  { id: 'activity', label: 'Activity Centre', icon: Activity },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const CommandShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activePage,
    setActivePage,
    sidebarCollapsed,
    setSidebarCollapsed,
    health,
    settings,
  } = useShan();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [clock, setClock] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const currentNav = NAV_ITEMS.find((item) => item.id === activePage) || NAV_ITEMS[0];

  const handleNavClick = (id: PageId) => {
    setActivePage(id);
    setMobileMenuOpen(false);
  };

  const formattedTime = clock.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const formattedDate = clock.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="min-h-screen flex bg-[#04070f] text-slate-100 shan-grid-backdrop">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-cyan-500/15 bg-[#060b18]/92 backdrop-blur-xl transition-all duration-200 ${
          sidebarCollapsed ? 'w-[76px]' : 'w-[256px]'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80">
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setActivePage('overview')}
              className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300">
                <Cpu className="w-4 h-4" />
              </div>
              <span className="font-display font-semibold tracking-tight text-base text-white">
                SHAN AI
              </span>
            </button>
          )}
          {sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setActivePage('overview')}
              aria-label="SHAN AI Overview"
              className="mx-auto w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300 cursor-pointer"
            >
              <Cpu className="w-4 h-4" />
            </button>
          )}
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-md text-slate-400 hover:text-cyan-300 hover:bg-slate-800/60 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="px-2 pt-3 flex justify-center">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              className="p-1.5 rounded-md text-slate-400 hover:text-cyan-300 hover:bg-slate-800/60 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        <nav className="flex-1 py-4 px-2.5 space-y-1 overflow-y-auto" aria-label="Command Centre Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-400/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/45 border border-transparent'
                } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-300' : 'text-slate-400'}`} />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {!sidebarCollapsed && (
          <div className="p-4 border-t border-slate-800/80 text-xs text-slate-400 space-y-1">
            <div className="flex items-center justify-between">
              <span>Gemini Bridge</span>
              <span className={health?.status === 'online' ? 'text-emerald-400' : 'text-amber-400'}>
                {health?.status === 'online' ? 'Active' : 'Standby'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Windows Agent</span>
              <span className="text-slate-500">Disconnected</span>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Slide-Over Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#060b18] border-r border-cyan-500/20 flex flex-col z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300">
                  <Cpu className="w-4 h-4" />
                </div>
                <span className="font-display font-semibold text-base text-white">SHAN AI</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-400/30'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-300' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Command Header (Clean 3-zone structure) */}
        <header className="h-16 px-4 sm:px-6 border-b border-cyan-500/15 bg-[#050914]/85 backdrop-blur-md flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-300 hover:bg-slate-800/60 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">SHAN Command Centre</span>
              <span className="text-slate-600 hidden sm:inline" aria-hidden="true">/</span>
              <h1 className="font-display font-semibold text-base sm:text-lg text-white truncate">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-3 text-xs font-mono text-slate-400 tabular-nums whitespace-nowrap shrink-0">
            <span>{formattedDate}</span>
            <span aria-hidden="true" className="text-slate-700">·</span>
            <span className="text-cyan-300">{formattedTime}</span>
            {settings.shortcutEnabled && (
              <>
                <span aria-hidden="true" className="text-slate-700">·</span>
                <span>{settings.activationShortcut}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActivePage('voice')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-cyan-500/15 text-cyan-200 border border-cyan-400/35 hover:bg-cyan-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5 text-cyan-300" />
              <span>Voice Core</span>
            </button>
          </div>
        </header>

        {/* Page Viewport */}
        <main
          className={`flex-1 w-full max-w-[1440px] mx-auto ${
            settings.compactDensity ? 'p-4 sm:p-5' : 'p-4 sm:p-6 lg:p-8'
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
};
