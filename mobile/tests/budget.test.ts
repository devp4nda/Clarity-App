import { test } from 'node:test';
import assert from 'node:assert/strict';
import { append, cents, newBook, replay, waitDate } from '../src/domain/engine.ts';
import { previewPosting, reportCsv, spending } from '../src/domain/journal.ts';
import { occurrences } from '../src/domain/bills.ts';
import type { Book, Command, Operation } from '../src/domain/types.ts';

const open = '2026-01-05';
const record = (id: string, command: Command, date = open): Operation => ({
  ...command,
  id,
  date,
  recordedAt: date + 'T12:30:00Z',
});
const expense = (
  amount: number,
  extras: Partial<Extract<Command, { type: 'expense' }>> = {},
): Command => ({
  type: 'expense',
  amount,
  source: 'flexible',
  category: 'Food',
  note: 'Lunch',
  ...extras,
});

test('protected overflow uses exactly the same funding and allowance when previewed and saved', () => {
  const book = newBook({
    start: open,
    end: '2026-01-10',
    cash: 725000,
    essentials: 285000,
  });
  const budget = replay(book, open);
  const op = record(
    'purchase',
    expense(300000, { source: 'reserve:essentials' }),
  );
  assert.equal(budget.pace.A, 88000);
  const preview = previewPosting(book, budget, op);
  assert.deepEqual(
    preview.expense?.lines.map((line) => line.amount),
    [285000, 15000],
  );
  assert.equal(preview.after.pace.A, 73000);
  assert.deepEqual(
    replay(JSON.parse(JSON.stringify(append(book, op, open))), open),
    preview.after,
  );
  assert.equal(book.operations.length, 0);
});

test('purchase timing uses available cents and stops before payday', () => {
  const budget = replay(newBook({ start: open, end: '2026-01-08', cash: cents('1,200.01') }), open);
  assert.equal(waitDate(budget, cents('800.00')), '2026-01-06');
  assert.equal(waitDate(budget, cents('1,200.02')), null);
  assert.throws(() => cents('1,20'), /amount/);
});

test('a matching balance check survives reopening and preserves the daily estimate', () => {
  const book = newBook({ start: open, end: '2026-01-10', cash: 30000 });
  const op = record('check', {
    type: 'reconcile',
    amount: 0,
    adjustment: 0,
    note: '',
  });
  const after = replay(
    JSON.parse(JSON.stringify(append(book, op, open))),
    open,
  );
  assert.equal(after.lastChecked, op.recordedAt);
  assert.equal(after.cash, 30000);
  assert.deepEqual(after.pace, replay(book, open).pace);
});

test('a missed expense replays a later recalculation and rejects changed funding', () => {
  const now = '2026-01-07';
  const book = newBook({
    start: open,
    cycleStart: '2026-01-01',
    end: '2026-01-15',
    cash: 30000,
    essentials: 5000,
  });
  const reset = record('reset', { type: 'recalculate' }, now);
  const missed = record('missed', expense(5000), '2026-01-06');
  const backdated = append(book, reset, now);
  const preview = previewPosting(backdated, replay(backdated, now), missed);
  assert.deepEqual(
    preview.after,
    replay(append(append(book, missed, now), reset, now), now),
  );
  assert.throws(
    () =>
      previewPosting(book, replay(book, now), {
        ...missed,
        date: '2026-01-04',
      }),
    /opening balance/,
  );
  const later = record(
    'later',
    expense(5000, { source: 'reserve:essentials', note: 'Groceries' }),
    now,
  );
  const withLater = append(book, later, now);
  const disputed = record(
    'disputed',
    expense(1000, { source: 'reserve:essentials' }),
    '2026-01-06',
  );
  assert.throws(
    () => previewPosting(withLater, replay(withLater, now), disputed),
    /Groceries/,
  );
});

test('named bills consume the estimate without double counting and exclude payday', () => {
  let book: Book = newBook({
    start: open,
    end: '2026-01-10',
    cash: 200000,
    bills: 50000,
  });
  book = append(
    book,
    record('name', {
      type: 'addBill',
      replaceEstimate: true,
      rule: {
        id: 'internet',
        name: 'Internet',
        amount: 10000,
        firstDue: '2026-01-09',
        frequency: 'monthly',
        reminderDays: 3,
      },
    }),
    open,
  );
  book = append(
    book,
    record('later', {
      type: 'addBill',
      replaceEstimate: false,
      rule: {
        id: 'water',
        name: 'Water',
        amount: 10000,
        firstDue: '2026-01-10',
        frequency: 'once',
        reminderDays: 3,
      },
    }),
    open,
  );
  const budget = replay(book, open);
  assert.equal(
    budget.reserves.find((reserve) => reserve.id === 'rough-bills')?.balance,
    40000,
  );
  assert.equal(
    budget.reserves
      .filter((reserve) => reserve.kind === 'bill')
      .reduce((sum, reserve) => sum + reserve.balance, 0),
    50000,
  );
  assert.equal(
    budget.reserves.some((reserve) => reserve.ruleId === 'water'),
    false,
  );
  const rescheduled = append(
    book,
    record('change', {
      type: 'billDueDate',
      reserveId: 'bill:internet:2026-01-09',
      due: '2026-01-08',
    }),
    open,
  );
  assert.equal(
    replay(rescheduled, open).reserves.find(
      (reserve) => reserve.ruleId === 'internet',
    )?.due,
    '2026-01-08',
  );
  assert.deepEqual(replay(rescheduled, open).pace, budget.pace);
  assert.equal(replay(rescheduled, open).bills[0].firstDue, '2026-01-09');
  const payment = record('pay', {
    type: 'payBill',
    reserveId: 'bill:internet:2026-01-09',
    amount: 10000,
    note: 'Internet',
  });
  const after = replay(append(book, payment, open), open);
  assert.equal(after.cash, 190000);
  assert.deepEqual(after.pace, budget.pace);
  assert.match(reportCsv(after), /"Internet","Bills","100.00"/);
  const newCycle = record(
    'cycle',
    { type: 'cycle', end: '2026-01-20' },
    '2026-01-10',
  );
  assert.equal(
    replay(append(book, newCycle, '2026-01-10'), '2026-01-10').reserves.find(
      (reserve) => reserve.ruleId === 'water',
    )?.balance,
    10000,
  );
});

test('monthly scheduling returns to the original day after short months', () => {
  assert.deepEqual(
    occurrences(
      {
        id: 'bill',
        name: 'Bill',
        amount: 10000,
        firstDue: '2026-01-31',
        frequency: 'monthly',
        reminderDays: 3,
      },
      open,
      '2026-04-01',
    ),
    ['2026-01-31', '2026-02-28', '2026-03-31'],
  );
});

test('personal spending uses the share and assigns a later refund to the original week', () => {
  let book = newBook({ start: open, end: '2026-01-25', cash: 300000 });
  const now = '2026-01-12';
  book = append(
    book,
    record('shared', expense(100000, { share: 50000, note: '=2+2' })),
    now,
  );
  book = append(book, record('personal', expense(30000)), now);
  book = append(
    book,
    record(
      'refund',
      {
        type: 'return',
        amount: 10000,
        expenseId: 'personal',
        returnKind: 'refund',
      },
      now,
    ),
    now,
  );
  const budget = replay(book, now);
  assert.equal(budget.cash, 180000);
  assert.equal(budget.pending, 50000);
  assert.equal(spending(budget, 'cycle').total, 70000);
  assert.equal(spending(budget, 'week').total, 0);
  assert.equal(
    spending({ ...budget, date: '2026-01-11' }, 'week').total,
    70000,
  );
  const csv = reportCsv(budget);
  assert.match(csv, /"'=2\+2","Food","1000.00","","500.00"/);
  assert.match(
    csv,
    /"2026-01-12","refund","Lunch","Food","","100.00","-100.00"/,
  );
});
