import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import confetti from 'canvas-confetti';
import {
  INITIAL_HOUSEHOLD,
  INITIAL_ROOMMATES,
  INITIAL_BILLS,
  INITIAL_EXPENSES,
  INITIAL_CHORES,
  INITIAL_PANTRY_ITEMS,
  INITIAL_ECO_METRICS,
  INITIAL_AUDIT_LOGS
} from '../data/mockData';
import { calculateBalances, simplifyDebts } from '../utils/debtSimplifier';

const AppContext = createContext(null);

const STORAGE_KEYS = {
  HOUSEHOLD: 'rr_tracker_household_inr_v3',
  ROOMMATES: 'rr_tracker_roommates_inr_v3',
  BILLS: 'rr_tracker_bills_inr_v3',
  EXPENSES: 'rr_tracker_expenses_inr_v3',
  CHORES: 'rr_tracker_chores_inr_v3',
  PANTRY: 'rr_tracker_pantry_inr_v3',
  AUDIT_LOGS: 'rr_tracker_audit_logs_inr_v3',
  CURRENT_USER: 'rr_tracker_current_user_inr_v3',
  DARK_MODE: 'rr_tracker_dark_mode_offwhite_v4',
  AUTH_SESSION: 'rr_tracker_auth_session_v4'
};

function loadStored(key, fallback) {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch (e) {
    console.warn(`Error reading localStorage for ${key}`, e);
    return fallback;
  }
}

/**
 * Generates behaviour-aware reminders (Section 7 Gap Analysis & Requirement R6)
 * tailored to each roommate's historical payment timing (`avgPaymentDelayDays`).
 */
export function buildBehaviourAwareReminders(bills, roommates) {
  const reminders = [];
  const unpaidBills = bills.filter(b => b.status !== 'paid');

  unpaidBills.forEach(bill => {
    const amount = Number(bill.amount) || 0;
    const perPerson = amount / Math.max(roommates.length, 1);
    const isOverdue = bill.status === 'overdue';

    roommates.forEach(m => {
      const delayDays = Number(m.avgPaymentDelayDays || 0);
      const leadDays = 2 + Math.max(0, delayDays);

      let behaviourPattern = 'On-time payer';
      let plainLanguageReason = `Standard reminder scheduled ${leadDays} days before due date.`;

      if (delayDays > 1) {
        behaviourPattern = `Usually pays ~${delayDays}d after first alert`;
        plainLanguageReason = `Adaptive early reminder scheduled ${leadDays} days before due date (+${delayDays}d buffer based on ${m.name}'s past payment pattern).`;
      } else if (delayDays < 0) {
        behaviourPattern = `Consistent early payer (${Math.abs(delayDays)}d ahead)`;
        plainLanguageReason = `Gentle confirmation 2 days before due date (${m.name} historically settles early).`;
      }

      reminders.push({
        id: `rem-${bill.id}-${m.id}`,
        billId: bill.id,
        billTitle: bill.title,
        billCategory: bill.category,
        dueDate: bill.dueDate,
        billStatus: bill.status,
        memberId: m.id,
        memberName: m.name,
        memberAvatar: m.avatar,
        memberEmail: m.email,
        shareAmount: perPerson,
        avgPaymentDelayDays: delayDays,
        recommendedLeadDays: leadDays,
        behaviourPattern,
        plainLanguageReason,
        urgency: isOverdue ? 'High (Overdue)' : delayDays > 1 ? 'Adaptive Early Alert' : 'Standard'
      });
    });
  });

  return reminders;
}

export function AppProvider({ children }) {
  // Core persistent state
  const [household, setHousehold] = useState(() => loadStored(STORAGE_KEYS.HOUSEHOLD, INITIAL_HOUSEHOLD));
  const [roommates, setRoommates] = useState(() => loadStored(STORAGE_KEYS.ROOMMATES, INITIAL_ROOMMATES));
  const [bills, setBills] = useState(() => loadStored(STORAGE_KEYS.BILLS, INITIAL_BILLS));
  const [expenses, setExpenses] = useState(() => loadStored(STORAGE_KEYS.EXPENSES, INITIAL_EXPENSES));
  const [chores, setChores] = useState(() => loadStored(STORAGE_KEYS.CHORES, INITIAL_CHORES));
  const [pantryItems, setPantryItems] = useState(() => loadStored(STORAGE_KEYS.PANTRY, INITIAL_PANTRY_ITEMS));
  const [auditLogs, setAuditLogs] = useState(() => loadStored(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS));
  const [currentUserId, setCurrentUserId] = useState(() => loadStored(STORAGE_KEYS.CURRENT_USER, INITIAL_ROOMMATES[0].id));
  const [darkMode, setDarkMode] = useState(() => loadStored(STORAGE_KEYS.DARK_MODE, false));
  const [authSession, setAuthSession] = useState(() => loadStored(STORAGE_KEYS.AUTH_SESSION, null));
  const [backendConnected, setBackendConnected] = useState(false);

  // UI state
  const [activeTab, setActiveTab] = useState('dashboard');
  const [notificationToast, setNotificationToast] = useState(null);

  const applyServerState = (data) => {
    if (!data) return;
    if (data.household) setHousehold(data.household);
    if (Array.isArray(data.roommates) && data.roommates.length > 0) setRoommates(data.roommates);
    if (Array.isArray(data.bills)) setBills(data.bills);
    if (Array.isArray(data.expenses)) setExpenses(data.expenses);
    if (Array.isArray(data.chores)) setChores(data.chores);
    if (Array.isArray(data.pantryItems)) setPantryItems(data.pantryItems);
    if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
  };

  // Helper that attaches signed JWT Bearer token to protected FastAPI calls
  const authFetch = (url, options = {}, tokenOverride = null) => {
    const token = tokenOverride || authSession?.token;
    const headers = new Headers(options.headers || {});
    if (token && !token.startsWith('local-')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return fetch(url, { ...options, headers });
  };

  // Check backend availability via /api/health (with retries for Render cold starts) and hydrate /api/state when authenticated
  useEffect(() => {
    let mounted = true;
    let retryTimer = null;

    const checkHealthAndHydrate = (attempt = 0) => {
      fetch('/api/health')
        .then(res => {
          if (!res.ok) throw new Error('Backend offline');
          if (mounted) setBackendConnected(true);
          if (authSession?.token && !authSession.token.startsWith('local-') && authSession?.hasHousehold) {
            const activeHouseId = authSession?.householdId || household?.id || 'house-101';
            return authFetch(`/api/state?householdId=${encodeURIComponent(activeHouseId)}`);
          }
          return null;
        })
        .then(res => {
          if (!res) return null;
          if (res.status === 401) {
            if (mounted) setAuthSession(null);
            return null;
          }
          return res.ok ? res.json() : null;
        })
        .then(data => {
          if (mounted && data) applyServerState(data);
        })
        .catch(() => {
          if (!mounted) return;
          setBackendConnected(false);
          if (attempt < 5) {
            retryTimer = setTimeout(() => checkHealthAndHydrate(attempt + 1), 4000);
          }
        });
    };

    checkHealthAndHydrate(0);
    return () => {
      mounted = false;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [authSession?.householdId, authSession?.token]);

  const refreshState = () => {
    if (!backendConnected || !authSession?.token || authSession.token.startsWith('local-') || !authSession?.hasHousehold) {
      return;
    }
    const activeHouseId = authSession?.householdId || household?.id || 'house-101';
    authFetch(`/api/state?householdId=${encodeURIComponent(activeHouseId)}`)
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data) applyServerState(data);
      })
      .catch(() => {});
  };

  // Refresh immediately when switching tabs (Dashboard <-> Bills <-> Expenses <-> Chores <-> Eco Hub)
  useEffect(() => {
    refreshState();
  }, [activeTab]);

  // Real-time SSE stream + focus/visibility/backup polling so updates appear with zero reload
  useEffect(() => {
    if (!backendConnected || !authSession?.token || authSession.token.startsWith('local-') || !authSession?.hasHousehold) {
      return undefined;
    }
    const activeHouseId = authSession?.householdId || household?.id || 'house-101';
    let eventSource = null;

    try {
      const sseUrl = `/api/events?householdId=${encodeURIComponent(activeHouseId)}&token=${encodeURIComponent(authSession.token)}`;
      eventSource = new EventSource(sseUrl);
      eventSource.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload?.type === 'state_updated') {
            refreshState();
          }
        } catch {
          // Ignore keepalive or malformed frames
        }
      };
    } catch {
      // Fallback to focus + interval polling
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') refreshState();
    };
    const timer = setInterval(refreshState, 15000);
    window.addEventListener('focus', refreshState);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (eventSource) eventSource.close();
      clearInterval(timer);
      window.removeEventListener('focus', refreshState);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [backendConnected, authSession?.householdId, authSession?.token, authSession?.hasHousehold]);

  useEffect(() => {
    if (authSession) {
      localStorage.setItem(STORAGE_KEYS.AUTH_SESSION, JSON.stringify(authSession));
    } else {
      localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
    }
  }, [authSession]);

  // Sync to LocalStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.HOUSEHOLD, JSON.stringify(household));
  }, [household]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ROOMMATES, JSON.stringify(roommates));
  }, [roommates]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BILLS, JSON.stringify(bills));
  }, [bills]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CHORES, JSON.stringify(chores));
  }, [chores]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PANTRY, JSON.stringify(pantryItems));
  }, [pantryItems]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(currentUserId));
  }, [currentUserId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DARK_MODE, JSON.stringify(darkMode));
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Active current user object (locked to the signed-in account)
  const currentUser = useMemo(() => {
    const lockedId = authSession?.user?.id || currentUserId;
    return roommates.find(r => r.id === lockedId) || authSession?.user || roommates[0];
  }, [roommates, currentUserId, authSession?.user]);

  // Derived financial balances (exact integer-cent arithmetic)
  const balances = useMemo(() => {
    return calculateBalances(roommates, expenses, bills);
  }, [roommates, expenses, bills]);

  // Derived simplified debt transfers (Verhoeff greedy heuristic)
  const simplifiedDebts = useMemo(() => {
    return simplifyDebts(balances, roommates);
  }, [balances, roommates]);

  // Derived behaviour-aware reminders (Requirement R6)
  const reminders = useMemo(() => {
    return buildBehaviourAwareReminders(bills, roommates);
  }, [bills, roommates]);

  // Flash toast notification helper
  const showToast = (message, type = 'info') => {
    setNotificationToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setNotificationToast(null);
    }, 4000);
  };

  // Audit Log helper (Requirement R11 & NR6: timestamps on all key actions)
  const recordAuditLog = (action, entityType, entityId, summary, previousValue = null, newValue = null) => {
    const entry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      entityType,
      entityId,
      action,
      actorId: currentUser?.id,
      actorName: currentUser?.name || 'Roommate',
      summary,
      previousValue,
      newValue,
      timestamp: new Date().toISOString()
    };
    setAuditLogs(prev => [entry, ...prev]);
    return entry;
  };

  // Actions: Bills
  const addBill = (newBill) => {
    const tempId = `bill-${Date.now()}`;
    const bill = {
      ...newBill,
      id: tempId,
      status: newBill.status || 'pending',
      splitRule: newBill.splitRule || 'equal'
    };
    setBills(prev => [bill, ...prev]);
    recordAuditLog(
      'CREATED',
      'Bill',
      bill.id,
      `Added ${bill.category} bill "${bill.title}" (₹${Number(bill.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}, due ${bill.dueDate}).`,
      null,
      bill
    );
    if (backendConnected) {
      const targetHouseId = household?.id || authSession?.householdId || 'house-101';
      authFetch(`/api/bills?householdId=${encodeURIComponent(targetHouseId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...bill, actorName: currentUser.name })
      })
        .then(res => (res.ok ? res.json() : null))
        .then(saved => {
          if (saved && saved.id) {
            setBills(prev => prev.map(b => (b.id === tempId ? saved : b)));
          }
          refreshState();
        })
        .catch(() => {});
    }
    showToast(`Bill "${bill.title}" added & recorded in audit history!`, 'success');
  };

  const editBill = (billId, updates) => {
    let oldBill = null;
    setBills(prev => prev.map(b => {
      if (b.id === billId) {
        oldBill = b;
        return { ...b, ...updates, updatedAt: new Date().toISOString() };
      }
      return b;
    }));
    const actionType = updates.disputeNote ? 'DISPUTED' : 'UPDATED';
    const summaryText = updates.disputeNote
      ? `Flagged / commented on bill "${oldBill?.title || billId}": "${updates.disputeNote}"`
      : `Edited bill "${updates.title || oldBill?.title}" (Amount: ₹${Number(updates.amount ?? oldBill?.amount ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}).`;

    recordAuditLog(actionType, 'Bill', billId, summaryText, oldBill, updates);
    if (backendConnected) {
      authFetch(`/api/bills/${billId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...updates, actorName: currentUser.name })
      }).catch(() => {});
    }
    showToast(updates.disputeNote ? 'Dispute note recorded on bill!' : 'Bill updated & logged!', 'success');
  };

  const markBillPaid = (billId, paidById) => {
    const payerId = paidById || currentUser.id;
    const payer = roommates.find(r => r.id === payerId);
    let targetBill = null;

    setBills(prev => prev.map(b => {
      if (b.id === billId) {
        targetBill = b;
        return {
          ...b,
          status: 'paid',
          paidById: payerId,
          paidAt: new Date().toISOString()
        };
      }
      return b;
    }));

    recordAuditLog(
      'PAID',
      'Bill',
      billId,
      `Marked bill "${targetBill?.title || billId}" (₹${Number(targetBill?.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}) as paid by ${payer?.name || 'you'}.`
    );

    if (backendConnected) {
      authFetch(`/api/bills/${billId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'paid', paidById: payerId, actorName: currentUser.name })
      })
        .then(() => refreshState())
        .catch(() => {});
    }

    try {
      confetti({ particleCount: 60, spread: 60, origin: { y: 0.7 } });
    } catch (e) {}

    showToast(`Bill marked as paid by ${payer ? payer.name : 'you'}!`, 'success');
  };

  const deleteBill = (billId) => {
    const target = bills.find(b => b.id === billId);
    setBills(prev => prev.filter(b => b.id !== billId));
    recordAuditLog(
      'DELETED',
      'Bill',
      billId,
      `Deleted bill "${target?.title || billId}" (₹${Number(target?.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}).`,
      target
    );
    if (backendConnected) {
      authFetch(`/api/bills/${billId}?actorName=${encodeURIComponent(currentUser.name)}`, { method: 'DELETE' }).catch(() => {});
    }
    showToast('Bill removed & change logged.', 'info');
  };

  // Actions: Expenses
  const addExpense = (newExpense) => {
    const expense = {
      ...newExpense,
      id: `exp-${Date.now()}`,
      date: newExpense.date || new Date().toISOString().split('T')[0],
      splitRule: newExpense.splitRule || 'equal',
      splitWithIds: newExpense.splitWithIds && newExpense.splitWithIds.length > 0
        ? newExpense.splitWithIds
        : roommates.map(r => r.id)
    };
    setExpenses(prev => [expense, ...prev]);
    recordAuditLog(
      'CREATED',
      'Expense',
      expense.id,
      `Logged shared expense "${expense.title}" (₹${Number(expense.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}, ${expense.category}) under ${expense.splitRule} split rule.`,
      null,
      expense
    );
    if (backendConnected) {
      authFetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...expense, actorName: currentUser.name })
      }).catch(() => {});
    }
    showToast(`Expense "${expense.title}" logged (₹${Number(expense.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })})!`, 'success');
  };

  const editExpense = (expId, updates) => {
    let oldExp = null;
    setExpenses(prev => prev.map(e => {
      if (e.id === expId) {
        oldExp = e;
        return { ...e, ...updates, updatedAt: new Date().toISOString() };
      }
      return e;
    }));
    const actionType = updates.disputeNote ? 'DISPUTED' : 'UPDATED';
    const summaryText = updates.disputeNote
      ? `Flagged / commented on expense "${oldExp?.title || expId}": "${updates.disputeNote}"`
      : `Corrected expense "${updates.title || oldExp?.title}" (was ₹${Number(oldExp?.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}, now ₹${Number(updates.amount ?? oldExp?.amount ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}).`;

    recordAuditLog(actionType, 'Expense', expId, summaryText, oldExp, updates);
    if (backendConnected) {
      authFetch(`/api/expenses/${expId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...updates, actorName: currentUser.name })
      }).catch(() => {});
    }
    showToast(updates.disputeNote ? 'Dispute / review comment saved!' : 'Expense updated & recorded in change history!', 'success');
  };

  const deleteExpense = (expId) => {
    const target = expenses.find(e => e.id === expId);
    setExpenses(prev => prev.filter(e => e.id !== expId));
    recordAuditLog(
      'DELETED',
      'Expense',
      expId,
      `Deleted expense "${target?.title || expId}" (₹${Number(target?.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}).`,
      target
    );
    if (backendConnected) {
      authFetch(`/api/expenses/${expId}?actorName=${encodeURIComponent(currentUser.name)}`, { method: 'DELETE' }).catch(() => {});
    }
    showToast('Expense removed & logged in change history.', 'info');
  };

  // Actions: Settle Up
  const settleDebt = (fromId, toId, amount, paymentMethod = 'GPay / UPI') => {
    const fromPerson = roommates.find(r => r.id === fromId);
    const toPerson = roommates.find(r => r.id === toId);

    const settlementExpense = {
      id: `settle-${Date.now()}`,
      title: `Debt Settlement (${paymentMethod})`,
      category: 'Settlement',
      amount: Number(amount),
      paidById: fromId,
      date: new Date().toISOString().split('T')[0],
      splitRule: 'custom',
      splitWithIds: [toId],
      notes: `Settled via ${paymentMethod}: ${fromPerson?.name} paid ${toPerson?.name}.`
    };

    setExpenses(prev => [settlementExpense, ...prev]);
    recordAuditLog(
      'SETTLED',
      'Settlement',
      settlementExpense.id,
      `Recorded settlement of ₹${Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })} from ${fromPerson?.name} to ${toPerson?.name} via ${paymentMethod}.`,
      null,
      settlementExpense
    );

    if (backendConnected) {
      authFetch('/api/settle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fromId, toId, amount: Number(amount), paymentMethod, actorName: currentUser.name })
      })
        .then(() => refreshState())
        .catch(() => {});
    }

    try {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (e) {}

    showToast(`Settled ₹${Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })} from ${fromPerson?.name} to ${toPerson?.name}!`, 'success');
  };

  // Actions: Chores
  const addChore = (newChore) => {
    const chore = {
      ...newChore,
      id: `chore-${Date.now()}`,
      status: 'pending',
      karmaPoints: Number(newChore.karmaPoints) || 15
    };
    const assignee = roommates.find(r => r.id === chore.assignedRoommateId);
    setChores(prev => [chore, ...prev]);
    recordAuditLog(
      'CREATED',
      'Chore',
      chore.id,
      `Created chore "${chore.title}" assigned to ${assignee?.name || 'roommate'} (+${chore.karmaPoints} karma pts).`,
      null,
      chore
    );
    if (backendConnected) {
      authFetch('/api/chores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...chore, actorName: currentUser.name })
      }).catch(() => {});
    }
    showToast(`Chore "${chore.title}" created!`, 'success');
  };

  const toggleChore = (choreId) => {
    const targetChore = chores.find(c => c.id === choreId);
    if (!targetChore) return;
    const isNowCompleted = targetChore.status !== 'completed';
    const newStatus = isNowCompleted ? 'completed' : 'pending';
    const assignee = roommates.find(r => r.id === targetChore.assignedRoommateId);

    setChores(prev => prev.map(c => {
      if (c.id === choreId) {
        return {
          ...c,
          status: newStatus,
          completedAt: isNowCompleted ? new Date().toISOString().split('T')[0] : null
        };
      }
      return c;
    }));

    if (isNowCompleted) {
      setRoommates(rms => rms.map(r => {
        if (r.id === targetChore.assignedRoommateId) {
          return { ...r, karmaPoints: (r.karmaPoints || 0) + (targetChore.karmaPoints || 15) };
        }
        return r;
      }));
      try {
        confetti({ particleCount: 50, spread: 50, origin: { y: 0.7 } });
      } catch (e) {}
      showToast(`+${targetChore.karmaPoints} Karma points awarded for completing "${targetChore.title}"! 🎉`, 'success');
    }

    recordAuditLog(
      isNowCompleted ? 'COMPLETED' : 'REOPENED',
      'Chore',
      choreId,
      isNowCompleted
        ? `Completed chore "${targetChore.title}" (+${targetChore.karmaPoints} Karma pts to ${assignee?.name || 'roommate'}).`
        : `Reopened chore "${targetChore.title}".`
    );

    if (backendConnected) {
      authFetch(`/api/chores/${choreId}/toggle?actorName=${encodeURIComponent(currentUser.name)}`, { method: 'POST' }).catch(() => {});
    }
  };

  const swapChore = (choreId, newRoommateId) => {
    const targetChore = chores.find(c => c.id === choreId);
    const targetPerson = roommates.find(r => r.id === newRoommateId);

    setChores(prev => prev.map(c => {
      if (c.id === choreId) {
        return {
          ...c,
          assignedRoommateId: newRoommateId,
          status: 'pending'
        };
      }
      return c;
    }));

    recordAuditLog(
      'ROTATED',
      'Chore',
      choreId,
      `Reassigned chore "${targetChore?.title || choreId}" to ${targetPerson?.name || 'roommate'}.`
    );

    if (backendConnected) {
      authFetch(`/api/chores/${choreId}/swap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newRoommateId,
          actorName: currentUser.name
        })
      }).catch(() => {});
    }

    showToast(`Chore reassigned to ${targetPerson ? targetPerson.name : 'roommate'}.`, 'info');
  };

  // Section 9.7 Fair Chore Auto-Rotation weighted by recent completed tasks & karma points
  const rotateChoresFairly = () => {
    const sortedByLowestEffort = [...roommates].sort((a, b) => (a.karmaPoints || 0) - (b.karmaPoints || 0));
    let rotatedCount = 0;

    setChores(prev => prev.map((c, idx) => {
      if (c.status === 'completed') return c;
      const target = sortedByLowestEffort[rotatedCount % sortedByLowestEffort.length];
      rotatedCount++;
      return {
        ...c,
        assignedRoommateId: target.id
      };
    }));

    recordAuditLog(
      'ROTATED',
      'Chore',
      'fair-rotation',
      `Auto-rotated pending chores weighted by lowest recent karma load (${sortedByLowestEffort[0]?.name} prioritized first).`
    );

    if (backendConnected) {
      authFetch(`/api/chores/rotate?actorName=${encodeURIComponent(currentUser.name)}`, { method: 'POST' }).catch(() => {});
    }

    showToast('Chores fairly rotated based on recent roommate effort!', 'success');
  };

  const deleteChore = (choreId) => {
    const target = chores.find(c => c.id === choreId);
    setChores(prev => prev.filter(c => c.id !== choreId));
    recordAuditLog('DELETED', 'Chore', choreId, `Deleted chore "${target?.title || choreId}".`, target);
    showToast('Chore deleted.', 'info');
  };

  // Actions: Pantry (SDG 12)
  const addPantryItem = (item) => {
    const tempId = `pantry-${Date.now()}`;
    const newItem = {
      ...item,
      id: tempId,
      shared: true
    };
    setPantryItems(prev => [newItem, ...prev]);

    if (backendConnected) {
      authFetch('/api/pantry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: item.name,
          quantity: item.quantity || '1 item',
          category: item.category || 'Produce',
          expiresOn: item.expiresOn,
          purchasedBy: item.purchasedBy || currentUser.id,
          shared: true,
          householdId: household?.id || authSession?.householdId || 'house-101',
          actorName: currentUser.name
        })
      })
        .then(res => (res.ok ? res.json() : null))
        .then(saved => {
          if (saved && saved.id) {
            setPantryItems(prev => prev.map(p => (p.id === tempId ? saved : p)));
          }
        })
        .catch(() => {});
    }

    showToast(`Pantry item "${newItem.name}" added!`, 'success');
  };

  const consumePantryItem = (itemId) => {
    setPantryItems(prev => prev.filter(item => item.id !== itemId));

    if (backendConnected) {
      authFetch(`/api/pantry/${itemId}/consume?actorName=${encodeURIComponent(currentUser.name)}`, {
        method: 'POST'
      }).catch(() => {});
    }

    showToast('Item marked as consumed! Food waste prevented! 🥗', 'success');
  };

  // Actions: Fair-Rent Share Persistence
  const updateFairRentShares = async (shares) => {
    setRoommates(prev =>
      prev.map(rm => {
        const match = shares.find(s => s.memberId === rm.id);
        return match
          ? {
              ...rm,
              rentSharePercent: match.rentSharePercent,
              roomSqFt: match.roomSqFt ?? rm.roomSqFt
            }
          : rm;
      })
    );

    if (backendConnected) {
      const targetHouseId = household?.id || authSession?.householdId || 'house-101';
      try {
        const res = await authFetch(`/api/households/${encodeURIComponent(targetHouseId)}/rent-shares`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            shares,
            actorName: currentUser.name
          })
        });
        if (res.ok) {
          const data = await res.json();
          applyServerState(data);
        }
      } catch {
        // Optimistic local state already updated
      }
    }

    showToast('Fair-Share rent percentages saved across the flat.', 'success');
  };

  // Actions: Behaviour-Aware Email Alert Dispatch
  const dispatchReminderAlerts = async (billId = null) => {
    const targetHouseId = household?.id || authSession?.householdId || 'house-101';
    if (backendConnected) {
      const res = await authFetch('/api/reminders/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          householdId: targetHouseId,
          billId,
          actorName: currentUser.name
        })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Could not dispatch reminder alerts.');
      }
      const result = await res.json();
      if (result.auditLog) {
        setAuditLogs(prev => [result.auditLog, ...prev]);
      }
      if (!result.configured) {
        showToast(
          `Saved ${result.dispatchedCount} alerts to outbox. Add RESEND_API_KEY or SMTP_HOST on Render to send real emails.`,
          'info'
        );
      } else if (result.failedCount > 0 && result.dispatchedCount === 0) {
        showToast(
          `Email delivery failed (${result.results?.[0]?.error || 'check provider config'}). Use WhatsApp/Mail links below.`,
          'error'
        );
      } else {
        const provider = result.mode === 'resend' ? 'Resend' : 'SMTP';
        showToast(`Sent ${result.dispatchedCount} real email alerts via ${provider}!`, 'success');
      }
      return result;
    }

    recordAuditLog(
      'DISPATCHED',
      'Reminder',
      billId || targetHouseId,
      `Dispatched behaviour-aware email alerts to ${roommates.length} roommates.`
    );
    showToast('Dispatched behaviour-aware email alerts.', 'success');
    return { mode: 'local', dispatchedCount: roommates.length, results: [] };
  };

  // Authentication & Group Onboarding Actions (Requirements R1, NR2, NR5)
  const loginUser = async (email, password) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      if (res.status === 502 || res.status === 503 || res.status === 504) {
        throw new Error('__BACKEND_UNREACHABLE__');
      }
      const data = await res.json().catch(() => ({}));
      setBackendConnected(true);
      if (!res.ok) {
        throw new Error(data.detail || 'Invalid email or password.');
      }
      const houseId = data.household?.id || null;
      setAuthSession({
        token: data.token,
        user: data.user,
        hasHousehold: Boolean(data.hasHousehold),
        householdId: houseId
      });
      setCurrentUserId(data.user.id);
      if (houseId) {
        const stateRes = await authFetch(
          `/api/state?householdId=${encodeURIComponent(houseId)}`,
          {},
          data.token
        );
        if (stateRes.ok) applyServerState(await stateRes.json());
      }
      showToast(`Welcome back, ${data.user.name}!`, 'success');
      return data;
    } catch (err) {
      if (err?.message !== '__BACKEND_UNREACHABLE__' && !(err instanceof TypeError)) {
        throw err;
      }
    }

    // Local fallback only when backend is truly offline / waking up
    const match = INITIAL_ROOMMATES.find(r => r.email.toLowerCase() === email.trim().toLowerCase());
    if (!match) {
      throw new Error('Server is waking up or unreachable. Please wait a few seconds and try again, or use an LPU demo profile.');
    }
    setHousehold(INITIAL_HOUSEHOLD);
    setRoommates(INITIAL_ROOMMATES);
    setCurrentUserId(match.id);
    setAuthSession({
      token: `local-${Date.now()}`,
      user: match,
      hasHousehold: true,
      householdId: INITIAL_HOUSEHOLD.id
    });
    showToast(`Signed in as ${match.name}!`, 'success');
    return { user: match, hasHousehold: true };
  };

  const signupUser = async ({ name, email, password, phone, paymentHandle }) => {
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, phone, paymentHandle })
      });
      if (res.status === 502 || res.status === 503 || res.status === 504) {
        throw new Error('__BACKEND_UNREACHABLE__');
      }
      const data = await res.json().catch(() => ({}));
      setBackendConnected(true);
      if (!res.ok) {
        throw new Error(data.detail || 'Could not create account.');
      }
      setAuthSession({
        token: data.token,
        user: data.user,
        hasHousehold: false,
        householdId: null
      });
      setCurrentUserId(data.user.id);
      showToast(`Account created for ${data.user.name}! Now create or join your flat.`, 'success');
      return data;
    } catch (err) {
      if (err?.message !== '__BACKEND_UNREACHABLE__' && !(err instanceof TypeError)) {
        throw err;
      }
    }

    const newUser = {
      id: `rm-${Date.now()}`,
      name: name.trim(),
      role: 'Roommate',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      color: 'orange',
      room: 'Unassigned Room',
      roomSqFt: 175,
      rentSharePercent: 100,
      karmaPoints: 100,
      avgPaymentDelayDays: 0,
      email: email.trim().toLowerCase(),
      phone: phone || '+91 98765 00000',
      paymentHandle: paymentHandle || `${name.toLowerCase().replace(/\s+/g, '')}@okaxis`,
      isOrganiser: false
    };
    setAuthSession({
      token: `local-${Date.now()}`,
      user: newUser,
      hasHousehold: false,
      householdId: null
    });
    showToast(`Account created! Choose whether to Create or Join a Flat.`, 'success');
    return { user: newUser, hasHousehold: false };
  };

  const createNewHousehold = async ({ name, address, monthlyRent, wifiName, room, roomSqFt }) => {
    if (!authSession?.user) throw new Error('Please sign in first.');
    if (backendConnected || (authSession?.token && !authSession.token.startsWith('local-'))) {
      const res = await authFetch('/api/households/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: authSession.user.id,
          name,
          address,
          monthlyRent: Number(monthlyRent),
          wifiName,
          room,
          roomSqFt: Number(roomSqFt) || 200
        })
      });
      const stateData = await res.json().catch(() => null);
      if (!res.ok) throw new Error(stateData?.detail || `Could not create flat (HTTP ${res.status}).`);
      applyServerState(stateData);
      const updatedMember = stateData.roommates.find(r => r.id === authSession.user.id) || authSession.user;
      setCurrentUserId(updatedMember.id);
      setAuthSession(prev => ({
        ...prev,
        token: stateData.token || prev.token,
        user: updatedMember,
        hasHousehold: true,
        householdId: stateData.household.id
      }));
      showToast(`Flat "${stateData.household.name}" created! Invite Code: ${stateData.household.inviteCode}`, 'success');
      return stateData;
    }

    const code = `FLAT-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const newHouse = {
      id: `house-${Date.now()}`,
      name,
      address,
      inviteCode: code,
      monthlyRent: Number(monthlyRent),
      leaseStartDate: new Date().toISOString().split('T')[0],
      leaseEndDate: '2027-07-31',
      wifiName: wifiName || 'Flat_5G_WiFi',
      wifiPassword: 'welcome2026'
    };
    const organiser = {
      ...authSession.user,
      householdId: newHouse.id,
      isOrganiser: true,
      role: 'Household Organiser',
      room: room || 'Master Bedroom',
      roomSqFt: Number(roomSqFt) || 200,
      rentSharePercent: 100
    };
    setHousehold(newHouse);
    setRoommates([organiser]);
    setBills([{
      id: `bill-${Date.now()}`,
      title: `Monthly Flat Rent`,
      category: 'Rent',
      amount: Number(monthlyRent),
      dueDate: new Date().toISOString().slice(0, 8) + '05',
      status: 'pending',
      paidById: null,
      splitRule: 'percentage',
      notes: `Share invite code ${code} with your roommates.`
    }]);
    setExpenses([]);
    setChores([]);
    setCurrentUserId(organiser.id);
    setAuthSession(prev => ({ ...prev, user: organiser, hasHousehold: true, householdId: newHouse.id }));
    showToast(`Flat created! Share Invite Code ${code} with your roommates.`, 'success');
    return { household: newHouse };
  };

  const joinHouseholdByCode = async ({ inviteCode, room, roomSqFt }) => {
    if (!authSession?.user) throw new Error('Please sign in first.');
    if (backendConnected || (authSession?.token && !authSession.token.startsWith('local-'))) {
      const res = await authFetch('/api/households/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: authSession.user.id,
          inviteCode: inviteCode.trim().toUpperCase(),
          room,
          roomSqFt: Number(roomSqFt) || 175
        })
      });
      const stateData = await res.json().catch(() => null);
      if (!res.ok) throw new Error(stateData?.detail || `Invalid invite code (HTTP ${res.status}).`);
      applyServerState(stateData);
      const updatedMember = stateData.roommates.find(r => r.id === authSession.user.id) || authSession.user;
      setCurrentUserId(updatedMember.id);
      setAuthSession(prev => ({
        ...prev,
        token: stateData.token || prev.token,
        user: updatedMember,
        hasHousehold: true,
        householdId: stateData.household.id
      }));
      showToast(`Joined "${stateData.household.name}"!`, 'success');
      return stateData;
    }

    if (inviteCode.trim().toUpperCase() !== (household.inviteCode || 'FLAT-402X')) {
      throw new Error(`No flat found with Invite Code "${inviteCode}". Try FLAT-402X.`);
    }
    const joinedMember = {
      ...authSession.user,
      room: room || 'Private Bedroom',
      roomSqFt: Number(roomSqFt) || 175
    };
    setRoommates(prev => [...prev.filter(r => r.id !== joinedMember.id), joinedMember]);
    setCurrentUserId(joinedMember.id);
    setAuthSession(prev => ({ ...prev, user: joinedMember, hasHousehold: true, householdId: household.id }));
    showToast(`Joined "${household.name}"!`, 'success');
  };

  const openHouseholdOnboarding = () => {
    setAuthSession(prev => (prev ? { ...prev, hasHousehold: false, householdId: null } : null));
  };

  const logoutUser = () => {
    setAuthSession(null);
    showToast('Signed out cleanly.', 'info');
  };

  // Reset to default seed data
  const resetToDefaults = () => {
    setHousehold(INITIAL_HOUSEHOLD);
    setRoommates(INITIAL_ROOMMATES);
    setBills(INITIAL_BILLS);
    setExpenses(INITIAL_EXPENSES);
    setChores(INITIAL_CHORES);
    setPantryItems(INITIAL_PANTRY_ITEMS);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setCurrentUserId(INITIAL_ROOMMATES[0].id);
    if (authSession) {
      setAuthSession({
        token: authSession.token,
        user: INITIAL_ROOMMATES[0],
        hasHousehold: true,
        householdId: 'house-101'
      });
    }
    if (backendConnected) {
      fetch('/api/reset', { method: 'POST' })
        .then(r => (r.ok ? r.json() : null))
        .then(d => applyServerState(d))
        .catch(() => {});
    }
    showToast('Database reset to initial Shanti Niketan Residency demo seeds.', 'info');
  };

  return (
    <AppContext.Provider value={{
      authSession,
      loginUser,
      signupUser,
      createNewHousehold,
      joinHouseholdByCode,
      openHouseholdOnboarding,
      logoutUser,
      household,
      setHousehold,
      roommates,
      setRoommates,
      updateFairRentShares,
      dispatchReminderAlerts,
      currentUser,
      currentUserId,
      bills,
      addBill,
      editBill,
      markBillPaid,
      deleteBill,
      expenses,
      addExpense,
      editExpense,
      deleteExpense,
      settleDebt,
      chores,
      addChore,
      toggleChore,
      swapChore,
      rotateChoresFairly,
      deleteChore,
      pantryItems,
      addPantryItem,
      consumePantryItem,
      auditLogs,
      recordAuditLog,
      reminders,
      backendConnected,
      ecoMetrics: INITIAL_ECO_METRICS,
      balances,
      simplifiedDebts,
      activeTab,
      setActiveTab,
      darkMode,
      setDarkMode,
      notificationToast,
      showToast,
      resetToDefaults
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
