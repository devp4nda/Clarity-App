import type { BillRule, DateKey, Ledger, Reserve } from './types.ts';

function monthAt(offset: number) {
  const year = Math.floor(offset / 12);
  const month = offset % 12;
  return { year, month };
}

export function occurrences(
  rule: BillRule,
  start: DateKey,
  end: DateKey,
): DateKey[] {
  if (rule.frequency === 'once') {
    return rule.firstDue >= start && rule.firstDue < end ? [rule.firstDue] : [];
  }
  const [firstYear, firstMonth, day] = rule.firstDue.split('-').map(Number);
  const [year, month] = start.split('-').map(Number);
  let offset = Math.max(firstYear * 12 + firstMonth - 1, year * 12 + month - 1);
  const result: DateKey[] = [];
  for (;;) {
    const current = monthAt(offset++);
    const last = new Date(
      Date.UTC(current.year, current.month + 1, 0),
    ).getUTCDate();
    const due = new Date(
      Date.UTC(current.year, current.month, Math.min(day, last)),
    )
      .toISOString()
      .slice(0, 10);
    if (due >= end) return result;
    if (due >= start && due >= rule.firstDue) result.push(due);
  }
}

export function addOccurrences(
  state: Ledger,
  rule: BillRule,
  start: DateKey,
): Reserve[] {
  const ids = new Set(state.reserves.map((reserve) => reserve.id));
  const reserves: Reserve[] = [];
  for (const due of occurrences(rule, start, state.end)) {
    const id = `bill:${rule.id}:${due}`;
    if (ids.has(id)) continue;
    reserves.push({
      id,
      name: rule.name,
      due,
      kind: 'bill',
      balance: rule.amount,
      ruleId: rule.id,
    });
  }
  state.reserves.push(...reserves);
  return reserves;
}
