import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { X, ArrowRightLeft } from 'lucide-react';

export default function SwapChoreModal({ isOpen, onClose, chore }) {
  const { roommates, swapChore } = useApp();
  const [targetRoommateId, setTargetRoommateId] = useState('');

  useEffect(() => {
    if (!isOpen || !chore) return;
    const other = roommates.find(r => r.id !== chore.assignedRoommateId);
    setTargetRoommateId(other ? other.id : '');
  }, [chore, isOpen]);

  if (!isOpen || !chore) return null;

  const currentAssignee = roommates.find(r => r.id === chore.assignedRoommateId);

  const handleSwap = (e) => {
    e.preventDefault();
    if (!targetRoommateId || targetRoommateId === chore.assignedRoommateId) {
      alert('Please select a different roommate to reassign this chore to.');
      return;
    }

    swapChore(chore.id, targetRoommateId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111111]/60 backdrop-blur-sm">
      <div className="w-full max-w-sm bg-surface-card border-[1.5px] border-ink-primary shadow-[6px_6px_0px_#111111] rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-border-hairline pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-orange-tint border border-signal-orange/30 text-signal-orange flex items-center justify-center">
              <ArrowRightLeft className="w-4 h-4" />
            </div>
            <h3 className="font-display text-[17px] font-bold text-ink-primary">
              Swap / Reassign Chore
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-surface-muted transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[13px] text-ink-secondary">
          Reassign <strong className="text-ink-primary">"{chore.title}"</strong> from {currentAssignee?.name} to:
        </p>

        <form onSubmit={handleSwap} className="space-y-4">
          <div className="space-y-2">
            {roommates.map((r) => {
              const isCurrent = r.id === chore.assignedRoommateId;
              const isSelected = r.id === targetRoommateId;

              return (
                <button
                  key={r.id}
                  type="button"
                  disabled={isCurrent}
                  onClick={() => setTargetRoommateId(r.id)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition-colors ${
                    isCurrent
                      ? 'opacity-40 cursor-not-allowed border-border-hairline bg-canvas-bg'
                      : isSelected
                      ? 'border-signal-orange bg-orange-tint text-ink-primary font-semibold'
                      : 'border-border-hairline bg-surface-card hover:border-ink-primary'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <img src={r.avatar} alt={r.name} className="w-7 h-7 rounded-full object-cover border border-ink-primary/20" />
                    <span className="text-[13px]">{r.name} {isCurrent && '(Current)'}</span>
                  </div>
                </button>
              );
            })}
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
              <ArrowRightLeft className="w-4 h-4" />
              Confirm Swap
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
