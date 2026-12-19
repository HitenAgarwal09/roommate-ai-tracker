import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Zap,
  AlertTriangle,
  Scan,
  ArrowRight,
  Info,
  Check,
  Copy
} from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

export default function AIInsightsView() {
  const {
    authSession,
    roommates,
    household,
    bills,
    expenses,
    simplifiedDebts,
    updateFairRentShares,
    addExpense,
    setActiveTab,
    showToast
  } = useApp();

  const [activeAITab, setActiveAITab] = useState('forecast'); // 'forecast' | 'scanner' | 'fair-rent' | 'mediator'
  const [winterColdSnap, setWinterColdSnap] = useState(true);
  const [acUsageLevel] = useState('Moderate');
  const [backendAI, setBackendAI] = useState(null);

  useEffect(() => {
    const headers =
      authSession?.token && !authSession.token.startsWith('local-')
        ? { Authorization: `Bearer ${authSession.token}` }
        : {};
    const houseId = household?.id || 'house-101';
    fetch(
      `/api/ai/insights?winterColdSnap=${winterColdSnap}&acUsageLevel=${encodeURIComponent(acUsageLevel)}&householdId=${encodeURIComponent(houseId)}`,
      { headers }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setBackendAI(data);
      })
      .catch(() => {});
  }, [winterColdSnap, acUsageLevel, household?.id, bills.length, expenses.length, authSession?.token]);

  const utilForecast = backendAI?.forecasts?.utilities;
  const baselineLastMonth = utilForecast?.baselines?.lastMonth ?? 0;
  const baselineMovingAvg3M = utilForecast?.baselines?.movingAverage3Month ?? 0;
  const projectedUtilityNextMonth = utilForecast?.predictedNextMonth ?? 0;
  const statedRangeLower = utilForecast?.statedRange?.lower ?? 0;
  const statedRangeUpper = utilForecast?.statedRange?.upper ?? 0;
  const barMax = Math.max(baselineLastMonth, baselineMovingAvg3M, projectedUtilityNextMonth, 1);
  const plainForecastReason =
    utilForecast?.plainLanguageExplanation ??
    'Loading your flat’s live utility forecast...';

  const topAnomaly = backendAI?.anomalies?.[0] ?? null;

  // Receipt OCR state
  const fileInputRef = useRef(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scannedResult, setScannedResult] = useState(null);

  const handleUploadReceipt = async (file) => {
    if (!file) return;
    setIsScanning(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const houseId = household?.id || 'house-101';
      const headers =
        authSession?.token && !authSession.token.startsWith('local-')
          ? { Authorization: `Bearer ${authSession.token}` }
          : {};
      const res = await fetch(`/api/ai/receipt-ocr?householdId=${encodeURIComponent(houseId)}`, {
        method: 'POST',
        headers,
        body: formData
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Receipt OCR upload failed.');
      }
      const parsed = await res.json();
      setScannedResult(parsed);
      showToast(
        `Parsed ${parsed.merchant} (${formatCurrency(parsed.total)}) at ${parsed.confidence}% confidence!`,
        'success'
      );
    } catch (err) {
      showToast(err.message || 'Could not parse receipt file.', 'error');
    } finally {
      setIsScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const triggerFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleDropReceipt = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) handleUploadReceipt(droppedFile);
  };

  const handleImportScannedExpense = () => {
    if (!scannedResult) return;
    addExpense({
      title: `${scannedResult.merchant} (${scannedResult.category})`,
      category: scannedResult.category,
      amount: scannedResult.total,
      paidById: authSession?.user?.id || roommates[0]?.id,
      date: scannedResult.date,
      notes: `Scanned with AI Receipt OCR (${scannedResult.itemsCount} items).`,
      splitWithIds: roommates.map((r) => r.id)
    });
  };

  // Fair-Rent state (synced with live household roommates)
  const [roomSpecs, setRoomSpecs] = useState(() =>
    roommates.map((rm) => ({
      id: rm.id,
      name: rm.name,
      sqft: rm.roomSqFt || 180,
      privateBath: rm.room?.toLowerCase().includes('master') || false,
      balcony: rm.room?.toLowerCase().includes('balcony') || false
    }))
  );

  useEffect(() => {
    setRoomSpecs(
      roommates.map((rm) => ({
        id: rm.id,
        name: rm.name,
        sqft: rm.roomSqFt || 180,
        privateBath: rm.room?.toLowerCase().includes('master') || false,
        balcony: rm.room?.toLowerCase().includes('balcony') || false
      }))
    );
  }, [roommates, household?.id]);

  const computeFairSplit = () => {
    const totalRent = Number(household?.monthlyRent || 0);
    const scores = roomSpecs.map((r) => r.sqft + (r.privateBath ? 60 : 0) + (r.balcony ? 35 : 0));
    const totalScore = Math.max(scores.reduce((a, b) => a + b, 0), 1);
    const rawPercents = scores.map((s) => Math.round((s / totalScore) * 100));
    const diff = 100 - rawPercents.reduce((a, b) => a + b, 0);
    if (rawPercents.length > 0 && diff !== 0) {
      rawPercents[0] += diff;
    }
    return roomSpecs.map((r, idx) => {
      const percent = rawPercents[idx];
      return {
        ...r,
        percent,
        share: Math.round((totalRent * percent) / 100)
      };
    });
  };
  const calculatedShares = computeFairSplit();

  const handleApplyFairRent = () => {
    updateFairRentShares(
      calculatedShares.map((s) => ({
        memberId: s.id,
        rentSharePercent: s.percent,
        roomSqFt: s.sqft
      }))
    );
  };

  // Mediator state (uses live simplifiedDebts & pending bills)
  const defaultPeer =
    roommates.find((r) => r.id !== authSession?.user?.id)?.name || roommates[0]?.name || 'Roommate';
  const [conflictTone, setConflictTone] = useState('friendly');
  const [targetRoommate, setTargetRoommate] = useState(defaultPeer);
  const [copiedDraft, setCopiedDraft] = useState(false);

  useEffect(() => {
    if (roommates.length > 0 && !roommates.some((r) => r.name === targetRoommate)) {
      setTargetRoommate(defaultPeer);
    }
  }, [roommates, defaultPeer, targetRoommate]);

  const selectedPeerObj = roommates.find((r) => r.name === targetRoommate);
  const peerDebt = selectedPeerObj
    ? (simplifiedDebts || []).find((d) => d.from?.id === selectedPeerObj.id || d.fromId === selectedPeerObj.id)
    : null;
  const pendingBill = bills.find((b) => b.status !== 'paid');
  const refTitle = pendingBill?.title || topAnomaly?.billTitle || 'shared utility bill';
  const refTotal = Number(pendingBill?.amount || topAnomaly?.latestAmount || 0);
  const refShare = peerDebt
    ? Number(peerDebt.amount || 0)
    : Math.round(refTotal / Math.max(roommates.length, 1));
  const oweToName = peerDebt?.to?.name?.split(' ')[0] || 'the flat';

  const mediatorDraft =
    conflictTone === 'urgent'
      ? peerDebt
        ? `Hey ${targetRoommate.split(' ')[0]}, quick reminder that you owe ${oweToName} ${formatCurrency(refShare)} for shared flat expenses. Please settle via UPI today so we keep our ledger balanced.`
        : refTotal > 0
        ? `Hey ${targetRoommate.split(' ')[0]}, quick reminder that ${refTitle} (${formatCurrency(refTotal)}) is due soon. Please settle your ${formatCurrency(refShare)} UPI share today so we avoid late fees.`
        : `Hey ${targetRoommate.split(' ')[0]}, quick reminder to settle your pending shared flat balance via UPI today.`
      : peerDebt
      ? `Hey ${targetRoommate.split(' ')[0]}! Hope your day is going well. Just a gentle ping about the ${formatCurrency(refShare)} balance owed to ${oweToName}. Feel free to UPI whenever convenient!`
      : refTotal > 0
      ? `Hey ${targetRoommate.split(' ')[0]}! Hope your day is going well. Just a gentle ping about ${refTitle} (${formatCurrency(refShare)} per person). Feel free to UPI whenever convenient!`
      : `Hey ${targetRoommate.split(' ')[0]}! Hope your day is going well. Just a gentle ping about settling our shared expenses whenever convenient!`;

  const handleCopyDraft = () => {
    navigator.clipboard?.writeText(mediatorDraft).catch(() => {});
    setCopiedDraft(true);
    showToast('Mediator message copied to clipboard.', 'success');
    setTimeout(() => setCopiedDraft(false), 1800);
  };

  const subTabs = [
    { id: 'forecast', label: 'Forecaster & Anomalies' },
    { id: 'scanner', label: 'Receipt OCR' },
    { id: 'fair-rent', label: 'Fair-Rent' },
    { id: 'mediator', label: 'Mediator' }
  ];

  const perPersonOCR = scannedResult
    ? scannedResult.total / Math.max(roommates.length, 1)
    : 0;

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,.pdf,.txt,.csv"
        className="hidden"
        onChange={(e) => handleUploadReceipt(e.target.files?.[0])}
      />
      {/* Sub-navigation & Model Tag */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {subTabs.map((tab) => {
            const active = activeAITab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveAITab(tab.id)}
                className={`px-4 py-1.5 rounded-full text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-ink-primary text-white font-semibold'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <span className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-secondary">
          Model: IsolationForest + Prophet v2.4
        </span>
      </div>

      {/* TAB 1: FORECASTER & ANOMALIES (Default — Matches Screen 7) */}
      {activeAITab === 'forecast' && (
        <div className="space-y-6">
          {/* Top Featured Card: Next Month Utility Forecast */}
          <div className="swiss-card p-7 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-6 space-y-3">
                <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-secondary">
                  <Zap className="w-3.5 h-3.5 text-ink-primary" />
                  <span>Next Month Utility Forecast</span>
                </div>

                <div className="font-mono text-[32px] font-bold tracking-[-0.03em] text-ink-primary">
                  {formatCurrency(projectedUtilityNextMonth)}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-block px-3 py-1 rounded-md bg-orange-tint text-signal-orange font-mono text-[12px] font-semibold">
                    Stated Range: {formatCurrency(statedRangeLower)} – {formatCurrency(statedRangeUpper)}
                  </span>

                  <button
                    type="button"
                    onClick={() => setWinterColdSnap((prev) => !prev)}
                    className="font-mono text-[11px] px-2.5 py-1 rounded border border-border-hairline text-ink-secondary hover:border-ink-primary"
                  >
                    Winter Geyser: {winterColdSnap ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>

              {/* Right: Clean 3-Row Baseline Comparison */}
              <div className="lg:col-span-6 space-y-4">
                {[
                  { label: 'Last Month', value: baselineLastMonth, highlight: false },
                  { label: '3-Mo Average', value: baselineMovingAvg3M, highlight: false },
                  { label: 'AI Forecast', value: projectedUtilityNextMonth, highlight: true }
                ].map((row) => {
                  const widthPct = row.value > 0 ? Math.min(100, Math.round((row.value / barMax) * 100)) : 0;
                  return (
                    <div key={row.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className={row.highlight ? 'font-bold text-ink-primary' : 'text-ink-secondary'}>
                          {row.label}
                        </span>
                        <span className="font-mono font-bold text-ink-primary">
                          {formatCurrency(row.value)}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-surface-muted overflow-hidden">
                        <div
                          style={{ width: `${widthPct}%` }}
                          className={`h-full rounded-full ${
                            row.highlight ? 'bg-signal-orange' : 'bg-ink-primary'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-border-hairline flex items-center gap-2.5 text-[13px] text-ink-secondary">
              <Info className="w-4 h-4 text-ink-primary shrink-0" />
              <span>{plainForecastReason}</span>
            </div>
          </div>

          {/* Bottom 2-Column Split */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Card: Isolation Forest Anomaly Alert */}
            {topAnomaly ? (
              <div className="rounded-2xl bg-orange-tint/45 border-[1.5px] border-signal-orange p-7 flex flex-col justify-between min-h-[260px]">
                <div className="space-y-5">
                  <div className="flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-[0.06em]">
                    <span className="inline-flex items-center gap-1.5 text-signal-orange">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {topAnomaly.isAnomaly ? 'Anomaly Detected' : 'Latest Utility Check'}
                    </span>
                    <span className="text-ink-secondary">
                      SCORE: {topAnomaly.isolationScore ?? 0}
                    </span>
                  </div>

                  <div>
                    <div className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-secondary">
                      Isolation Forest • {topAnomaly.category}
                    </div>
                    <h3 className="font-display text-[20px] font-bold text-ink-primary mt-1">
                      {topAnomaly.billTitle} ({topAnomaly.percentDiff >= 0 ? `+${topAnomaly.percentDiff}` : topAnomaly.percentDiff}%)
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 gap-6 pt-1">
                    <div>
                      <div className="text-[12px] text-ink-secondary">Latest</div>
                      <div className="font-mono text-[20px] font-bold text-ink-primary mt-0.5">
                        {formatCurrency(topAnomaly.latestAmount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[12px] text-ink-secondary">Usual Avg</div>
                      <div className="font-mono text-[20px] font-bold text-ink-secondary mt-0.5">
                        {formatCurrency(topAnomaly.usualAverage)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-5">
                  <button
                    onClick={() => setActiveTab('bills')}
                    className="inline-flex items-center gap-1.5 text-[13px] font-bold text-ink-primary hover:text-signal-orange transition-colors"
                  >
                    <span>Review Bill</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="swiss-card p-7 flex flex-col justify-between min-h-[260px]">
                <div className="space-y-3">
                  <div className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-secondary">
                    Isolation Forest Anomaly Alert
                  </div>
                  <h3 className="font-display text-[18px] font-bold text-ink-primary">
                    No utility bills logged yet
                  </h3>
                  <p className="text-[13px] text-ink-secondary leading-relaxed">
                    Add Electricity, Water, Gas, or Internet bills on the Bills tab so Isolation Forest can track spikes and compare against your flat&apos;s usual average.
                  </p>
                </div>
                <div className="pt-5">
                  <button
                    onClick={() => setActiveTab('bills')}
                    className="inline-flex items-center gap-1.5 text-[13px] font-bold text-ink-primary hover:text-signal-orange transition-colors"
                  >
                    <span>Go to Bills</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Right Card: AI Receipt OCR Scanner */}
            <div className="swiss-card p-7 flex flex-col justify-between min-h-[260px]">
              <div className="space-y-4">
                <div className="flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-secondary">
                  <span>AI Receipt OCR Scanner</span>
                  <span className="text-ink-primary">{scannedResult?.confidence || 99.2}% Confidence</span>
                </div>

                <button
                  type="button"
                  onClick={triggerFilePicker}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDropReceipt}
                  className="w-full py-7 px-4 rounded-xl border border-dashed border-ink-primary/40 bg-canvas-bg hover:border-signal-orange hover:bg-orange-tint/30 transition-colors flex flex-col items-center justify-center text-center cursor-pointer"
                >
                  <Scan className="w-6 h-6 text-ink-primary mb-2" />
                  <span className="text-[14px] font-semibold text-ink-primary">
                    {isScanning ? 'Uploading & parsing receipt...' : 'Click or drop Reliance Smart / DMart receipt here'}
                  </span>
                  <span className="text-[12px] text-ink-secondary mt-1">
                    Supports JPG, PNG, PDF, TXT • Auto-splits among {roommates.length} flatmates
                  </span>
                </button>
              </div>

              {scannedResult && (
                <div className="pt-4 mt-4 border-t border-border-hairline flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[14px] font-bold text-ink-primary">
                      {scannedResult.merchant}
                    </div>
                    <div className="font-mono text-[12px] text-ink-secondary">
                      {formatCurrency(scannedResult.total)} ({formatCurrency(perPersonOCR)} / person)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleImportScannedExpense}
                    className="px-3.5 py-2 rounded-lg bg-ink-primary hover:bg-signal-orange text-white text-[12px] font-semibold transition-colors"
                  >
                    + Add Expense
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: RECEIPT OCR */}
      {activeAITab === 'scanner' && (
        <div className="swiss-card p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-[22px] font-bold text-ink-primary">
                AI Receipt OCR &amp; Itemized Split
              </h2>
              <p className="text-[13px] text-ink-secondary mt-1">
                Simulate parsing an Indian grocery or appliance bill into shared expenses.
              </p>
            </div>
            <button
              onClick={triggerFilePicker}
              className="swiss-btn-orange px-4 py-2 rounded-xl text-[13px] font-semibold"
            >
              {isScanning ? 'Scanning...' : 'Upload Receipt File'}
            </button>
          </div>

          <button
            type="button"
            onClick={triggerFilePicker}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDropReceipt}
            className="w-full py-8 px-4 rounded-xl border border-dashed border-ink-primary/40 bg-canvas-bg hover:border-signal-orange hover:bg-orange-tint/30 transition-colors flex flex-col items-center justify-center text-center cursor-pointer"
          >
            <Scan className="w-6 h-6 text-ink-primary mb-2" />
            <span className="text-[14px] font-semibold text-ink-primary">
              {isScanning ? 'Uploading & parsing receipt...' : 'Click or drop a receipt (.jpg, .png, .pdf, .txt)'}
            </span>
          </button>

          {scannedResult && (
            <div className="p-5 rounded-xl bg-canvas-bg border border-border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="font-display text-[16px] font-bold text-ink-primary">
                  {scannedResult.merchant} • {scannedResult.category}
                </div>
                <div className="font-mono text-[13px] text-ink-secondary mt-1">
                  Total: {formatCurrency(scannedResult.total)} ({formatCurrency(perPersonOCR)} per roommate)
                </div>
              </div>
              <button
                onClick={handleImportScannedExpense}
                className="px-4 py-2 rounded-lg bg-ink-primary text-white text-[13px] font-semibold hover:bg-signal-orange transition-colors"
              >
                Import to Shared Expenses
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: FAIR-RENT CALCULATOR */}
      {activeAITab === 'fair-rent' && (
        <div className="swiss-card p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-[22px] font-bold text-ink-primary">
                Weighted Fair-Rent Calculator
              </h2>
              <p className="text-[13px] text-ink-secondary mt-1">
                Adjust room sq.ft. and amenities to compute an objective split of {formatCurrency(household?.monthlyRent || 0)}.
              </p>
            </div>
            <button
              onClick={handleApplyFairRent}
              className="swiss-btn-orange px-4 py-2 rounded-xl text-[13px] font-semibold"
            >
              Apply Fair-Rent Split
            </button>
          </div>

          <div className="divide-y divide-border-hairline">
            {calculatedShares.map((rm) => (
              <div key={rm.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-[14px] font-semibold text-ink-primary">{rm.name}</div>
                  <div className="font-mono text-[12px] text-ink-secondary">
                    {rm.sqft} sq.ft • {rm.privateBath ? 'Attached Bath' : 'Shared Bath'}
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="120"
                    max="280"
                    value={rm.sqft}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setRoomSpecs((prev) =>
                        prev.map((item) => (item.id === rm.id ? { ...item, sqft: val } : item))
                      );
                    }}
                    className="accent-signal-orange"
                  />
                  <span className="font-mono text-[13px] font-bold text-ink-primary w-28 text-right">
                    {rm.percent}% • {formatCurrency(rm.share)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: AI MEDIATOR */}
      {activeAITab === 'mediator' && (
        <div className="swiss-card p-8 space-y-5">
          <div>
            <h2 className="font-display text-[22px] font-bold text-ink-primary">
              AI Flatmate Mediator
            </h2>
            <p className="text-[13px] text-ink-secondary mt-1">
              Draft neutral, non-confrontational WhatsApp / UPI reminders.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <select
              value={targetRoommate}
              onChange={(e) => setTargetRoommate(e.target.value)}
              className="px-3.5 py-2 rounded-lg border border-ink-primary bg-canvas-bg text-[13px] font-medium"
            >
              {roommates.map((rm) => (
                <option key={rm.id} value={rm.name}>
                  {rm.name}
                </option>
              ))}
            </select>

            {['friendly', 'urgent'].map((tone) => (
              <button
                key={tone}
                onClick={() => setConflictTone(tone)}
                className={`px-3.5 py-2 rounded-lg text-[13px] font-semibold capitalize border ${
                  conflictTone === tone
                    ? 'bg-ink-primary text-white border-ink-primary'
                    : 'bg-canvas-bg text-ink-primary border-border-hairline'
                }`}
              >
                {tone} Tone
              </button>
            ))}
          </div>

          <div className="p-5 rounded-xl bg-canvas-bg border border-border-hairline font-sans text-[14px] text-ink-primary leading-relaxed">
            {mediatorDraft}
          </div>

          <button
            onClick={handleCopyDraft}
            className="swiss-btn-orange inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-semibold"
          >
            {copiedDraft ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copiedDraft ? 'Copied!' : 'Copy Message'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
