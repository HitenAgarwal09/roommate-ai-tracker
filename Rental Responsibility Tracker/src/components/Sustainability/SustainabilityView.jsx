import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ChefHat,
  Leaf,
  Droplets,
  Package,
  TrendingUp,
  Plus,
  X
} from 'lucide-react';
import { formatRelativeDays } from '../../utils/formatters';

export default function SustainabilityView() {
  const {
    pantryItems,
    currentUser,
    addPantryItem,
    consumePantryItem,
    ecoMetrics,
    showToast
  } = useApp();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState('');
  const [newItemExpiry, setNewItemExpiry] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  });

  const handleAddItem = (e) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    addPantryItem({
      name: newItemName.trim(),
      quantity: newItemQty || '1 pack',
      category: 'Produce',
      expiresOn: newItemExpiry,
      purchasedBy: currentUser.id,
      shared: true
    });
    setNewItemName('');
    setNewItemQty('');
    setIsAddOpen(false);
  };

  const getIcon = (idx) => {
    if (idx % 3 === 0) return <Leaf className="w-4 h-4 text-ink-primary" />;
    if (idx % 3 === 1) return <Droplets className="w-4 h-4 text-ink-primary" />;
    return <Package className="w-4 h-4 text-ink-primary" />;
  };

  const electricityUsed = ecoMetrics?.electricityKwh ?? 385;
  const electricityTarget = ecoMetrics?.electricityTarget ?? 320;
  const waterUsed = ecoMetrics?.waterLiters ?? 3800;
  const waterTarget = ecoMetrics?.waterTarget ?? 4200;
  const recyclingPct = ecoMetrics?.recyclingPercent ?? 74;

  return (
    <div className="space-y-6">
      {/* Top AI Zero-Waste Chef Banner */}
      <div className="swiss-card p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-secondary">
              SDG 12 • Zero-Waste Chef
            </span>
            <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded bg-surface-muted border border-border-hairline text-ink-primary">
              AI Recipe Match: 98%
            </span>
          </div>

          <h1 className="font-display text-[20px] sm:text-[22px] font-bold text-ink-primary">
            Cook Dhaba-Style Palak Paneer &amp; Rotis Tonight
          </h1>
          <p className="text-[13px] text-ink-secondary">
            Uses expiring <strong className="text-ink-primary">Fresh Palak &amp; Malai Paneer</strong> — Saves{' '}
            <strong className="font-mono text-ink-primary">~₹1,800/mo</strong>
          </p>
        </div>

        <button
          onClick={() =>
            showToast('Recipe pinned to flat kitchen chat — saves expiring pantry items tonight!', 'success')
          }
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-surface-card border-[1.5px] border-ink-primary shadow-[3px_3px_0px_#111111] hover:bg-signal-orange hover:text-white text-[13px] font-semibold text-ink-primary transition-colors self-start md:self-auto shrink-0"
        >
          <ChefHat className="w-4 h-4" />
          <span>Cook This Tonight</span>
        </button>
      </div>

      {/* Optional Add Pantry Item Inline Form */}
      {isAddOpen && (
        <form
          onSubmit={handleAddItem}
          className="swiss-card p-5 flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
        >
          <div className="flex-1">
            <label className="block font-mono text-[11px] font-bold uppercase text-ink-secondary mb-1">
              Item Name
            </label>
            <input
              type="text"
              required
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              placeholder="e.g. Fresh Palak Bundle"
              className="w-full px-3.5 py-2 rounded-lg border border-ink-primary bg-canvas-bg text-[13px]"
            />
          </div>
          <div className="sm:w-40">
            <label className="block font-mono text-[11px] font-bold uppercase text-ink-secondary mb-1">
              Quantity
            </label>
            <input
              type="text"
              value={newItemQty}
              onChange={(e) => setNewItemQty(e.target.value)}
              placeholder="250g"
              className="w-full px-3.5 py-2 rounded-lg border border-ink-primary bg-canvas-bg text-[13px]"
            />
          </div>
          <div className="sm:w-44">
            <label className="block font-mono text-[11px] font-bold uppercase text-ink-secondary mb-1">
              Expires On
            </label>
            <input
              type="date"
              value={newItemExpiry}
              onChange={(e) => setNewItemExpiry(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-ink-primary bg-canvas-bg font-mono text-[12px]"
            />
          </div>
          <div className="flex items-center gap-2">
            <button type="submit" className="swiss-btn-orange px-4 py-2 rounded-lg text-[13px] font-semibold">
              Add
            </button>
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              className="p-2 rounded-lg border border-border-hairline bg-canvas-bg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}

      {/* 2-Column Split Below */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Card: Shared Pantry Expiry Guard */}
        <div className="swiss-card p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3 pb-5 border-b border-border-hairline">
              <div>
                <div className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-secondary">
                  01 / Expiry Telemetry
                </div>
                <h2 className="font-display text-[20px] font-bold text-ink-primary mt-1">
                  Shared Pantry Expiry Guard
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold px-2.5 py-1 rounded bg-surface-muted text-ink-primary">
                  {pantryItems.length} Tracked
                </span>
                <button
                  onClick={() => setIsAddOpen((prev) => !prev)}
                  title="Add Pantry Item"
                  className="p-1.5 rounded-lg border border-border-hairline hover:border-ink-primary text-ink-primary"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="divide-y divide-border-hairline mt-2">
              {pantryItems.length === 0 ? (
                <div className="py-10 text-center text-[13px] text-ink-secondary">
                  All tracked items consumed — zero food waste!
                </div>
              ) : (
                pantryItems.map((item, idx) => (
                  <div
                    key={item.id}
                    className="py-4 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-canvas-bg border border-border-hairline flex items-center justify-center shrink-0">
                        {getIcon(idx)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-ink-primary truncate">
                          {item.name}
                        </p>
                        <p className="text-[12px] text-ink-secondary truncate">
                          {item.category} • {item.quantity}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-mono text-[11px] font-semibold px-2.5 py-1 rounded bg-orange-tint text-signal-orange">
                        {formatRelativeDays(item.expiresOn)}
                      </span>
                      <button
                        onClick={() => consumePantryItem(item.id)}
                        className="px-3 py-1.5 rounded-lg border border-border-hairline bg-canvas-bg hover:border-ink-primary text-[12px] font-semibold text-ink-primary transition-colors"
                      >
                        Consumed
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-border-hairline flex items-center justify-between text-[12px]">
            <span className="text-ink-secondary">Waste-prevention streak</span>
            <span className="font-mono font-bold text-ink-primary">14 DAYS • ₹0 LOST</span>
          </div>
        </div>

        {/* Right Card: Flat Resource Benchmarks — SDG 9 & 11 */}
        <div className="swiss-card p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3 pb-5 border-b border-border-hairline">
              <div>
                <div className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-secondary">
                  02 / Resource Audit
                </div>
                <h2 className="font-display text-[20px] font-bold text-ink-primary mt-1">
                  Flat Resource Benchmarks — SDG 9 &amp; 11
                </h2>
              </div>
              <TrendingUp className="w-4 h-4 text-signal-orange mt-1" />
            </div>

            <div className="space-y-6 mt-5">
              {/* Electricity */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[13px]">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-ink-primary">Electricity</span>
                    <span className="font-mono text-[11px] font-bold text-signal-orange">+17%</span>
                  </div>
                  <span className="font-mono font-bold text-ink-primary">
                    {electricityUsed} / {electricityTarget} kWh
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-muted overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, Math.round((electricityUsed / electricityTarget) * 85))}%` }}
                    className="h-full rounded-full bg-signal-orange"
                  />
                </div>
                <p className="text-[12px] text-ink-secondary">
                  AC peak-hour usage exceeded flat target by 65 kWh
                </p>
              </div>

              {/* Water Conservation */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[13px]">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-ink-primary">Water Conservation</span>
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-canvas-bg border border-border-hairline text-ink-secondary">
                      -8% under target
                    </span>
                  </div>
                  <span className="font-mono font-bold text-ink-primary">
                    {waterUsed.toLocaleString('en-IN')} / {waterTarget.toLocaleString('en-IN')} L
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-muted overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, Math.round((waterUsed / waterTarget) * 100))}%` }}
                    className="h-full rounded-full bg-ink-primary"
                  />
                </div>
                <p className="text-[12px] text-ink-secondary">
                  400 L saved vs. monthly municipal allocation
                </p>
              </div>

              {/* Recycling Diversion */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[13px]">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-ink-primary">Recycling Diversion</span>
                    <span className="font-mono text-[11px] font-semibold uppercase text-ink-secondary">
                      On Track
                    </span>
                  </div>
                  <span className="font-mono font-bold text-ink-primary">{recyclingPct}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-muted overflow-hidden">
                  <div
                    style={{ width: `${recyclingPct}%` }}
                    className="h-full rounded-full bg-ink-primary"
                  />
                </div>
                <p className="text-[12px] text-ink-secondary">
                  Dry waste &amp; compostables separated before pickup
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-5 border-t border-border-hairline flex items-center justify-between text-[12px]">
            <span className="text-ink-secondary">SDG 11 Eco Score</span>
            <span className="font-mono font-bold text-ink-primary">86 / 100 PTS</span>
          </div>
        </div>
      </div>
    </div>
  );
}
