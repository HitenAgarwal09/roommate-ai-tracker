import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Receipt,
  Plus,
  Send,
  Home,
  Zap,
  Droplets,
  Flame,
  Wifi,
  Trash,
  ShieldCheck,
  Bell
} from 'lucide-react';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function RentUtilitiesView({ onOpenAddBill }) {
  const {
    household,
    roommates,
    bills,
    markBillPaid,
    reminders,
    dispatchReminderAlerts,
    showToast
  } = useApp();

  const [filter, setFilter] = useState('all'); // 'all', 'pending', 'overdue', 'paid'
  const [sentAlerts, setSentAlerts] = useState(false);
  const [isDispatching, setIsDispatching] = useState(false);
  const [dispatchResult, setDispatchResult] = useState(null);

  const getCategoryIcon = (category) => {
    switch (category?.toLowerCase()) {
      case 'electricity':
      case 'electric':
        return <Zap className="w-4 h-4 text-ink-primary" />;
      case 'water':
        return <Droplets className="w-4 h-4 text-ink-primary" />;
      case 'gas':
        return <Flame className="w-4 h-4 text-signal-orange" />;
      case 'internet':
        return <Wifi className="w-4 h-4 text-ink-primary" />;
      case 'trash':
        return <Trash className="w-4 h-4 text-ink-primary" />;
      case 'rent':
        return <Home className="w-4 h-4 text-ink-primary" />;
      default:
        return <Receipt className="w-4 h-4 text-ink-primary" />;
    }
  };

  const utilityBills = bills.filter((b) => b.category !== 'Rent');
  const filteredBills = utilityBills.filter((bill) => {
    if (filter === 'all') return true;
    return bill.status === filter;
  });

  const rentBill =
    bills.find((b) => b.category === 'Rent' && b.status !== 'paid') ||
    bills.find((b) => b.category === 'Rent') || {
      amount: household.monthlyRent,
      dueDate: '2026-11-05',
      status: 'paid',
    };
  const rentPaidBy = roommates.find((rm) => rm.id === rentBill.paidById);

  const handleDispatchAlerts = async () => {
    setIsDispatching(true);
    try {
      const res = await dispatchReminderAlerts();
      setDispatchResult(res);
      setSentAlerts(true);
    } catch (err) {
      showToast(err.message || 'Failed to dispatch alerts.', 'error');
    } finally {
      setIsDispatching(false);
    }
  };

  const barColors = [
    'bg-ink-primary',
    'bg-ink-primary/85',
    'bg-ink-primary/70',
    'bg-ink-secondary',
    'bg-ink-secondary/75'
  ];

  const reminderRows = Array.isArray(reminders) ? reminders.slice(0, 4) : [];

  return (
    <div className="space-y-7">
      {/* Top Card: 01 / MASTER LEASE */}
      <div className="swiss-card p-7 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-secondary">
              <span>01 / Master Lease</span>
              <span className="text-ink-primary">Exact Integer-Paise Split</span>
            </div>
            <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] text-ink-primary mt-2">
              Monthly Flat Rent — <span className="font-mono">{formatCurrency(rentBill.amount)}</span>
            </h1>
            <p className="text-[13px] text-ink-secondary mt-1">
              {household.name} • {household.address}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-canvas-bg border border-border-hairline">
              <ShieldCheck className="w-4 h-4 text-ink-primary" />
              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-ink-secondary">
                  Cycle Status
                </div>
                <div className="text-[12px] font-semibold text-ink-primary">
                  Due {formatDate(rentBill.dueDate)} •{' '}
                  {rentBill.status === 'paid'
                    ? rentPaidBy
                      ? `Paid by ${rentPaidBy.name.split(' ')[0]}`
                      : 'Settled'
                    : rentBill.status === 'overdue'
                    ? 'Overdue'
                    : 'Pending Payment'}
                </div>
              </div>
            </div>

            {rentBill.id && rentBill.status !== 'paid' ? (
              <button
                onClick={() => markBillPaid(rentBill.id)}
                className="swiss-btn-orange inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-semibold"
              >
                <ShieldCheck className="w-4 h-4" />
                Pay Rent (Mark Paid)
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-ink-primary text-white font-mono text-[11px] font-bold uppercase">
                ✓ Rent Paid
              </span>
            )}

            <button
              onClick={onOpenAddBill}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-ink-primary bg-surface-card hover:bg-ink-primary hover:text-white text-[13px] font-semibold text-ink-primary transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Bill
            </button>
          </div>
        </div>

        {/* Segmented Proportional Bar */}
        <div className="w-full h-2.5 rounded-full overflow-hidden flex gap-0.5 bg-surface-muted">
          {roommates.map((rm, idx) => (
            <div
              key={rm.id}
              style={{ width: `${rm.rentSharePercent}%` }}
              className={`${barColors[idx % barColors.length]} h-full rounded-full`}
              title={`${rm.name}: ${rm.rentSharePercent}%`}
            />
          ))}
        </div>

        {/* Clean Roommate Share Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 pt-1">
          {roommates.map((rm) => {
            const share = (Number(rentBill.amount || 0) * Number(rm.rentSharePercent || 0)) / 100;
            return (
              <div
                key={rm.id}
                className="p-3.5 rounded-xl bg-canvas-bg border border-border-hairline"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-ink-primary truncate">
                    {rm.name.split(' ')[0]}
                  </span>
                  <span className="font-mono text-[12px] text-ink-secondary">
                    {rm.rentSharePercent}%
                  </span>
                </div>
                <div className="font-mono text-[15px] font-bold text-ink-primary mt-1.5">
                  {formatCurrency(share)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2-Column Split Below */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Card: 02 / TELEMETRY Behaviour-Aware Reminders */}
        <div className="lg:col-span-5 swiss-card p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3 pb-5 border-b border-border-hairline">
              <div>
                <div className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-secondary">
                  02 / Telemetry
                </div>
                <h2 className="font-display text-[20px] font-bold tracking-[-0.02em] text-ink-primary mt-1">
                  Behaviour-Aware Reminders
                </h2>
              </div>
              <Bell className="w-4 h-4 text-ink-primary mt-1" />
            </div>

            <div className="divide-y divide-border-hairline mt-2">
              {reminderRows.length === 0 ? (
                <div className="py-8 text-center text-[13px] text-ink-secondary">
                  All bills in {household.name} are settled — no pending reminders right now.
                </div>
              ) : (
                reminderRows.map((item, idx) => {
                  const delayDays = Number(item.avgPaymentDelayDays || 0);
                  const lagFormatted = delayDays >= 0 ? `+${delayDays}` : `${delayDays}`;
                  const isUrgent =
                    item.urgency?.startsWith('High') ||
                    item.urgency?.includes('Adaptive');
                  const badgeText = item.urgency
                    ? `${item.urgency} (${item.recommendedLeadDays ?? 2}d lead)`
                    : 'Standard (2d lead)';
                  return (
                    <div key={item.id || idx} className="py-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-ink-primary truncate">
                          {item.memberName || item.roommateName} • {item.billTitle}
                        </p>
                        <p className="font-mono text-[11px] text-ink-secondary mt-0.5">
                          Avg. settlement lag: {lagFormatted} days
                        </p>
                      </div>
                      <span
                        className={`font-mono text-[11px] font-semibold px-2.5 py-1 rounded-md shrink-0 ${
                          isUrgent
                            ? 'bg-orange-tint text-signal-orange border border-signal-orange/30'
                            : 'bg-surface-muted text-ink-primary'
                        }`}
                      >
                        {badgeText}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <button
            onClick={handleDispatchAlerts}
            disabled={isDispatching}
            className="mt-5 w-full py-3 px-4 rounded-xl bg-canvas-bg hover:bg-surface-muted border-[1.5px] border-ink-primary text-[13px] font-semibold text-ink-primary flex items-center justify-center gap-2 transition-colors"
          >
            <Send className="w-3.5 h-3.5 text-signal-orange" />
            <span>
              {isDispatching ? 'Dispatching Alerts...' : sentAlerts ? 'Alerts Dispatched ✓' : 'Dispatch Email Alerts'}
            </span>
          </button>

          {dispatchResult && (
            <div className="mt-4 p-3.5 rounded-xl bg-canvas-bg border border-border-hairline space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="font-bold uppercase text-ink-primary">
                  Mode: {dispatchResult.mode}
                </span>
                <span className={dispatchResult.configured ? 'text-ink-primary font-semibold' : 'text-signal-orange font-semibold'}>
                  {dispatchResult.configured
                    ? `${dispatchResult.dispatchedCount} sent`
                    : 'Not configured for live SMTP/Resend'}
                </span>
              </div>

              {!dispatchResult.configured && (
                <p className="text-[11px] text-ink-secondary leading-relaxed">
                  Add <code className="font-mono text-ink-primary">RESEND_API_KEY</code> (or <code className="font-mono text-ink-primary">SMTP_HOST</code>) in Render Environment to send automatic emails, or use 1-click links below:
                </p>
              )}

              {dispatchResult.results?.length > 0 && (
                <div className="space-y-1.5 max-h-36 overflow-y-auto pt-1">
                  {dispatchResult.results.slice(0, 5).map((r, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="truncate text-ink-primary font-medium">
                        {r.memberName?.split(' ')[0]} ({r.email})
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {r.mailtoLink && (
                          <a
                            href={r.mailtoLink}
                            className="px-2 py-0.5 rounded border border-ink-primary bg-surface-card hover:bg-ink-primary hover:text-white font-mono text-[10px]"
                          >
                            Mail
                          </a>
                        )}
                        {r.whatsappLink && (
                          <a
                            href={r.whatsappLink}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2 py-0.5 rounded bg-orange-tint text-signal-orange border border-signal-orange/40 font-mono text-[10px] font-bold"
                          >
                            WhatsApp
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Card: 03 / LEDGER Utility Bills */}
        <div className="lg:col-span-7 swiss-card p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border-hairline">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-secondary">
                03 / Ledger
              </div>
              <h2 className="font-display text-[20px] font-bold tracking-[-0.02em] text-ink-primary mt-1">
                Utility Bills
              </h2>
            </div>

            <div className="flex items-center gap-1 bg-canvas-bg border border-border-hairline rounded-lg p-1 self-start sm:self-auto">
              {['all', 'pending', 'overdue', 'paid'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setFilter(tab)}
                  className={`px-2.5 py-1 rounded-md text-[12px] font-medium capitalize transition-colors ${
                    filter === tab
                      ? 'bg-ink-primary text-white font-semibold'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-border-hairline mt-2">
            {filteredBills.length === 0 ? (
              <div className="py-10 text-center text-[13px] text-ink-secondary">
                No utility bills match this filter.
              </div>
            ) : (
              filteredBills.map((bill) => {
                const isOverdue = bill.status === 'overdue';
                const isPaid = bill.status === 'paid';
                return (
                  <div
                    key={bill.id}
                    className="py-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-canvas-bg border border-border-hairline flex items-center justify-center shrink-0">
                        {getCategoryIcon(bill.category)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-ink-primary truncate">
                          {bill.title}
                        </p>
                        <p className="font-mono text-[13px] font-bold text-ink-secondary">
                          {formatCurrency(bill.amount)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`font-mono text-[11px] font-bold uppercase px-2.5 py-1 rounded ${
                          isOverdue
                            ? 'bg-orange-tint text-signal-orange border border-signal-orange/40'
                            : isPaid
                            ? 'bg-ink-primary text-white'
                            : 'bg-surface-muted text-ink-primary'
                        }`}
                      >
                        {isOverdue ? '! OVERDUE' : isPaid ? '✓ PAID' : '• PENDING'}
                      </span>

                      {isPaid ? (
                        <span className="text-[12px] font-medium text-ink-secondary px-2">
                          Settled
                        </span>
                      ) : (
                        <button
                          onClick={() => markBillPaid(bill.id)}
                          className="px-3 py-1.5 rounded-lg border border-ink-primary bg-surface-card hover:bg-ink-primary hover:text-white text-[12px] font-semibold text-ink-primary transition-colors"
                        >
                          I Paid This
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
