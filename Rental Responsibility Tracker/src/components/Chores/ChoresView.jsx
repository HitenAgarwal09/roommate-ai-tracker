import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Plus,
  RefreshCw,
  ArrowRightLeft,
  Trophy,
  Check
} from 'lucide-react';
import { formatRelativeDays } from '../../utils/formatters';

export default function ChoresView({ onOpenAddChore, onOpenSwapModal }) {
  const {
    chores,
    roommates,
    toggleChore,
    rotateChoresFairly
  } = useApp();

  const [filter, setFilter] = useState('all'); // 'all', 'pending', 'completed'

  const filteredChores = chores.filter((c) => {
    if (filter === 'pending') return c.status !== 'completed';
    if (filter === 'completed') return c.status === 'completed';
    return true;
  });

  const sortedRoommates = [...roommates].sort((a, b) => (b.karmaPoints || 0) - (a.karmaPoints || 0));
  const topScore = Math.max(sortedRoommates[0]?.karmaPoints || 1, 1);

  const getRoommate = (id) => roommates.find((r) => r.id === id) || { name: 'Flatmate' };

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-secondary">
            04 / Chore Rota &amp; Karma • Cycle #14 Active
          </div>
          <h1 className="font-display text-[26px] sm:text-[30px] font-bold tracking-[-0.02em] text-ink-primary mt-1">
            Household Chores &amp; Karma
          </h1>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            onClick={rotateChoresFairly}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-card border border-border-hairline hover:border-ink-primary text-[13px] font-semibold text-ink-primary transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-ink-secondary" />
            <span>Fair Auto-Rotate</span>
          </button>

          <button
            onClick={onOpenAddChore}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-card border-[1.5px] border-ink-primary shadow-[3px_3px_0px_#111111] hover:bg-surface-muted text-[13px] font-semibold text-ink-primary transition-all"
          >
            <Plus className="w-4 h-4 text-signal-orange" />
            <span>Add Chore</span>
          </button>
        </div>
      </div>

      {/* 5-Column Karma Leaderboard Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {sortedRoommates.map((rm, idx) => {
          const isLeader = idx === 0;
          const pct = Math.round(((rm.karmaPoints || 0) / topScore) * 100);
          return (
            <div
              key={rm.id}
              className={`rounded-2xl bg-surface-card p-5 flex flex-col justify-between min-h-[124px] ${
                isLeader
                  ? 'border-2 border-signal-orange shadow-[4px_4px_0px_#FF5500]'
                  : 'border border-border-hairline'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded ${
                    isLeader
                      ? 'bg-orange-tint text-signal-orange'
                      : 'bg-surface-muted text-ink-primary'
                  }`}
                >
                  #{idx + 1} {isLeader ? 'LEADER' : ''}
                </span>
                {isLeader ? (
                  <Trophy className="w-4 h-4 text-signal-orange" />
                ) : (
                  <span className="font-mono text-[12px] text-ink-secondary">{pct}%</span>
                )}
              </div>

              <div className="mt-4">
                <div className="font-display text-[15px] font-bold text-ink-primary">
                  {rm.name.split(' ')[0]}
                </div>
                <div className="font-mono text-[13px] text-ink-secondary mt-0.5">
                  {rm.karmaPoints} pts
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Rota Queue Header */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[12px] font-bold uppercase tracking-[0.06em] text-ink-primary">
              Active Rota Queue
            </span>
            <span className="font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded bg-surface-muted text-ink-secondary">
              {filteredChores.length} Assignments
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {['all', 'pending', 'completed'].map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`px-3 py-1 rounded-full text-[12px] font-medium capitalize transition-colors ${
                  filter === tab
                    ? 'bg-ink-primary text-white font-semibold'
                    : 'bg-surface-card border border-border-hairline text-ink-secondary hover:text-ink-primary'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Clean 3-Card Chore Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {filteredChores.map((chore) => {
            const assignee = getRoommate(chore.assignedRoommateId);
            const isCompleted = chore.status === 'completed';
            const initial = assignee.name.charAt(0).toUpperCase();

            return (
              <div
                key={chore.id}
                className="swiss-card p-6 flex flex-col justify-between min-h-[190px]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded bg-orange-tint text-signal-orange">
                      +{chore.karmaReward} PTS
                    </span>
                    <span className="font-mono text-[11px] font-medium uppercase text-ink-secondary">
                      {isCompleted ? 'VERIFIED' : formatRelativeDays(chore.dueDate)}
                    </span>
                  </div>

                  <h3
                    className={`font-display text-[17px] font-bold mt-4 ${
                      isCompleted ? 'line-through text-ink-secondary' : 'text-ink-primary'
                    }`}
                  >
                    {chore.title}
                  </h3>
                </div>

                <div className="pt-4 mt-5 border-t border-border-hairline flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-full bg-surface-muted border border-border-hairline font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                      {initial}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] text-ink-secondary">Assignee</div>
                      <div className="text-[13px] font-semibold text-ink-primary truncate">
                        {assignee.name.split(' ')[0]}
                      </div>
                    </div>
                  </div>

                  {isCompleted ? (
                    <button
                      type="button"
                      onClick={() => toggleChore(chore.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink-primary text-white text-[12px] font-semibold"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Completed</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenSwapModal(chore)}
                        title="Swap Chore"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border-hairline bg-canvas-bg hover:border-ink-primary text-[12px] font-medium text-ink-primary transition-colors"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        <span>Swap</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleChore(chore.id)}
                        className="px-3.5 py-1.5 rounded-lg bg-surface-card border-[1.5px] border-ink-primary shadow-[2px_2px_0px_#111111] hover:bg-signal-orange hover:text-white text-[12px] font-semibold text-ink-primary transition-colors"
                      >
                        Complete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
