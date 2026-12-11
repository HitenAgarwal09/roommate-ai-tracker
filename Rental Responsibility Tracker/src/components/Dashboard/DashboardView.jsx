import React from 'react';
import { useApp } from '../../context/AppContext';
import {
  ShieldCheck,
  Clock,
  PieChart,
  Zap,
  Flame,
  Check
} from 'lucide-react';
import { formatCurrency, formatRelativeDays } from '../../utils/formatters';

export default function DashboardView({ onOpenSettleModal }) {
  const {
    household,
    roommates,
    currentUser,
    balances,
    simplifiedDebts,
    bills,
    expenses,
    chores,
    setActiveTab,
    toggleChore,
    settleDebt,
    showToast
  } = useApp();

  const userBalance = balances[currentUser.id] || 0;
  const isOwed = userBalance > 0.01;
  const owes = userBalance < -0.01;

  const openBills = bills.filter(b => b.status === 'overdue' || b.status === 'pending');
  const totalMonthlyBurn =
    bills.reduce((acc, b) => acc + Number(b.amount || 0), 0) +
    expenses.reduce((acc, e) => acc + Number(e.amount || 0), 0);

  const myPendingChores = chores.filter(
    c => c.assignedRoommateId === currentUser.id && c.status !== 'completed'
  );

  const getRoommate = (id) => roommates.find(r => r.id === id) || { name: 'Roommate', room: 'Flat' };
  const firstName = currentUser.name?.split(' ')[0] || 'User';

  return (
    <div className="space-y-8">
      {/* Clean Greeting Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] sm:text-[36px] font-bold tracking-[-0.03em] text-ink-primary leading-tight">
            Namaste, {firstName}
          </h1>
          <p className="text-[14px] text-ink-secondary mt-1">
            {household.name} • {currentUser.room} ({currentUser.rentSharePercent}% share) • Invite:{' '}
            <span className="font-mono font-semibold text-ink-primary">
              {household.inviteCode || 'FLAT-402X'}
            </span>
          </p>
        </div>

        <button
          onClick={() => onOpenSettleModal()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-card border-[1.5px] border-ink-primary shadow-[3px_3px_0px_#111111] hover:bg-surface-muted text-[13px] font-semibold text-ink-primary transition-all self-start sm:self-auto"
        >
          <ShieldCheck className="w-4 h-4 text-signal-orange" />
          <span>Settle via UPI</span>
        </button>
      </div>

      {/* 3 Spacious KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* KPI 1: Net Balance */}
        <div className="swiss-card p-7 flex flex-col justify-between min-h-[164px]">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-secondary">
              Your Net Balance
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-signal-orange" />
          </div>

          <div className="my-3 font-mono text-[32px] font-bold tracking-[-0.03em] text-ink-primary">
            {isOwed
              ? `+${formatCurrency(userBalance)}`
              : owes
              ? `-${formatCurrency(Math.abs(userBalance))}`
              : formatCurrency(0)}
          </div>

          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-tint text-signal-orange font-mono text-[11px] font-semibold">
              {isOwed ? '↑ Owed to you' : owes ? '↓ You owe' : '✓ All settled'}
            </span>
          </div>
        </div>

        {/* KPI 2: Monthly Flat Spend */}
        <div className="swiss-card p-7 flex flex-col justify-between min-h-[164px]">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-secondary">
              Monthly Flat Spend
            </span>
            <PieChart className="w-4 h-4 text-ink-secondary" />
          </div>

          <div className="my-3 font-mono text-[32px] font-bold tracking-[-0.03em] text-ink-primary">
            {formatCurrency(totalMonthlyBurn)}
          </div>

          <div>
            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-surface-muted text-ink-secondary font-mono text-[11px] font-medium">
              Current Cycle
            </span>
          </div>
        </div>

        {/* KPI 3: Pending Tasks */}
        <div className="swiss-card p-7 flex flex-col justify-between min-h-[164px]">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-secondary">
              Pending Tasks
            </span>
            <Clock className="w-4 h-4 text-signal-orange" />
          </div>

          <div className="my-3 font-display text-[26px] font-bold tracking-[-0.02em] text-ink-primary">
            {openBills.length} {openBills.length === 1 ? 'Bill' : 'Bills'} • {myPendingChores.length}{' '}
            {myPendingChores.length === 1 ? 'Chore' : 'Chores'}
          </div>

          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-signal-orange" />
            <span className="text-[12px] font-medium text-signal-orange">
              Due this week
            </span>
          </div>
        </div>
      </div>

      {/* 2-Column Split Below */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Quick UPI Settlements */}
        <div className="lg:col-span-7 swiss-card p-7">
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-border-hairline">
            <div>
              <h2 className="font-display text-[20px] font-bold tracking-[-0.02em] text-ink-primary">
                Quick UPI Settlements
              </h2>
              <p className="text-[13px] text-ink-secondary mt-0.5">
                Algorithm-optimized direct repayments
              </p>
            </div>
            <span className="font-mono text-[11px] font-semibold px-2.5 py-1 rounded-md bg-surface-muted text-ink-secondary">
              {simplifiedDebts.length} pending
            </span>
          </div>

          <div className="divide-y divide-border-hairline">
            {simplifiedDebts.length === 0 ? (
              <div className="py-10 text-center">
                <p className="font-display text-[16px] font-semibold text-ink-primary">
                  All roommate tabs are settled
                </p>
                <p className="text-[13px] text-ink-secondary mt-1">
                  No pending UPI transfers right now.
                </p>
              </div>
            ) : (
              [...simplifiedDebts]
                .sort((a, b) => {
                  const aFrom = a.fromId || (typeof a.from === 'string' ? a.from : a.from?.id);
                  const aTo = a.toId || (typeof a.to === 'string' ? a.to : a.to?.id);
                  const bFrom = b.fromId || (typeof b.from === 'string' ? b.from : b.from?.id);
                  const bTo = b.toId || (typeof b.to === 'string' ? b.to : b.to?.id);
                  const aMine = aFrom === currentUser.id || aTo === currentUser.id ? 0 : 1;
                  const bMine = bFrom === currentUser.id || bTo === currentUser.id ? 0 : 1;
                  return aMine - bMine;
                })
                .slice(0, 4)
                .map((debt, idx) => {
                  const fromId = debt.fromId || (typeof debt.from === 'string' ? debt.from : debt.from?.id);
                  const toId = debt.toId || (typeof debt.to === 'string' ? debt.to : debt.to?.id);
                  const fromUser = (typeof debt.from === 'object' && debt.from?.name) ? debt.from : getRoommate(fromId);
                  const toUser = (typeof debt.to === 'object' && debt.to?.name) ? debt.to : getRoommate(toId);
                  const initials = fromUser.name
                    .split(' ')
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();

                  const isPayer = fromId === currentUser.id;
                  const isRecipient = toId === currentUser.id;

                  const handleRemindPayer = () => {
                    const upi = currentUser.paymentHandle || currentUser.email || 'UPI';
                    const msg = `Hey ${fromUser.name.split(' ')[0]}, quick reminder to settle ${formatCurrency(debt.amount)} via UPI (${upi}) on RoomMate AI.`;
                    navigator.clipboard?.writeText(msg).catch(() => {});
                    showToast(`Payment reminder copied for ${fromUser.name.split(' ')[0]}!`, 'info');
                  };

                  return (
                    <div
                      key={`${fromId}-${toId}-${idx}`}
                      className="py-4 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-surface-muted border border-border-hairline flex items-center justify-center font-mono text-[12px] font-bold text-ink-primary shrink-0">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-ink-primary truncate">
                            {isPayer
                              ? `You owe ${toUser.name}`
                              : isRecipient
                              ? `${fromUser.name} owes you`
                              : `${fromUser.name} owes ${toUser.name}`}
                          </p>
                          <p className="font-mono text-[12px] text-ink-secondary truncate">
                            {fromUser.room.split(' ')[0]} • Verhoeff verified
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="font-mono text-[15px] font-bold text-ink-primary mr-1">
                          {formatCurrency(debt.amount)}
                        </span>
                        {isPayer ? (
                          <button
                            onClick={() => onOpenSettleModal(debt)}
                            className="swiss-btn-orange px-3.5 py-1.5 rounded-lg text-[12px] font-semibold"
                          >
                            Pay Now
                          </button>
                        ) : isRecipient ? (
                          <>
                            <button
                              type="button"
                              onClick={handleRemindPayer}
                              className="px-3 py-1.5 rounded-lg border border-border-hairline bg-canvas-bg hover:border-ink-primary text-[12px] font-semibold text-ink-primary transition-colors"
                            >
                              Remind
                            </button>
                            <button
                              type="button"
                              onClick={() => settleDebt(fromId, toId, debt.amount, 'UPI Received')}
                              className="px-3 py-1.5 rounded-lg bg-ink-primary hover:bg-signal-orange text-white text-[12px] font-semibold transition-colors"
                            >
                              Received
                            </button>
                          </>
                        ) : (
                          <span className="font-mono text-[11px] font-semibold px-2.5 py-1 rounded bg-surface-muted text-ink-secondary">
                            Pending
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>

        {/* Right: Upcoming Responsibilities */}
        <div className="lg:col-span-5 swiss-card p-7">
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-border-hairline">
            <div>
              <h2 className="font-display text-[20px] font-bold tracking-[-0.02em] text-ink-primary">
                Upcoming Responsibilities
              </h2>
              <p className="text-[13px] text-ink-secondary mt-0.5">
                Bills &amp; flat chores assigned to you
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-md bg-orange-tint text-signal-orange font-mono text-[11px] font-bold">
              Action
            </span>
          </div>

          <div className="divide-y divide-border-hairline">
            {openBills.slice(0, 2).map((bill) => {
              const myShare = Number(bill.amount || 0) / Math.max(roommates.length, 1);
              const isOverdue = bill.status === 'overdue';
              return (
                <div
                  key={bill.id}
                  onClick={() => setActiveTab('bills')}
                  className="py-4 flex items-center justify-between gap-3 cursor-pointer hover:bg-canvas-bg/50 -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-surface-muted flex items-center justify-center shrink-0">
                      {isOverdue ? (
                        <Flame className="w-4 h-4 text-signal-orange" />
                      ) : (
                        <Zap className="w-4 h-4 text-ink-secondary" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-ink-primary truncate">
                        {bill.title}
                      </p>
                      <p className="font-mono text-[12px] text-ink-secondary truncate">
                        {formatCurrency(myShare)} share • {formatRelativeDays(bill.dueDate)}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`font-mono text-[10px] font-bold uppercase px-2.5 py-1 rounded shrink-0 ${
                      isOverdue
                        ? 'bg-signal-orange text-white'
                        : 'bg-surface-muted text-ink-secondary'
                    }`}
                  >
                    {isOverdue ? 'OVERDUE' : 'PENDING'}
                  </span>
                </div>
              );
            })}

            {myPendingChores.slice(0, 2).map((chore) => (
              <div
                key={chore.id}
                className="py-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleChore(chore.id)}
                    aria-label={`Mark ${chore.title} complete`}
                    className="w-5 h-5 rounded border-[1.5px] border-ink-primary bg-surface-card hover:bg-ink-primary hover:text-white flex items-center justify-center shrink-0 transition-colors group"
                  >
                    <Check className="w-3 h-3 opacity-0 group-hover:opacity-100" />
                  </button>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-ink-primary truncate">
                      {chore.title}
                    </p>
                    <p className="font-mono text-[12px] text-signal-orange font-semibold">
                      +{chore.karmaReward} Karma pts
                    </p>
                  </div>
                </div>

                <span className="font-mono text-[11px] text-ink-secondary shrink-0">
                  {formatRelativeDays(chore.dueDate)}
                </span>
              </div>
            ))}

            {openBills.length === 0 && myPendingChores.length === 0 && (
              <div className="py-8 text-center text-[13px] text-ink-secondary">
                No pending bills or chores assigned to you.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
