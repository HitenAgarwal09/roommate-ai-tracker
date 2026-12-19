import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { X, PieChart, Plus, Check, Scale, Sliders, Edit3 } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import { computeWeightedSharesCents } from '../../utils/debtSimplifier';

export default function AddExpenseModal({ isOpen, onClose, initialExpense = null }) {
  const { authSession, roommates, currentUser, addExpense, editExpense } = useApp();
  const accountOwner = authSession?.user || currentUser;

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Groceries');
  const [amount, setAmount] = useState('');
  const [paidById, setPaidById] = useState(accountOwner.id);
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [splitRule, setSplitRule] = useState('equal'); // 'equal' | 'percentage' | 'custom'
  const [notes, setNotes] = useState('');
  const [selectedRoommateIds, setSelectedRoommateIds] = useState(() => roommates.map(r => r.id));
  const [customWeights, setCustomWeights] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    if (initialExpense) {
      setTitle(initialExpense.title || '');
      setCategory(initialExpense.category || 'Groceries');
      setAmount(String(initialExpense.amount || ''));
      setPaidById(initialExpense.paidById || accountOwner.id);
      setDate(initialExpense.date || new Date().toISOString().split('T')[0]);
      setSplitRule(initialExpense.splitRule || 'equal');
      setNotes(initialExpense.notes || '');
      setSelectedRoommateIds(
        initialExpense.splitWithIds && initialExpense.splitWithIds.length > 0
          ? initialExpense.splitWithIds
          : roommates.map(r => r.id)
      );
      setCustomWeights(
        initialExpense.customWeights ||
          Object.fromEntries(roommates.map(r => [r.id, r.rentSharePercent || 25]))
      );
    } else {
      setTitle('');
      setCategory('Groceries');
      setAmount('');
      setPaidById(accountOwner.id);
      setDate(new Date().toISOString().split('T')[0]);
      setSplitRule('equal');
      setNotes('');
      setSelectedRoommateIds(roommates.map(r => r.id));
      setCustomWeights(Object.fromEntries(roommates.map(r => [r.id, r.rentSharePercent || 25])));
    }
  }, [initialExpense, isOpen, accountOwner.id]);

  if (!isOpen) return null;

  const handleToggleRoommate = (id) => {
    if (selectedRoommateIds.includes(id)) {
      if (selectedRoommateIds.length === 1) {
        alert('An expense must be split with at least one roommate.');
        return;
      }
      setSelectedRoommateIds(selectedRoommateIds.filter(item => item !== id));
    } else {
      setSelectedRoommateIds([...selectedRoommateIds, id]);
    }
  };

  const handleSelectAll = () => {
    setSelectedRoommateIds(roommates.map(r => r.id));
  };

  const getActiveWeights = () => {
    const weights = {};
    if (splitRule === 'percentage') {
      roommates.forEach(r => {
        if (selectedRoommateIds.includes(r.id)) {
          weights[r.id] = Number(r.rentSharePercent) || 25;
        }
      });
    } else if (splitRule === 'custom') {
      roommates.forEach(r => {
        if (selectedRoommateIds.includes(r.id)) {
          weights[r.id] = Number(customWeights[r.id]) || 1;
        }
      });
    } else {
      selectedRoommateIds.forEach(id => {
        weights[id] = 1;
      });
    }
    return weights;
  };

  const amountCents = Math.round((Number(amount) || 0) * 100);
  const previewSharesCents = amountCents > 0
    ? computeWeightedSharesCents(amountCents, getActiveWeights())
    : {};

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title || !amount || Number(amount) <= 0) {
      alert('Please enter a valid expense title and amount.');
      return;
    }

    const activeWeights = splitRule === 'equal' ? null : getActiveWeights();
    const payload = {
      title,
      category,
      amount: Number(amount),
      paidById,
      date,
      splitRule,
      customWeights: activeWeights,
      notes,
      splitWithIds: selectedRoommateIds
    };

    if (initialExpense && initialExpense.id) {
      editExpense(initialExpense.id, payload);
    } else {
      addExpense(payload);
    }
    onClose();
  };

  const categories = ['Groceries', 'Household', 'Utilities', 'Furniture', 'Maintenance', 'Other'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111111]/60 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-surface-card border-[1.5px] border-ink-primary shadow-[6px_6px_0px_#111111] rounded-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-hairline shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-orange-tint border border-signal-orange/30 text-signal-orange flex items-center justify-center">
              {initialExpense ? <Edit3 className="w-4 h-4" /> : <PieChart className="w-4 h-4" />}
            </div>
            <h3 className="font-display text-[17px] font-bold text-ink-primary">
              {initialExpense ? 'Edit Shared Expense' : 'Log Shared Expense'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-surface-muted transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-[12px] font-semibold text-ink-primary mb-1.5">
              Expense Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Reliance Smart Ration, Blinkit Dairy"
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
                Amount (₹)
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
                Paid By
              </label>
              <div className="w-full text-[13px] font-semibold px-3.5 py-2.5 rounded-lg border border-ink-primary bg-surface-muted text-ink-primary flex items-center justify-between">
                <span className="truncate">
                  {initialExpense
                    ? roommates.find((r) => r.id === paidById)?.name || accountOwner.name
                    : accountOwner.name}
                </span>
                {!initialExpense && (
                  <span className="font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-orange-tint text-signal-orange shrink-0">
                    You
                  </span>
                )}
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-ink-primary mb-1.5">
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full font-mono text-[12px] px-3 py-2.5 rounded-lg border border-ink-primary bg-canvas-bg text-ink-primary focus:outline-none focus:ring-2 focus:ring-signal-orange"
              />
            </div>
          </div>

          {/* Split Rule Selector */}
          <div>
            <label className="block text-[12px] font-semibold text-ink-primary mb-1.5">
              Split Rule
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'equal', label: 'Equal Split', icon: Scale },
                { id: 'percentage', label: 'Room Weight %', icon: PieChart },
                { id: 'custom', label: 'Custom Weights', icon: Sliders }
              ].map((rule) => {
                const Icon = rule.icon;
                const active = splitRule === rule.id;
                return (
                  <button
                    key={rule.id}
                    type="button"
                    onClick={() => setSplitRule(rule.id)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-semibold border transition-colors ${
                      active
                        ? 'bg-ink-primary text-white border-ink-primary'
                        : 'bg-canvas-bg text-ink-secondary border-border-hairline hover:border-ink-primary hover:text-ink-primary'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{rule.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Roommates Involved + Exact Share Preview */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[12px] font-semibold text-ink-primary">
                Split Among ({selectedRoommateIds.length} roommates)
              </label>
              <button
                type="button"
                onClick={handleSelectAll}
                className="font-mono text-[11px] font-semibold text-signal-orange hover:underline"
              >
                Select All
              </button>
            </div>

            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {roommates.map((r) => {
                const isSelected = selectedRoommateIds.includes(r.id);
                const shareCents = previewSharesCents[r.id] || 0;
                return (
                  <div
                    key={r.id}
                    className={`flex items-center justify-between p-2 rounded-lg border transition-colors ${
                      isSelected
                        ? 'border-ink-primary bg-canvas-bg'
                        : 'border-border-hairline bg-surface-card opacity-60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleRoommate(r.id)}
                      className="flex items-center gap-2.5 text-left flex-1 min-w-0"
                    >
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-signal-orange border-ink-primary text-white'
                            : 'border-ink-secondary bg-surface-card'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3" />}
                      </span>
                      <span className="text-[12px] font-semibold text-ink-primary truncate">
                        {r.name}
                      </span>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      {splitRule === 'custom' && isSelected && (
                        <input
                          type="number"
                          min="1"
                          value={customWeights[r.id] ?? 1}
                          onChange={(e) =>
                            setCustomWeights(prev => ({ ...prev, [r.id]: Number(e.target.value) }))
                          }
                          className="w-14 px-2 py-1 rounded border border-ink-primary bg-surface-card font-mono text-[11px] text-right"
                        />
                      )}
                      {isSelected && amountCents > 0 && (
                        <span className="font-mono text-[12px] font-bold text-ink-primary">
                          {formatCurrency(shareCents / 100)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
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
              placeholder="Receipt details or split context..."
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
              {initialExpense ? 'Save Changes' : 'Save Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
