export const CURRENCIES = ['PHP'] as const;
export type Currency = (typeof CURRENCIES)[number];
export type DateKey = string;
export type Source = 'flexible' | `reserve:${string}` | `bucket:${string}`;
export type Frequency = 'once' | 'monthly';

export interface BillRule {
  id: string;
  name: string;
  amount: number;
  firstDue: DateKey;
  frequency: Frequency;
  reminderDays: number | null;
}

export interface Reserve {
  id: string;
  name: string;
  balance: number;
  due: DateKey;
  kind: 'bill' | 'essentials';
  ruleId?: string;
}

export interface Bucket {
  id: string;
  name: string;
  balance: number;
  target: number;
}

export interface FundingLine {
  type: 'flexible' | 'reserve' | 'bucket';
  id: string;
  amount: number;
  returned: number;
}

type ExpenseInput = {
  type: 'expense';
  amount: number;
  share?: number;
  source: Source;
  category: string;
  note: string;
};
export type Command =
  | ExpenseInput
  | { type: 'payBill'; reserveId: string; amount: number; note: string }
  | {
      type: 'return';
      amount: number;
      expenseId: string;
      returnKind: 'refund' | 'reimbursement';
    }
  | { type: 'income'; amount: number; note: string }
  | { type: 'reconcile'; amount: number; adjustment: number; note: string }
  | { type: 'allocate' | 'release' | 'sweep'; amount: number; bucketId: string }
  | { type: 'reserve'; amount: number; reserveId: string }
  | {
      type: 'addReserve';
      amount: number;
      entityId: string;
      name: string;
      due: DateKey;
      kind: 'bill' | 'essentials';
    }
  | { type: 'addBucket'; entityId: string; name: string; target: number }
  | { type: 'addBill'; rule: BillRule; replaceEstimate: boolean }
  | { type: 'billReminder'; ruleId: string; reminderDays: number | null }
  | { type: 'billDueDate'; reserveId: string; due: DateKey }
  | { type: 'cushion'; amount: number }
  | { type: 'recalculate' }
  | { type: 'cycle'; end: DateKey }
  | { type: 'undo'; target: string };

export type Operation = Command & {
  id: string;
  date: DateKey;
  recordedAt: string;
};
export type Expense = ExpenseInput &
  Pick<Operation, 'id' | 'date'> & {
    share: number;
    lines: FundingLine[];
    epoch?: string;
    received: number;
    refunded: number;
    owed: number;
  };
export interface Pace {
  F: number;
  A: number | null;
  Q: number | null;
  R: number;
  shortfall: number;
  paused?: boolean;
  base?: number;
  future?: number;
}
export interface Opening {
  start: DateKey;
  cycleStart?: DateKey;
  end: DateKey;
  cash: number;
  cushion: number;
  currency: Currency;
  timezone: string;
  reserves: Reserve[];
  buckets: Bucket[];
}
export interface Book {
  version: 1;
  initial: Opening;
  operations: Operation[];
  demo?: boolean;
}
export interface Ledger extends Opening {
  date: DateKey;
  cycleStart: DateKey;
  epoch: {
    id: string;
    K: number;
    W: number;
    P: number;
    D: number;
    X: number;
  } | null;
  expenses: Expense[];
  activity: (Operation & { after: Pace })[];
  bills: BillRule[];
  lastChecked: string | null;
}
export type Budget = Ledger & { pace: Pace; pending: number };
