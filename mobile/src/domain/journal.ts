import { addDays, days, money, post, validDate } from './engine.ts';
import type { Book, Budget, Operation } from './types.ts';

export function previewPosting(
  book: Book,
  current: Budget,
  operation: Operation,
) {
  if (!validDate(operation.date) || operation.date > current.date)
    throw Error('Choose a valid date through today.');
  if (operation.type === 'expense' && operation.date < current.cycleStart) {
    throw Error('Choose a date within the current payday cycle.');
  }
  if (operation.date < book.initial.start) {
    throw Error(
      'Use a date on or after your opening balance. Earlier payments may already be included in it.',
    );
  }
  const { next, after } = post(book, operation, current.date);
  if (operation.type === 'expense' && operation.date < current.date) {
    const previous = new Map(
      current.expenses.map((entry) => [entry.id, entry]),
    );
    for (const entry of after.expenses) {
      const before = previous.get(entry.id);
      if (!before) continue;
      const split = (lines: typeof entry.lines) =>
        lines.map(({ id, amount }) => [id, amount]);
      if (
        JSON.stringify(split(before.lines)) !==
        JSON.stringify(split(entry.lines))
      ) {
        throw Error(
          `This changes funding for “${entry.note || entry.category}” on ${entry.date}. Review that entry before saving.`,
        );
      }
    }
  }
  return {
    next,
    after,
    expense: after.expenses.find((entry) => entry.id === operation.id),
  };
}

export function spending(budget: Budget, period: 'week' | 'cycle') {
  const weekday = new Date(budget.date + 'T00:00:00Z').getUTCDay();
  const start =
    period === 'week'
      ? addDays(budget.date, -((weekday + 6) % 7))
      : budget.cycleStart;
  const end = period === 'week' ? addDays(start, 6) : budget.date;
  const totals = new Map<string, number>();
  for (const entry of budget.expenses) {
    if (entry.date < start || entry.date > end) continue;
    totals.set(
      entry.category,
      (totals.get(entry.category) ?? 0) + entry.share - entry.refunded,
    );
  }
  const categories = [...totals].sort((a, b) => b[1] - a[1]);
  return {
    start,
    end,
    categories,
    total: categories.reduce((sum, [, value]) => sum + value, 0),
  };
}

export function reportCsv(budget: Budget) {
  const quote = (value: string, index: number) =>
    '"' +
    (index < 4 && /^(?:\s*[=+\-@]|[\t\r\n])/.test(value) ? "'" : '') +
    value.replaceAll('"', '""') +
    '"';
  const names = new Map(budget.expenses.map((entry) => [entry.id, entry]));
  const rows = [
    [
      'Date',
      'Type',
      'Description',
      'Category',
      'Cash out PHP',
      'Cash in PHP',
      'Personal spending PHP',
    ],
  ];
  for (const entry of budget.activity) {
    if (entry.type === 'expense') {
      rows.push([
        entry.date,
        'Expense',
        entry.note,
        entry.category,
        (entry.amount / 100).toFixed(2),
        '',
        ((entry.share ?? entry.amount) / 100).toFixed(2),
      ]);
    } else if (entry.type === 'return') {
      const original = names.get(entry.expenseId);
      rows.push([
        entry.date,
        entry.returnKind,
        original?.note ?? '',
        original?.category ?? '',
        '',
        (entry.amount / 100).toFixed(2),
        entry.returnKind === 'refund' ? (-entry.amount / 100).toFixed(2) : '',
      ]);
    } else if (entry.type === 'income') {
      rows.push([
        entry.date,
        'Income',
        entry.note,
        '',
        '',
        (entry.amount / 100).toFixed(2),
        '',
      ]);
    } else if (entry.type === 'reconcile' && entry.adjustment !== 0) {
      const amount = (entry.amount / 100).toFixed(2);
      rows.push([
        entry.date,
        'Balance adjustment',
        entry.note,
        '',
        entry.adjustment < 0 ? amount : '',
        entry.adjustment > 0 ? amount : '',
        '',
      ]);
    }
  }
  return rows.map((row) => row.map(quote).join(',')).join('\r\n');
}

export function checkCalendar(start: string, end: string, now: string) {
  if (
    !validDate(start) ||
    !validDate(end) ||
    start > now ||
    end <= now ||
    days(start, end) > 366
  ) {
    throw Error(
      'Enter a cycle start through today and a future payday within one year of the start.',
    );
  }
}

export function allowance(budget: Budget) {
  return budget.pace.paused ? 'Paused' : money(budget.pace.A ?? 0);
}
