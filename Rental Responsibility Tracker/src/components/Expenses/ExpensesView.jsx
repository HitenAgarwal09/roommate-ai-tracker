import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Plus,
  Edit3,
  Flag,
  History,
  ShieldCheck,
  X
} from 'lucide-react';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function ExpensesView({ onOpenAddExpense, onOpenEditExpense }) {
  const { expenses, roommates, currentUser, editExpense, auditLogs } = useApp();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [disputingExp, setDisputingExp] = useState(null);
  const [disputeText, setDisputeText] = useState('');
  const [showAllAudit, setShowAllAudit] = useState(false);

  const categories = ['All', 'Groceries', 'Utilities', 'Household', 'Maintenance'];

  const filteredExpenses = expenses.filter((exp) => {
    if (exp.category === 'Settlement') return false;
    return selectedCategory === 'All' || exp.category === selectedCategory;
  });

  const getRoommateName = (id) => {
    const found = roommates.find((r) => r.id === id);
    return found ? found.name.split(' ')[0] : 'Flatmate';
  };

  const getUserShare = (exp) => {
    if (exp.splitType === 'percentage') {
      const pct = Number(currentUser.rentSharePercent || 20) / 100;
      return Number(exp.amount || 0) * pct;
    }
    return Number(exp.amount || 0) / Math.max(roommates.length, 1);
  };

  const handleSaveDispute = (e) => {
    e.preventDefault();
    if (!disputingExp || !disputeText.trim()) return;
    editExpense(disputingExp.id, { disputeNote: disputeText.trim() });
    setDisputingExp(null);
    setDisputeText('');
  };

  const visibleAuditLogs = showAllAudit ? auditLogs : auditLogs.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Top Filter & Action Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-1.5 rounded-full text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-ink-primary text-white font-semibold'
                    : 'bg-surface-card border border-border-hairline text-ink-secondary hover:border-ink-primary hover:text-ink-primary'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            onClick={() => setShowAllAudit((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-hairline bg-surface-card hover:border-ink-primary text-[13px] font-medium text-ink-primary transition-colors"
          >
            <History className="w-4 h-4 text-ink-secondary" />
            <span>Change History ({auditLogs.length})</span>
          </button>

          <button
            onClick={onOpenAddExpense}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-card border-[1.5px] border-ink-primary shadow-[3px_3px_0px_#111111] hover:bg-surface-muted text-[13px] font-semibold text-ink-primary transition-all"
          >
            <Plus className="w-4 h-4 text-signal-orange" />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Inline Dispute Prompt (only when flagging an item) */}
      {disputingExp && (
        <form
          onSubmit={handleSaveDispute}
          className="p-5 rounded-2xl bg-orange-tint border-[1.5px] border-signal-orange flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
        >
          <div className="flex-1">
            <div className="font-mono text-[11px] font-bold uppercase text-signal-orange mb-1">
              Flagging: {disputingExp.title}
            </div>
            <input
              type="text"
              required
              value={disputeText}
              onChange={(e) => setDisputeText(e.target.value)}
              placeholder="Enter dispute reason (e.g. Missing paneer pack)"
              className="w-full px-3.5 py-2 rounded-lg border border-ink-primary bg-surface-card text-[13px] focus:outline-none focus:ring-2 focus:ring-signal-orange"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="swiss-btn-orange px-4 py-2 rounded-lg text-[12px] font-semibold"
            >
              Log Dispute
            </button>
            <button
              type="button"
              onClick={() => {
                setDisputingExp(null);
                setDisputeText('');
              }}
              className="p-2 rounded-lg border border-ink-primary bg-surface-card text-ink-primary"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}

      {/* Clean 4-Column Expense Ledger Card */}
      <div className="swiss-card overflow-hidden">
        <div className="hidden md:grid grid-cols-12 px-7 py-4 border-b border-border-hairline font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-secondary">
          <div className="col-span-5">Item Title &amp; Payer</div>
          <div className="col-span-3 text-center">Split Rule</div>
          <div className="col-span-2 text-right">Your Share</div>
          <div className="col-span-2 text-right">Total Amount</div>
        </div>

        <div className="divide-y divide-border-hairline">
          {filteredExpenses.length === 0 ? (
            <div className="py-12 text-center text-[13px] text-ink-secondary">
              No shared expenses recorded in this category yet.
            </div>
          ) : (
            filteredExpenses.map((exp) => {
              const splitLabel =
                exp.splitType === 'percentage'
                  ? `${currentUser.rentSharePercent}% Room Weight`
                  : 'Equal Split';
              return (
                <div
                  key={exp.id}
                  className="px-6 sm:px-7 py-5 grid grid-cols-1 md:grid-cols-12 items-center gap-3 hover:bg-canvas-bg/50 transition-colors"
                >
                  <div className="md:col-span-5 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-[15px] font-semibold text-ink-primary truncate">
                        {exp.title}
                      </p>
                      {exp.disputeNote && (
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-orange-tint text-signal-orange border border-signal-orange/40">
                          DISPUTED
                        </span>
                      )}
                    </div>
                    <p className="text-[13px] text-ink-secondary mt-0.5">
                      Paid by {getRoommateName(exp.paidById)} • {formatDate(exp.date)}
                    </p>
                  </div>

                  <div className="md:col-span-3 md:text-center">
                    <span className="inline-block px-3 py-1 rounded-full bg-canvas-bg border border-border-hairline text-[12px] font-medium text-ink-primary">
                      {splitLabel}
                    </span>
                  </div>

                  <div className="md:col-span-2 md:text-right font-mono text-[14px] text-ink-secondary">
                    <span className="md:hidden text-xs mr-2">Your Share:</span>
                    {formatCurrency(getUserShare(exp))}
                  </div>

                  <div className="md:col-span-2 flex items-center md:justify-end gap-3">
                    <span className="font-mono text-[15px] font-bold text-ink-primary">
                      {formatCurrency(exp.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenEditExpense(exp)}
                      title="Edit Expense"
                      className="text-ink-secondary hover:text-ink-primary transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDisputingExp(exp);
                        setDisputeText(exp.disputeNote || '');
                      }}
                      title="Flag / Dispute Expense"
                      className="text-ink-secondary hover:text-signal-orange transition-colors"
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Traceable Audit Log Panel */}
      <div className="swiss-card p-6 sm:p-7">
        <div className="flex items-center justify-between pb-4 border-b border-border-hairline">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-ink-primary" />
            <h2 className="font-display text-[15px] font-bold text-ink-primary">
              Traceable Audit Log
            </h2>
          </div>
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-secondary">
            Immutable Ledger
          </span>
        </div>

        <div className="divide-y divide-border-hairline mt-1">
          {visibleAuditLogs.length === 0 ? (
            <p className="py-4 text-[13px] text-ink-secondary">No ledger events recorded yet.</p>
          ) : (
            visibleAuditLogs.map((log, idx) => (
              <div
                key={log.id || idx}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px]"
              >
                <div className="flex items-start sm:items-center gap-2.5">
                  <span
                    className={`font-mono text-[11px] font-bold uppercase shrink-0 ${
                      String(log.action).includes('DISPUTE')
                        ? 'text-signal-orange'
                        : 'text-ink-primary'
                    }`}
                  >
                    [{log.action || 'EVENT'}]
                  </span>
                  <span className="text-ink-primary">
                    • {log.summary || log.details || log.message || `${log.entityType || 'Record'} ${String(log.action || 'updated').toLowerCase()}`}
                    {log.actorName ? (
                      <span className="text-ink-secondary"> — by {log.actorName}</span>
                    ) : null}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-ink-secondary shrink-0">
                  {log.timestamp ? formatDate(log.timestamp) : 'Recent'}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
