import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { X, Receipt, Plus } from 'lucide-react';

export default function AddBillModal({ isOpen, onClose }) {
  const { roommates, addBill } = useApp();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Electricity');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  });
  const [paidById, setPaidById] = useState('');
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title || !amount || Number(amount) <= 0) {
      alert('Please fill out bill title and a valid amount.');
      return;
    }

    addBill({
      title,
      category,
      amount: Number(amount),
      dueDate,
      status: paidById ? 'paid' : 'pending',
      paidById: paidById || null,
      notes,
    });

    onClose();
  };

  const categories = [
    'Electricity',
    'Water',
    'Gas',
    'Internet',
    'Trash',
    'Rent',
    'Maintenance',
    'Streaming',
    'Other'
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111111]/60 backdrop-blur-sm">
      <div className="w-full max-w-md bg-surface-card border-[1.5px] border-ink-primary shadow-[6px_6px_0px_#111111] rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-hairline">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-orange-tint border border-signal-orange/30 text-signal-orange flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
            <h3 className="font-display text-[17px] font-bold text-ink-primary">
              Add Utility Bill
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-surface-muted transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-[12px] font-semibold text-ink-primary mb-1.5">
              Bill Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. PSPCL Electricity Bill"
              className="w-full text-[13px] px-3.5 py-2.5 rounded-lg border border-ink-primary bg-canvas-bg text-ink-primary placeholder:text-ink-secondary/60 focus:outline-none focus:ring-2 focus:ring-signal-orange"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-ink-primary mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-[13px] px-3 py-2.5 rounded-lg border border-ink-primary bg-canvas-bg text-ink-primary focus:outline-none focus:ring-2 focus:ring-signal-orange"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-ink-primary mb-1.5">
                Total Amount (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full font-mono text-[13px] font-bold px-3.5 py-2.5 rounded-lg border border-ink-primary bg-canvas-bg text-ink-primary focus:outline-none focus:ring-2 focus:ring-signal-orange"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-ink-primary mb-1.5">
                Due Date
              </label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full font-mono text-[12px] px-3 py-2.5 rounded-lg border border-ink-primary bg-canvas-bg text-ink-primary focus:outline-none focus:ring-2 focus:ring-signal-orange"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-ink-primary mb-1.5">
                Already Paid By?
              </label>
              <select
                value={paidById}
                onChange={(e) => setPaidById(e.target.value)}
                className="w-full text-[13px] px-3 py-2.5 rounded-lg border border-ink-primary bg-canvas-bg text-ink-primary focus:outline-none focus:ring-2 focus:ring-signal-orange"
              >
                <option value="">Unpaid (Pending)</option>
                {roommates.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-ink-primary mb-1.5">
              Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Meter reading or billing cycle notes..."
              className="w-full text-[13px] px-3.5 py-2 rounded-lg border border-ink-primary bg-canvas-bg text-ink-primary placeholder:text-ink-secondary/60 focus:outline-none focus:ring-2 focus:ring-signal-orange resize-none"
            />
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
              <Plus className="w-4 h-4" />
              Save Bill
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
