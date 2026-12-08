import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  ChevronDown,
  RotateCcw,
  Zap,
  Plus,
  LogOut,
  Copy
} from 'lucide-react';

export default function Navbar({ onOpenAddExpense }) {
  const {
    household,
    roommates,
    currentUser,
    setCurrentUserId,
    activeTab,
    setActiveTab,
    resetToDefaults,
    logoutUser,
    showToast
  } = useApp();

  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const tabs = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'bills', label: 'Bills' },
    { id: 'expenses', label: 'Expenses' },
    { id: 'chores', label: 'Chores' },
    { id: 'ai-insights', label: 'AI Suite', highlight: true },
    { id: 'sustainability', label: 'Eco Hub' },
  ];

  const firstName = currentUser.name?.split(' ')[0] || 'User';
  const initial = firstName.charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-40 bg-canvas-bg/95 backdrop-blur-md border-b border-border-hairline">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Left: Brand */}
          <div
            className="flex items-center gap-2 cursor-pointer shrink-0"
            onClick={() => setActiveTab('dashboard')}
          >
            <div className="w-7 h-7 rounded bg-signal-orange border border-ink-primary flex items-center justify-center">
              <Zap className="w-4 h-4 text-ink-primary fill-ink-primary" />
            </div>
            <span className="font-display text-[17px] font-bold tracking-tight text-ink-primary">
              RoomMate AI
            </span>
            <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-surface-muted text-ink-secondary">
              v2.0
            </span>
          </div>

          {/* Center: Clean Pill Navigation (Desktop) */}
          <nav className="hidden lg:flex items-center bg-surface-card border border-ink-primary/20 rounded-full p-1 gap-0.5">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#FF5500] text-white font-semibold shadow-sm'
                      : 'text-[#4A4946] hover:text-[#111111]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.highlight && !isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-signal-orange" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: + Log Expense & User Pill */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={onOpenAddExpense}
              className="swiss-btn-orange inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[13px] font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Log Expense</span>
              <span className="sm:hidden">Expense</span>
            </button>

            {/* Profile Switcher Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="flex items-center gap-2 px-2.5 py-1 rounded-full border border-ink-primary/25 bg-surface-card hover:border-ink-primary transition-colors text-left"
              >
                <span className="w-6 h-6 rounded-full bg-ink-primary text-white font-mono text-[11px] font-bold flex items-center justify-center">
                  {initial}
                </span>
                <span className="hidden sm:inline text-[13px] font-semibold text-ink-primary">
                  {firstName}
                </span>
                <span className="hidden sm:inline text-ink-secondary">•</span>
                <span className="font-mono text-[12px] font-bold text-signal-orange">
                  {currentUser.karmaPoints} pts
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-ink-secondary" />
              </button>

              {isProfileOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-[#FDFCF9] border-[1.5px] border-[#111111] shadow-[6px_6px_0px_#111111] p-2.5 z-50">
                  <div className="px-3 py-2 border-b border-border-hairline">
                    <p className="font-mono text-[10px] font-bold text-ink-secondary uppercase tracking-wider">
                      Switch Roommate View
                    </p>
                    <p className="text-[11px] text-ink-secondary mt-0.5">
                      Inspect balances &amp; tasks from any flatmate
                    </p>
                  </div>
                  <div className="py-1.5 space-y-1 max-h-60 overflow-y-auto">
                    {roommates.map((rm) => {
                      const isCurrent = rm.id === currentUser.id;
                      return (
                        <button
                          key={rm.id}
                          onClick={() => {
                            setCurrentUserId(rm.id);
                            setIsProfileOpen(false);
                          }}
                          className={`group w-full flex items-center justify-between p-2 rounded-xl text-left transition-colors ${
                            isCurrent
                              ? 'bg-[#FFF0E8] text-[#111111] font-semibold border-[1.5px] border-[#FF5500]'
                              : 'bg-[#FDFCF9] text-[#111111] border border-transparent hover:bg-[#111111] hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={rm.avatar}
                              alt={rm.name}
                              className="w-7 h-7 rounded-full object-cover border border-ink-primary/20 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate">{rm.name}</div>
                              <div
                                className={`font-mono text-[10px] truncate ${
                                  isCurrent
                                    ? 'text-ink-secondary'
                                    : 'text-ink-secondary group-hover:text-neutral-300'
                                }`}
                              >
                                {rm.room.split(' ')[0]} • {rm.rentSharePercent}% rent
                              </div>
                            </div>
                          </div>
                          <span
                            className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                              isCurrent
                                ? 'bg-[#FF5500] text-white'
                                : 'bg-[#EFECE6] text-[#FF5500] group-hover:bg-[#FF5500] group-hover:text-white'
                            }`}
                          >
                            {rm.karmaPoints} pts
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t border-border-hairline space-y-1">
                    <button
                      onClick={() => {
                        const code = household.inviteCode || 'FLAT-402X';
                        navigator.clipboard?.writeText(code).catch(() => {});
                        showToast(`Invite code ${code} copied — share it with your roommates!`, 'success');
                        setIsProfileOpen(false);
                      }}
                      className="w-full flex items-center justify-between px-3 py-1.5 text-xs font-semibold text-ink-primary rounded-lg hover:bg-surface-muted transition-colors"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Copy className="w-3.5 h-3.5 text-ink-secondary" />
                        Copy Invite Code
                      </span>
                      <code className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-orange-tint text-signal-orange font-bold">
                        {household.inviteCode || 'FLAT-402X'}
                      </code>
                    </button>
                    <button
                      onClick={() => {
                        setIsProfileOpen(false);
                        logoutUser();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink-primary rounded-lg hover:bg-surface-muted transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm('Reset all bills, chores, and balances to demo defaults?')) {
                          resetToDefaults();
                          setIsProfileOpen(false);
                        }
                      }}
                      className="w-full flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-signal-orange rounded-lg hover:bg-orange-tint transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset Demo Seeds
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Strip */}
        <nav className="flex lg:hidden items-center gap-1.5 overflow-x-auto pb-2.5 pt-1">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-[#FF5500] text-white font-semibold'
                    : 'bg-[#FDFCF9] border border-[#D8D4CC] text-[#4A4946]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
