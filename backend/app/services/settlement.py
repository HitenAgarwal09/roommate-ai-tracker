"""
Section 9.7 Mathematical Split & Greedy Debt Settlement Service
  s_i = (w_i / sum_j(w_j)) * E
  b_i = p_i - s_i
  sum_i(b_i) = 0

All currency amounts are processed in integer cents/paise to prevent rounding drift (NR4).
"""

from typing import Dict, List


def compute_weighted_shares_cents(amount_cents: int, weights: Dict[str, float]) -> Dict[str, int]:
    """
    Splits `amount_cents` proportionally to `weights` such that the returned integer
    shares sum to exactly `amount_cents` with zero rounding drift.
    """
    positive_weights = {k: float(v) for k, v in weights.items() if float(v) > 0}
    if not positive_weights or amount_cents <= 0:
        return {}

    total_weight = sum(positive_weights.values())
    raw_shares = {m_id: (w / total_weight) * amount_cents for m_id, w in positive_weights.items()}
    floored_shares = {m_id: int(val) for m_id, val in raw_shares.items()}
    remainder = amount_cents - sum(floored_shares.values())

    # Distribute leftover cents to members with the largest fractional remainders
    sorted_keys = sorted(
        raw_shares.keys(),
        key=lambda k: (raw_shares[k] - floored_shares[k], k),
        reverse=True,
    )
    for i in range(remainder):
        floored_shares[sorted_keys[i % len(sorted_keys)]] += 1

    return floored_shares


def compute_balances_cents(
    members: List[dict],
    expenses: List[dict],
    bills: List[dict],
) -> Dict[str, int]:
    """
    Calculates each member's running net balance in cents:
      b_i = p_i - s_i
    Guarantees sum_i(b_i) == 0 across all household members.
    """
    balances_cents: Dict[str, int] = {m["id"]: 0 for m in members}
    all_member_ids = [m["id"] for m in members]

    # 1. Process Shared Expenses
    for exp in expenses:
        paid_by = exp.get("paidById") or exp.get("paid_by_id")
        amount_cents = exp.get("amount_cents")
        if amount_cents is None:
            amount_cents = int(round(float(exp.get("amount", 0)) * 100))

        if amount_cents <= 0 or paid_by not in balances_cents:
            continue

        split_ids = exp.get("splitWithIds") or exp.get("split_with_ids") or all_member_ids
        custom_weights = exp.get("customWeights") or exp.get("custom_weights")

        weights: Dict[str, float] = {}
        if custom_weights and len(custom_weights) > 0:
            for m_id, w in custom_weights.items():
                if m_id in balances_cents:
                    weights[m_id] = float(w)
        else:
            for m_id in split_ids:
                if m_id in balances_cents:
                    weights[m_id] = 1.0

        shares = compute_weighted_shares_cents(amount_cents, weights)
        balances_cents[paid_by] += amount_cents
        for m_id, share_c in shares.items():
            balances_cents[m_id] -= share_c

    # 2. Process Paid Bills
    for bill in bills:
        if bill.get("status") != "paid":
            continue
        paid_by = bill.get("paidById") or bill.get("paid_by_id")
        amount_cents = bill.get("amount_cents")
        if amount_cents is None:
            amount_cents = int(round(float(bill.get("amount", 0)) * 100))

        if amount_cents <= 0 or not paid_by or paid_by not in balances_cents:
            continue

        custom_shares = bill.get("customShares") or bill.get("custom_shares")
        split_rule = bill.get("splitRule") or bill.get("split_rule") or "equal"

        weights: Dict[str, float] = {}
        if custom_shares and len(custom_shares) > 0:
            for m_id, w in custom_shares.items():
                if m_id in balances_cents:
                    weights[m_id] = float(w)
        elif split_rule == "percentage":
            for m in members:
                weights[m["id"]] = float(m.get("rentSharePercent") or m.get("rent_share_percent") or 25)
        else:
            for m in members:
                weights[m["id"]] = 1.0

        shares = compute_weighted_shares_cents(amount_cents, weights)
        balances_cents[paid_by] += amount_cents
        for m_id, share_c in shares.items():
            balances_cents[m_id] -= share_c

    return balances_cents


def greedy_settlement(balances_cents: Dict[str, int], members: List[dict]) -> List[dict]:
    """
    Verhoeff (2004) greedy debt settlement heuristic:
    Repeatedly match the member who is owed the most with the member who owes the most.
    Clears n members in at most n - 1 transfers.
    """
    member_map = {m["id"]: m for m in members}
    debtors = []
    creditors = []

    for m_id, bal in balances_cents.items():
        if bal < 0:
            debtors.append({"id": m_id, "amount_cents": -bal})
        elif bal > 0:
            creditors.append({"id": m_id, "amount_cents": bal})

    debtors.sort(key=lambda x: x["amount_cents"], reverse=True)
    creditors.sort(key=lambda x: x["amount_cents"], reverse=True)

    transfers = []
    d_idx, c_idx = 0, 0

    while d_idx < len(debtors) and c_idx < len(creditors):
        debtor = debtors[d_idx]
        creditor = creditors[c_idx]
        settle_cents = min(debtor["amount_cents"], creditor["amount_cents"])

        if settle_cents > 0:
            transfers.append({
                "id": f"tx-{debtor['id']}-{creditor['id']}",
                "fromId": debtor["id"],
                "toId": creditor["id"],
                "fromName": member_map.get(debtor["id"], {}).get("name", debtor["id"]),
                "toName": member_map.get(creditor["id"], {}).get("name", creditor["id"]),
                "amount": round(settle_cents / 100.0, 2),
                "amountCents": settle_cents,
            })

        debtor["amount_cents"] -= settle_cents
        creditor["amount_cents"] -= settle_cents

        if debtor["amount_cents"] == 0:
            d_idx += 1
        if creditor["amount_cents"] == 0:
            c_idx += 1

    return transfers
