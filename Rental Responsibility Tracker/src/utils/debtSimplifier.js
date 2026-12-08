/**
 * Debt Simplifier & Net Balance Engine (Section 9.7 & Requirement NR4)
 *
 * Implements the exact mathematical model from the Academic Task 1 Report:
 *   s_i = (w_i / sum_j(w_j)) * E
 *   b_i = p_i - s_i
 *   sum_i(b_i) = 0
 *
 * All calculations are performed in the smallest currency unit (integer cents)
 * to eliminate floating-point rounding drift.
 */

/**
 * Splits an integer amount in cents across participants weighted by `weights`
 * (e.g. { "rm-1": 28, "rm-2": 24, "rm-3": 24, "rm-4": 24 } or equal 1s)
 * such that the integer shares sum to 100% of `amountCents`.
 */
export function computeWeightedSharesCents(amountCents, weights) {
  const entries = Object.entries(weights).filter(([, w]) => Number(w) > 0);
  if (entries.length === 0) return {};

  const totalWeight = entries.reduce((acc, [, w]) => acc + Number(w), 0);
  if (totalWeight <= 0) return {};

  const rawShares = entries.map(([id, w]) => {
    const exact = (Number(w) / totalWeight) * amountCents;
    const floored = Math.floor(exact);
    return {
      id,
      floored,
      fraction: exact - floored
    };
  });

  const flooredSum = rawShares.reduce((acc, item) => acc + item.floored, 0);
  let remainder = amountCents - flooredSum;

  // Distribute leftover cents to members with largest fractional remainders
  const sortedByFraction = [...rawShares].sort((a, b) => b.fraction - a.fraction);
  for (let i = 0; i < remainder; i++) {
    sortedByFraction[i % sortedByFraction.length].floored += 1;
  }

  const result = {};
  rawShares.forEach(item => {
    result[item.id] = item.floored;
  });
  return result;
}

export function calculateBalances(roommates, expenses, bills) {
  // Initialize balance sheet in integer cents: personId -> balanceCents
  const balancesCents = {};
  roommates.forEach(r => {
    balancesCents[r.id] = 0;
  });

  // 1. Process Shared Expenses
  expenses.forEach(exp => {
    const paidBy = exp.paidById;
    const amountCents = Math.round((Number(exp.amount) || 0) * 100);
    if (amountCents <= 0 || balancesCents[paidBy] === undefined) return;

    const splitWith = exp.splitWithIds && exp.splitWithIds.length > 0
      ? exp.splitWithIds
      : roommates.map(r => r.id);

    // Build weights map according to splitRule ('equal', 'percentage', 'custom')
    const weights = {};
    if (exp.customWeights && Object.keys(exp.customWeights).length > 0) {
      Object.entries(exp.customWeights).forEach(([id, val]) => {
        if (balancesCents[id] !== undefined) weights[id] = Number(val) || 0;
      });
    } else {
      splitWith.forEach(id => {
        if (balancesCents[id] !== undefined) weights[id] = 1;
      });
    }

    const sharesCents = computeWeightedSharesCents(amountCents, weights);
    balancesCents[paidBy] += amountCents;

    Object.entries(sharesCents).forEach(([id, shareCents]) => {
      if (balancesCents[id] !== undefined) {
        balancesCents[id] -= shareCents;
      }
    });
  });

  // 2. Process Paid Utilities / Bills where a roommate fronted the money
  bills.forEach(bill => {
    if (bill.status === 'paid' && bill.paidById) {
      const paidBy = bill.paidById;
      const amountCents = Math.round((Number(bill.amount) || 0) * 100);
      if (amountCents <= 0 || balancesCents[paidBy] === undefined) return;

      const weights = {};
      if (bill.customShares && Object.keys(bill.customShares).length > 0) {
        Object.entries(bill.customShares).forEach(([id, share]) => {
          if (balancesCents[id] !== undefined) weights[id] = Number(share) || 0;
        });
      } else if (bill.splitRule === 'percentage') {
        roommates.forEach(r => {
          weights[r.id] = Number(r.rentSharePercent) || 25;
        });
      } else {
        roommates.forEach(r => {
          weights[r.id] = 1;
        });
      }

      const sharesCents = computeWeightedSharesCents(amountCents, weights);
      balancesCents[paidBy] += amountCents;

      Object.entries(sharesCents).forEach(([id, shareCents]) => {
        if (balancesCents[id] !== undefined) {
          balancesCents[id] -= shareCents;
        }
      });
    }
  });

  // Convert back to decimal currency units for display while preserving exact cents
  const balances = {};
  Object.entries(balancesCents).forEach(([id, cents]) => {
    balances[id] = cents / 100;
  });

  return balances;
}

/**
 * Minimizes cash transactions among all roommates using Verhoeff (2004) greedy algorithm.
 * Repeatedly matches the member owed the most with the member who owes the most.
 * Resolves n members in at most n - 1 transfers.
 */
export function simplifyDebts(balances, roommates) {
  const roommateMap = new Map(roommates.map(r => [r.id, r]));

  const debtors = [];
  const creditors = [];

  Object.entries(balances).forEach(([id, net]) => {
    const cents = Math.round(net * 100);
    if (cents < 0) {
      debtors.push({ id, amountCents: -cents });
    } else if (cents > 0) {
      creditors.push({ id, amountCents: cents });
    }
  });

  debtors.sort((a, b) => b.amountCents - a.amountCents);
  creditors.sort((a, b) => b.amountCents - a.amountCents);

  const transactions = [];
  let dIdx = 0;
  let cIdx = 0;

  while (dIdx < debtors.length && cIdx < creditors.length) {
    const debtor = debtors[dIdx];
    const creditor = creditors[cIdx];

    const settleCents = Math.min(debtor.amountCents, creditor.amountCents);

    if (settleCents > 0) {
      transactions.push({
        id: `tx-${debtor.id}-${creditor.id}`,
        fromId: debtor.id,
        toId: creditor.id,
        from: roommateMap.get(debtor.id),
        to: roommateMap.get(creditor.id),
        amount: settleCents / 100,
        amountCents: settleCents
      });
    }

    debtor.amountCents -= settleCents;
    creditor.amountCents -= settleCents;

    if (debtor.amountCents === 0) dIdx++;
    if (creditor.amountCents === 0) cIdx++;
  }

  return transactions;
}
