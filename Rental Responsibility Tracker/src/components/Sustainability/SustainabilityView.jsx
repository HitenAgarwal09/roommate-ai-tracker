import React, { useState, useEffect } from 'react';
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
    bills,
    chores,
    currentUser,
    addPantryItem,
    consumePantryItem,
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

  // 1. Dynamic Zero-Waste Meal Suggestion from live pantryItems (sorted by soonest expiry)
  const sortedPantry = [...pantryItems].sort((a, b) =>
    String(a.expiresOn || '9999-12-31').localeCompare(String(b.expiresOn || '9999-12-31'))
  );
  const expiringSoon = sortedPantry.slice(0, 2);
  const pantryNamesLower = sortedPantry.map((i) => i.name.toLowerCase()).join(' ');

  const suggestMealFromPantry = () => {
    if (sortedPantry.length === 0) {
      return {
        hasItems: false,
        matchPct: 0,
        title: 'No Pantry Items Tracked Yet',
        subtitle: 'Add shared groceries in Expiry Telemetry below to generate zero-waste meal ideas.'
      };
    }
    const itemLabels = expiringSoon.map((i) => i.name).join(' & ');
    if (pantryNamesLower.includes('palak') || pantryNamesLower.includes('paneer')) {
      return {
        hasItems: true,
        matchPct: 98,
        title: 'Cook Dhaba-Style Palak Paneer & Rotis Tonight',
        subtitle: `Prioritizes soon-to-expire ${itemLabels} from your flat pantry.`
      };
    }
    if (pantryNamesLower.includes('egg') || pantryNamesLower.includes('bread') || pantryNamesLower.includes('milk')) {
      return {
        hasItems: true,
        matchPct: 94,
        title: 'Quick Masala Omelette, Toast & Chai Tonight',
        subtitle: `Uses expiring ${itemLabels} before spoilage.`
      };
    }
    if (pantryNamesLower.includes('rice') || pantryNamesLower.includes('potato') || pantryNamesLower.includes('onion') || pantryNamesLower.includes('tomato')) {
      return {
        hasItems: true,
        matchPct: 92,
        title: 'One-Pot Masala Khichdi / Pulao & Raita Tonight',
        subtitle: `Uses expiring ${itemLabels} from your shared kitchen.`
      };
    }
    return {
      hasItems: true,
      matchPct: 90,
      title: `Zero-Waste Flat Stir-Fry with ${expiringSoon[0].name}`,
      subtitle: `Prioritizes soon-to-expire ${itemLabels} (${sortedPantry.length} pantry items tracked).`
    };
  };

  const mealSuggestion = suggestMealFromPantry();

  // Fetch live recipe from TheMealDB API based on soonest-expiring pantry items
  const [mealDbRecipe, setMealDbRecipe] = useState(null);
  const [mealDbLoading, setMealDbLoading] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  const pantryKey = sortedPantry.map((i) => `${i.id}:${i.name}:${i.expiresOn}`).join('|');

  useEffect(() => {
    if (sortedPantry.length === 0) {
      setMealDbRecipe(null);
      return;
    }

    let cancelled = false;
    const stopWords = new Set([
      'fresh', 'amul', 'mother', 'dairy', 'organic', 'pack', 'bundle', 'bottle',
      'box', 'bag', 'malai', 'brown', 'white', 'whole', 'raw', 'kg', 'gm', 'g',
      'ml', 'l', 'ltr', 'liter', 'pcs', 'piece', 'pieces', 'dozen'
    ]);
    const synonymMap = {
      palak: 'spinach',
      aloo: 'potato',
      potatoes: 'potato',
      tamatar: 'tomato',
      tomatoes: 'tomato',
      pyaz: 'onion',
      onions: 'onion',
      gobhi: 'cauliflower',
      paneer: 'cheese',
      chawal: 'rice',
      anda: 'egg',
      eggs: 'egg',
      murgh: 'chicken',
      dahi: 'yogurt',
      curd: 'yogurt'
    };

    const candidates = [];
    for (const item of sortedPantry.slice(0, 3)) {
      const words = item.name
        .toLowerCase()
        .replace(/[^a-z\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !stopWords.has(w));
      for (const w of words) {
        const mapped = synonymMap[w] || w;
        if (!candidates.includes(mapped)) candidates.push(mapped);
      }
    }

    const fetchFromMealDb = async () => {
      setMealDbLoading(true);
      try {
        let matchedMeal = null;
        let matchedIngredient = candidates[0] || '';

        for (const ing of candidates.slice(0, 4)) {
          const res = await fetch(
            `https://www.themealdb.com/api/json/v1/1/filter.php?i=${encodeURIComponent(ing)}`
          );
          if (!res.ok) continue;
          const data = await res.json();
          if (Array.isArray(data?.meals) && data.meals.length > 0) {
            matchedMeal = data.meals[0];
            matchedIngredient = ing;
            break;
          }
        }

        if (!matchedMeal && candidates[0]) {
          const res = await fetch(
            `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(candidates[0])}`
          );
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data?.meals) && data.meals.length > 0) {
              matchedMeal = data.meals[0];
              matchedIngredient = candidates[0];
            }
          }
        }

        if (!matchedMeal) {
          if (!cancelled) setMealDbRecipe(null);
          return;
        }

        let details = matchedMeal;
        if (!matchedMeal.strInstructions && matchedMeal.idMeal) {
          const detailRes = await fetch(
            `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${encodeURIComponent(matchedMeal.idMeal)}`
          );
          if (detailRes.ok) {
            const detailData = await detailRes.json();
            if (detailData?.meals?.[0]) details = detailData.meals[0];
          }
        }

        if (!cancelled) {
          setMealDbRecipe({
            id: details.idMeal,
            title: details.strMeal,
            thumb: details.strMealThumb,
            category: details.strCategory,
            area: details.strArea,
            instructions: details.strInstructions,
            matchedIngredient
          });
        }
      } catch {
        if (!cancelled) setMealDbRecipe(null);
      } finally {
        if (!cancelled) setMealDbLoading(false);
      }
    };

    fetchFromMealDb();
    return () => {
      cancelled = true;
    };
  }, [pantryKey]);

  // 2. Live Resource Benchmarks from household bills & chores (no static demo values)
  const electricitySpend = bills
    .filter((b) => b.category?.toLowerCase().includes('electric'))
    .reduce((sum, b) => sum + Number(b.amount || 0), 0);
  const electricityBudget = 3500;
  const electricityPctDiff = electricitySpend > 0
    ? Math.round(((electricitySpend - electricityBudget) / electricityBudget) * 100)
    : 0;

  const waterSpend = bills
    .filter((b) => b.category?.toLowerCase().includes('water'))
    .reduce((sum, b) => sum + Number(b.amount || 0), 0);
  const waterBudget = 1000;
  const waterPctDiff = waterSpend > 0
    ? Math.round(((waterSpend - waterBudget) / waterBudget) * 100)
    : 0;

  const totalChores = chores.length;
  const completedChores = chores.filter((c) => c.status === 'completed').length;
  const choreCompletionPct = totalChores > 0 ? Math.round((completedChores / totalChores) * 100) : 0;

  const ecoScore = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        50 +
          (choreCompletionPct * 0.3) +
          (electricitySpend > 0 && electricitySpend <= electricityBudget ? 10 : 0) +
          (waterSpend > 0 && waterSpend <= waterBudget ? 10 : 0)
      )
    )
  );

  return (
    <div className="space-y-6">
      {/* Top AI Zero-Waste Chef Banner */}
      <div className="swiss-card p-6 sm:p-7 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            {mealDbRecipe?.thumb && (
              <img
                src={mealDbRecipe.thumb}
                alt={mealDbRecipe.title}
                className="w-16 h-16 rounded-xl object-cover border border-ink-primary shrink-0 hidden sm:block"
              />
            )}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-secondary">
                  SDG 12 • Zero-Waste Chef
                </span>
                {mealDbLoading ? (
                  <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded bg-surface-muted border border-border-hairline text-ink-secondary">
                    Searching TheMealDB...
                  </span>
                ) : mealDbRecipe ? (
                  <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded bg-orange-tint border border-signal-orange/30 text-signal-orange">
                    TheMealDB Live • {mealDbRecipe.area || 'Global'} {mealDbRecipe.category || 'Recipe'}
                  </span>
                ) : (
                  mealSuggestion.hasItems && (
                    <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded bg-surface-muted border border-border-hairline text-ink-primary">
                      Pantry Match: {mealSuggestion.matchPct}%
                    </span>
                  )
                )}
              </div>

              <h1 className="font-display text-[20px] sm:text-[22px] font-bold text-ink-primary">
                {mealDbRecipe ? mealDbRecipe.title : mealSuggestion.title}
              </h1>
              <p className="text-[13px] text-ink-secondary">
                {mealDbRecipe
                  ? `Matched from your soonest-expiring pantry ingredient (${mealDbRecipe.matchedIngredient}) via TheMealDB API.`
                  : mealSuggestion.subtitle}
              </p>
            </div>
          </div>

          {mealSuggestion.hasItems ? (
            <div className="flex items-center gap-2.5 self-start md:self-auto shrink-0">
              {mealDbRecipe?.instructions && (
                <button
                  type="button"
                  onClick={() => setShowInstructions((prev) => !prev)}
                  className="px-4 py-2.5 rounded-xl border border-border-hairline bg-canvas-bg hover:border-ink-primary text-[13px] font-semibold text-ink-primary transition-colors"
                >
                  {showInstructions ? 'Hide Steps' : 'View Recipe'}
                </button>
              )}
              <button
                onClick={() =>
                  showToast(
                    `Pinned "${mealDbRecipe ? mealDbRecipe.title : mealSuggestion.title}" for tonight!`,
                    'success'
                  )
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-surface-card border-[1.5px] border-ink-primary shadow-[3px_3px_0px_#111111] hover:bg-signal-orange hover:text-white text-[13px] font-semibold text-ink-primary transition-colors"
              >
                <ChefHat className="w-4 h-4" />
                <span>Cook This Tonight</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsAddOpen(true)}
              className="swiss-btn-orange inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[13px] font-semibold self-start md:self-auto shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Pantry Item</span>
            </button>
          )}
        </div>

        {showInstructions && mealDbRecipe?.instructions && (
          <div className="pt-4 border-t border-border-hairline text-[13px] text-ink-secondary leading-relaxed whitespace-pre-line max-h-48 overflow-y-auto">
            {mealDbRecipe.instructions}
          </div>
        )}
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
            <span className="text-ink-secondary">Active pantry telemetry</span>
            <span className="font-mono font-bold text-ink-primary">
              {pantryItems.length} ITEMS TRACKED
            </span>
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
                    <span className="font-semibold text-ink-primary">Electricity Spend</span>
                    {electricitySpend > 0 && (
                      <span className={`font-mono text-[11px] font-bold ${electricityPctDiff > 0 ? 'text-signal-orange' : 'text-ink-secondary'}`}>
                        {electricityPctDiff >= 0 ? `+${electricityPctDiff}%` : `${electricityPctDiff}%`}
                      </span>
                    )}
                  </div>
                  <span className="font-mono font-bold text-ink-primary">
                    ₹{electricitySpend.toLocaleString('en-IN')} / ₹{electricityBudget.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-muted overflow-hidden">
                  <div
                    style={{ width: `${electricitySpend > 0 ? Math.min(100, Math.round((electricitySpend / electricityBudget) * 100)) : 0}%` }}
                    className={`h-full rounded-full ${electricitySpend > electricityBudget ? 'bg-signal-orange' : 'bg-ink-primary'}`}
                  />
                </div>
                <p className="text-[12px] text-ink-secondary">
                  {electricitySpend > 0
                    ? `Live total from your flat's Electricity bills vs. ₹${electricityBudget.toLocaleString('en-IN')} target`
                    : 'No Electricity bills logged for this flat yet'}
                </p>
              </div>

              {/* Water Conservation */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[13px]">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-ink-primary">Water &amp; RO Spend</span>
                    {waterSpend > 0 && (
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-canvas-bg border border-border-hairline text-ink-secondary">
                        {waterPctDiff >= 0 ? `+${waterPctDiff}%` : `${waterPctDiff}%`} vs target
                      </span>
                    )}
                  </div>
                  <span className="font-mono font-bold text-ink-primary">
                    ₹{waterSpend.toLocaleString('en-IN')} / ₹{waterBudget.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-muted overflow-hidden">
                  <div
                    style={{ width: `${waterSpend > 0 ? Math.min(100, Math.round((waterSpend / waterBudget) * 100)) : 0}%` }}
                    className="h-full rounded-full bg-ink-primary"
                  />
                </div>
                <p className="text-[12px] text-ink-secondary">
                  {waterSpend > 0
                    ? `Live total from your flat's Water bills`
                    : 'No Water bills logged for this flat yet'}
                </p>
              </div>

              {/* Chore & Eco Completion */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[13px]">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-ink-primary">Chore &amp; Waste Rota</span>
                    <span className="font-mono text-[11px] font-semibold uppercase text-ink-secondary">
                      {completedChores}/{totalChores} Done
                    </span>
                  </div>
                  <span className="font-mono font-bold text-ink-primary">{choreCompletionPct}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-muted overflow-hidden">
                  <div
                    style={{ width: `${choreCompletionPct}%` }}
                    className="h-full rounded-full bg-ink-primary"
                  />
                </div>
                <p className="text-[12px] text-ink-secondary">
                  Calculated from your flat&apos;s completed vs. pending chores
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-5 border-t border-border-hairline flex items-center justify-between text-[12px]">
            <span className="text-ink-secondary">SDG 11 Eco Score</span>
            <span className="font-mono font-bold text-ink-primary">{ecoScore} / 100 PTS</span>
          </div>
        </div>
      </div>
    </div>
  );
}
