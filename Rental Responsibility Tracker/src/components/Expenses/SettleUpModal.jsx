import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { X, IndianRupee, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function SettleUpModal({ isOpen, onClose, initialData = null }) {
  const { roommates, currentUser, settleDebt } = useApp();

  const resolveId = (val) => (typeof val === 'string' ? val : val?.id);
  const [fromId, setFromId] = useState(() => resolveId(initialData?.fromId || initialData?.from) || currentUser.id);
  const [toId, setToId] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('GPay / UPI');

  useEffect(() => {
    if (!isOpen) return;
    const startFrom = resolveId(initialData?.fromId || initialData?.from) || currentUser.id;
    setFromId(startFrom);
    const targetTo = resolveId(initialData?.toId || initialData?.to);
    if (targetTo) {
      setToId(targetTo);
    } else {
      const other = roommates.find(r => r.id !== startFrom);
      setToId(other ? other.id : '');
    }
    setAmount(initialData?.amount ? String(initialData.amount) : '');
  }, [initialData, isOpen, currentUser.id]);

  if (!isOpen) return null;

  const handleSettle = (e) => {
    e.preventDefault();
    if (!fromId || !toId || fromId === toId || !amount || Number(amount) <= 0) {
      alert('Please select two different roommates and enter a valid amount.');
      return;
    }

    settleDebt(fromId, toId, Number(amount), method);
    onClose();
  };

  const methods = ['GPay / UPI', 'PhonePe', 'Paytm UPI', 'IMPS / NEFT', 'Cash in Hand'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111111]/60 backdrop-blur-sm">
      <div className="w-full max-w-md bg-surface-card border-[1.5px] border-ink-primary shadow-[6px_6px_0px_#111111] rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-hairline">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-orange-tint border border-signal-orange/30 text-signal-orange flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
            <h3 className="font-display text-[17px] font-bold text-ink-primary">
              Settle Roommate Debt
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-surface-muted transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSettle} className="p-6 space-y-4">
          <div className="grid grid-cols-5 gap-2 items-center bg-canvas-bg p-3.5 rounded-xl border border-border-hairline">
            <div className="col-span-2">
              <label className="block font-mono text-[10px] font-bold uppercase text-ink-secondary mb-1">
                Payer
              </label>
              <select
                value={fromId}
                onChange={(e) => setFromId(e.target.value)}
                className="w-full text-[12px] font-semibold p-2 rounded-lg bg-surface-card border border-ink-primary text-ink-primary focus:outline-none focus:ring-2 focus:ring-signal-orange"
              >
                {roommates.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>

            <div className="col-span-1 flex justify-center text-signal-orange pt-4">
              <ArrowRight className="w-5 h-5" />
            </div>

            <div className="col-span-2">
              <label className="block font-mono text-[10px] font-bold uppercase text-ink-secondary mb-1">
                Recipient
              </label>
              <select
                value={toId}
                onChange={(e) => setToId(e.target.value)}
                className="w-full text-[12px] font-semibold p-2 rounded-lg bg-surface-card border border-ink-primary text-ink-primary focus:outline-none focus:ring-2 focus:ring-signal-orange"
              >
                {roommates.map((r) => (
                  <option key={r.id} value={r.id} disabled={r.id === fromId}>{r.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-primary mb-1.5">
              Settlement Amount (₹)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-ink-secondary font-bold text-sm">
                ₹
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full pl-8 pr-4 py-2.5 rounded-lg border border-ink-primary bg-canvas-bg text-ink-primary font-mono font-bold text-[15px] focus:outline-none focus:ring-2 focus:ring-signal-orange"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-primary mb-1.5">
              Payment Method
            </label>
            <div className="grid grid-cols-3 gap-2">
              {methods.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={`py-2 px-2 rounded-lg text-[11px] font-semibold border transition-colors ${
                    method === m
                      ? 'border-ink-primary bg-ink-primary text-white'
                      : 'border-border-hairline bg-canvas-bg text-ink-secondary hover:border-ink-primary hover:text-ink-primary'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-border-hairline bg-canvas-bg hover:border-ink-primary font-semibold text-[13px] text-ink-primary transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="swiss-btn-orange flex-1 py-2.5 rounded-xl font-display font-semibold text-[13px] flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              Record Payment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
