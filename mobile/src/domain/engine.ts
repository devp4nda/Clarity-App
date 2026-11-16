import { addOccurrences } from './bills.ts';
import {
  CURRENCIES,
  type Book,
  type Budget,
  type Ledger,
  type Opening,
  type Operation,
  type Pace,
  type FundingLine,
  type Source,
} from './types.ts';

export const VERSION = 1 as const;

export const MAX = 100_000_000_000;
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
export function today(timezone = 'Asia/Manila') {
  const p = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  return `${p.find((x) => x.type === 'year')!.value}-${p.find((x) => x.type === 'month')!.value}-${p.find((x) => x.type === 'day')!.value}`;
}
export function validDate(d: unknown) {
  return (
    typeof d === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    !Number.isNaN(Date.parse(d + 'T00:00:00Z')) &&
    new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d
  );
}
export function addDays(d: string, n: number) {
  const t = new Date(d + 'T00:00:00Z');
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}
export const days = (a: string, b: string) =>
  Math.round(
    (Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000,
  );
export function cents(value: unknown) {
  const text = String(value).trim();
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(text))
    throw Error('Enter an amount with up to two decimal places.');
  const [whole, part = ''] = text.replaceAll(',', '').split('.');
  const n = Number(whole) * 100 + Number(part.padEnd(2, '0'));
  integer(n);
  return n;
}
export function integer(n: number, negative = false) {
  if (!Number.isSafeInteger(n) || Math.abs(n) > MAX || (!negative && n < 0))
    throw Error('This amount is outside the supported range.');
  return n;
}

const peso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
export function money(n: number) {
  return peso.format(n / 100);
}
export function flex(s: Ledger) {
  return (
    s.cash -
    s.reserves.reduce((a, b) => a + b.balance, 0) -
    s.buckets.reduce((a, b) => a + b.balance, 0) -
    s.cushion
  );
}
export function pacing(s: Ledger): Pace {
  const F = flex(s),
    R = days(s.date, s.end);
  if (!s.epoch || R < 1)
    return { F, A: null, Q: null, R, paused: true, shortfall: Math.max(0, -F) };
  const { K, P, D, X, W } = s.epoch;
  if (F !== K + P + D - X)
    throw Error(
      'The ledger and allowance do not agree. Restore a valid backup.',
    );
  if (F < 0) return { F, A: 0, Q: 0, R, shortfall: -F, base: 0 };
  if (R === 1) return { F, A: F, Q: 0, R, shortfall: 0, base: F };
  const U = Math.max(0, K + P),
    w = Math.min(Math.max(0, W), U),
    base = Math.floor((U - w) / R);
  const A = Math.max(0, Math.min(F, w + base - X));
  return {
    F,
    A,
    Q: F - A,
    R,
    shortfall: 0,
    base,
    future: Math.floor((F - A) / (R - 1)),
  };
}
function baseline(s: Ledger, id: string, W = 0) {
  s.epoch =
    days(s.date, s.end) > 0 ? { id, K: flex(s), W, P: 0, D: 0, X: 0 } : null;
}
function contribution(
  s: Ledger,
  delta: number,
  kind: 'plan' | 'spend' | 'inflow',
) {
  if (!s.epoch) return;
  if (kind === 'spend') s.epoch.X -= delta;
  else if (kind === 'inflow') s.epoch.D += delta;
  else s.epoch.P += delta;
}
function entity<T extends { id: string }>(list: T[], id: string) {
  const e = list.find((x) => x.id === id);
  if (!e) throw Error('That funding source is no longer available.');
  return e;
}
export function funding(
  s: Ledger,
  amount: number,
  source: Source = 'flexible',
): FundingLine[] {
  integer(amount);
  if (amount <= 0) throw Error('Enter an amount above zero.');
  if (source === 'flexible')
    return [{ type: 'flexible', id: 'flexible', amount, returned: 0 }];
  const type = source.startsWith('reserve:') ? 'reserve' : 'bucket',
    id = source.slice(type.length + 1);
  if (!/^(reserve|bucket):.+/.test(source))
    throw Error('Choose a valid funding source.');
  const e = type === 'reserve' ? entity(s.reserves, id) : entity(s.buckets, id),
    covered = Math.min(amount, e.balance);
  const lines: FundingLine[] = [];
  if (covered) lines.push({ type, id, amount: covered, returned: 0 });
  if (amount > covered)
    lines.push({
      type: 'flexible',
      id: 'flexible',
      amount: amount - covered,
      returned: 0,
    });
  return lines;
}
function apply(s: Ledger, op: Operation) {
  const before = flex(s);
  let kind: 'plan' | 'spend' | 'inflow' = 'plan',
    handled = false;
  if (!op || typeof op.id !== 'string' || !validDate(op.date))
    throw Error('Invalid operation record.');
  if ('amount' in op) integer(op.amount);
  switch (op.type) {
    case 'expense': {
      const lines = funding(s, op.amount, op.source);
      const share = op.share ?? op.amount;
      integer(share);
      if (share > op.amount)
        throw Error('Your share cannot exceed the payment.');
      if (typeof op.note !== 'string' || op.note.length > 180)
        throw Error('Keep the note at 180 characters or fewer.');
      if (
        typeof op.category !== 'string' ||
        !op.category.trim() ||
        op.category.length > 50
      )
        throw Error('Choose a category of up to 50 characters.');
      s.cash -= op.amount;
      for (const line of lines)
        if (line.type !== 'flexible')
          (line.type === 'reserve'
            ? entity(s.reserves, line.id)
            : entity(s.buckets, line.id)
          ).balance -= line.amount;
      const expense = {
        ...op,
        share,
        lines,
        epoch: s.epoch?.id,
        received: 0,
        refunded: 0,
        owed: op.amount - share,
      };
      s.expenses.push(expense);
      kind = 'spend';
      break;
    }
    case 'payBill': {
      const bill = entity(s.reserves, op.reserveId);
      if (
        bill.kind !== 'bill' ||
        bill.balance <= 0 ||
        op.amount !== bill.balance
      )
        throw Error('Review the bill amount before paying.');
      apply(s, {
        ...op,
        type: 'expense',
        source: `reserve:${bill.id}`,
        category: 'Bills',
      });
      return;
    }
    case 'return': {
      const e = entity(s.expenses, op.expenseId),
        remaining = e.lines.reduce((sum, l) => sum + l.amount - l.returned, 0);
      if (op.amount <= 0 || op.amount > remaining)
        throw Error('This exceeds the unreturned amount of this payment.');
      if (!['refund', 'reimbursement'].includes(op.returnKind))
        throw Error('Choose a valid return type.');
      if (op.returnKind === 'reimbursement' && op.amount > e.owed - e.received)
        throw Error('This exceeds the pending reimbursement.');
      if (op.returnKind === 'refund' && e.owed > 0)
        throw Error(
          'Shared purchase refunds need repayment-allocation support. Record reimbursements for shared purchases and refunds for personal purchases.',
        );
      s.cash += op.amount;
      let left = op.amount,
        flexible = 0,
        deferred = 0;
      for (const line of [...e.lines].reverse()) {
        const part = Math.min(left, line.amount - line.returned);
        if (!part) continue;
        line.returned += part;
        left -= part;
        if (line.type === 'bucket') {
          entity(s.buckets, line.id).balance += part;
        } else if (
          line.type === 'reserve' &&
          entity(s.reserves, line.id).kind === 'essentials'
        ) {
          entity(s.reserves, line.id).balance += part;
        } else if (line.type === 'flexible') flexible += part;
        else deferred += part;
        if (!left) break;
      }
      if (op.returnKind === 'reimbursement') e.received += op.amount;
      else e.refunded += op.amount;
      if (s.epoch) {
        if (e.epoch === s.epoch.id) s.epoch.X -= flexible;
        else s.epoch.D += flexible;
        s.epoch.D += deferred;
      }
      handled = true;
      break;
    }
    case 'income':
      if (!op.amount || typeof op.note !== 'string' || op.note.length > 180)
        throw Error(
          'Enter a positive amount and a description of up to 180 characters.',
        );
      s.cash += op.amount;
      kind = 'inflow';
      break;
    case 'allocate': {
      if (op.amount > Math.max(0, before))
        throw Error('This is more than the remaining flexible pool.');
      entity(s.buckets, op.bucketId).balance += op.amount;
      break;
    }
    case 'release': {
      const b = entity(s.buckets, op.bucketId);
      if (op.amount > b.balance)
        throw Error('This exceeds the bucket balance.');
      b.balance -= op.amount;
      break;
    }
    case 'sweep': {
      const p = pacing(s);
      if (p.A === null || op.amount > p.A)
        throw Error('A sweep cannot exceed today’s allowance.');
      entity(s.buckets, op.bucketId).balance += op.amount;
      kind = 'spend';
      break;
    }
    case 'reserve': {
      const b = entity(s.reserves, op.reserveId);
      b.balance = op.amount;
      break;
    }
    case 'addReserve': {
      if (!op.entityId || s.reserves.some((x) => x.id === op.entityId))
        throw Error('Invalid reserve identity.');
      s.reserves.push({
        id: op.entityId,
        name: String(op.name).slice(0, 80),
        balance: op.amount,
        due: op.due || s.end,
        kind: op.kind === 'essentials' ? 'essentials' : 'bill',
      });
      break;
    }
    case 'addBucket': {
      if (!op.entityId || s.buckets.some((x) => x.id === op.entityId))
        throw Error('Invalid bucket identity.');
      s.buckets.push({
        id: op.entityId,
        name: String(op.name).slice(0, 80),
        balance: 0,
        target: op.target,
      });
      break;
    }
    case 'addBill': {
      const rule = op.rule;
      if (
        !rule ||
        typeof rule.id !== 'string' ||
        !rule.id ||
        s.bills.some((b) => b.id === rule.id) ||
        typeof rule.name !== 'string' ||
        !rule.name.trim() ||
        rule.name.length > 80 ||
        !validDate(rule.firstDue) ||
        !['once', 'monthly'].includes(rule.frequency)
      )
        throw Error('Invalid bill details.');
      integer(rule.amount);
      if (!rule.amount) throw Error('Enter a bill amount above zero.');
      checkReminder(rule.reminderDays);
      s.bills.push({ ...rule });
      const added = addOccurrences(s, rule, s.cycleStart);
      const rough = s.reserves.find((r) => r.id === 'rough-bills');
      if (op.replaceEstimate && rough)
        rough.balance -= Math.min(
          rough.balance,
          added.reduce((sum, r) => sum + r.balance, 0),
        );
      break;
    }
    case 'billReminder':
      checkReminder(op.reminderDays);
      entity(s.bills, op.ruleId).reminderDays = op.reminderDays;
      break;
    case 'billDueDate': {
      const bill = entity(s.reserves, op.reserveId);
      if (
        !bill.ruleId ||
        !bill.balance ||
        !validDate(op.due) ||
        op.due < s.date ||
        op.due >= s.end
      )
        throw Error(
          'Choose an unpaid bill and a date from today to the day before payday.',
        );
      bill.due = op.due;
      break;
    }
    case 'cushion':
      s.cushion = op.amount;
      break;
    case 'reconcile':
      integer(op.adjustment, true);
      if (
        op.amount !== Math.abs(op.adjustment) ||
        typeof op.note !== 'string' ||
        op.note.length > 180 ||
        (op.adjustment && !op.note.trim())
      )
        throw Error('Enter a reason for the balance adjustment.');
      s.cash += op.adjustment;
      s.lastChecked = op.recordedAt;
      kind = op.adjustment >= 0 ? 'inflow' : 'plan';
      break;
    case 'recalculate':
      baseline(s, op.id);
      handled = true;
      break;
    case 'cycle': {
      if (!validDate(op.end) || op.end <= s.date || days(s.date, op.end) > 366)
        throw Error('Choose a future cycle end within one year.');
      s.end = op.end;
      s.cycleStart = s.date;
      for (const rule of s.bills) addOccurrences(s, rule, s.cycleStart);
      baseline(s, op.id);
      handled = true;
      break;
    }
    default:
      throw Error('This budget entry is unsupported.');
  }
  if (!handled) contribution(s, flex(s) - before, kind);
  integer(s.cash, true);
  integer(s.cushion);
  for (const b of [...s.reserves, ...s.buckets]) integer(b.balance);
  if (s.epoch && (s.epoch.X < 0 || s.epoch.D < 0))
    throw Error('The linked return exceeds the current pacing baseline.');
  const p = pacing(s);
  s.activity.push({ ...op, after: p });
}
function checkReminder(value: number | null) {
  if (value !== null && (!Number.isInteger(value) || value < 0 || value > 30))
    throw Error('Choose a reminder from 0 to 30 days before the bill.');
}

export function replay(
  book: Book,
  at = today(book.initial?.timezone),
  inserted?: Operation,
): Budget {
  if (
    book.version !== VERSION ||
    !book.initial ||
    !Array.isArray(book.operations) ||
    book.operations.length > 10000
  )
    throw Error('This budget journal is unsupported or at its entry limit.');
  const i = book.initial;
  const cycleStart = i.cycleStart ?? i.start;
  if (
    !validDate(i.start) ||
    !validDate(i.end) ||
    !validDate(cycleStart) ||
    cycleStart > i.start ||
    i.end <= i.start ||
    days(cycleStart, i.end) > 366 ||
    !validDate(at) ||
    at < i.start ||
    !CURRENCIES.includes(i.currency)
  )
    throw Error('Invalid budget dates or currency.');
  integer(i.cash);
  integer(i.cushion);
  if (!Array.isArray(i.reserves) || !Array.isArray(i.buckets))
    throw Error('Missing allocations.');
  const s: Ledger = {
    ...i,
    cycleStart: i.cycleStart ?? i.start,
    bills: [],
    lastChecked: null,
    epoch: null,
    cash: i.cash,
    cushion: i.cushion,
    reserves: clone(i.reserves),
    buckets: clone(i.buckets),
    currency: i.currency,
    timezone: i.timezone || 'Asia/Manila',
    date: i.start,
    end: i.end,
    expenses: [],
    activity: [],
  };
  const ids = new Set();
  for (const b of [...s.reserves, ...s.buckets]) {
    if (
      typeof b.id !== 'string' ||
      ids.has(b.id) ||
      typeof b.name !== 'string' ||
      b.name.length > 80
    )
      throw Error('Invalid allocation record.');
    ids.add(b.id);
    integer(b.balance);
  }
  baseline(s, 'opening');
  const undone = new Set(
    book.operations
      .filter((x) => x.type === 'undo' && x.date <= at)
      .filter((x) => x.type === 'undo')
      .map((x) => x.target),
  );
  const operations = [...book.operations].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  const advance = (date: string) => {
    const limit = date < s.end ? date : s.end;
    while (s.date < limit) {
      const W = pacing(s).A || 0;
      s.date = addDays(s.date, 1);
      baseline(s, 'day:' + s.date, W);
    }
    s.date = date;
  };
  const opIds = new Set();
  for (const op of operations) {
    if (!validDate(op.date) || op.date < i.start)
      throw Error('Operation date is before the opening balance.');
    if (opIds.has(op.id)) throw Error('Duplicate operation identity.');
    opIds.add(op.id);
    if (op.date > at) continue;
    if (op.type === 'undo' || undone.has(op.id)) continue;
    advance(op.date);
    try {
      apply(s, op);
    } catch (error) {
      if (inserted && op.date > inserted.date) {
        const label =
          ('note' in op && op.note) ||
          (op.type === 'expense' ? op.category : undefined);
        throw Error(
          `Review ${label ? `“${label}”` : 'the existing entry'} on ${op.date} before saving. ${(error as Error).message}`,
        );
      }
      throw error;
    }
  }
  advance(at);
  return {
    ...s,
    pace: pacing(s),
    pending: s.expenses.reduce(
      (a, e) => a + Math.max(0, e.owed - e.received - e.refunded),
      0,
    ),
  };
}
export function append(
  book: Book,
  operation: Operation,
  at = today(book.initial.timezone),
) {
  return post(book, operation, at).next;
}
export function post(book: Book, operation: Operation, at: string) {
  const next = book.operations.some((x) => x.id === operation.id)
    ? book
    : { ...book, operations: [...book.operations, clone(operation)] };
  const inserted =
    next !== book && operation.type === 'expense' && operation.date < at
      ? operation
      : undefined;
  return { next, after: replay(next, at, inserted) };
}
export function waitDate(current: Budget, flexibleCost: number) {
  if (flexibleCost > current.pace.F || current.pace.paused) return null;
  // No other activity is assumed. Carry the allowance forward one date at a time.
  const future = { ...current };
  while (future.date < future.end) {
    const { A } = pacing(future);
    if (flexibleCost <= (A ?? 0)) return future.date;
    future.date = addDays(future.date, 1);
    baseline(future, 'day:' + future.date, A ?? 0);
  }
  return null;
}
export function newBook({
  cash = 0,
  bills = 0,
  essentials = 0,
  savings = 0,
  cushion = 0,
  end = addDays(today(), 10),
  start = today(),
  cycleStart = start,
  timezone = 'Asia/Manila',
}: Partial<
  Pick<
    Opening,
    'cash' | 'cushion' | 'end' | 'start' | 'cycleStart' | 'timezone'
  >
> & { bills?: number; essentials?: number; savings?: number } = {}): Book {
  if (
    !validDate(start) ||
    !validDate(cycleStart) ||
    cycleStart > start ||
    !validDate(end) ||
    end <= start ||
    days(cycleStart, end) > 366
  )
    throw Error('Choose a future end date within one year.');
  for (const n of [cash, bills, essentials, savings, cushion]) integer(n);
  if (savings > cash)
    throw Error('Protected savings cannot exceed the money you entered.');
  return {
    version: VERSION,
    initial: {
      start,
      cycleStart,
      end,
      timezone,
      currency: 'PHP',
      cash,
      cushion,
      reserves: [
        {
          id: 'rough-bills',
          name: 'Upcoming bills',
          balance: bills,
          due: addDays(start, 3),
          kind: 'bill',
        },
        {
          id: 'essentials',
          name: 'Everyday essentials',
          balance: essentials,
          due: end,
          kind: 'essentials',
        },
      ],
      buckets: [
        {
          id: 'savings',
          name: 'Protected savings',
          balance: savings,
          target: savings,
        },
      ],
    },
    operations: [],
  };
}
