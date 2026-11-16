export type TabId = 'today' | 'activity' | 'trends' | 'plan';

export type FundingSourceType = 'essentials' | 'flexible' | 'bills';

export type CycleStatus = 'active' | 'shortfall' | 'paused';

export type ViewportPreset = 'default' | 'small' | 'large';

export interface FundingSplitItem {
  source: FundingSourceType;
  label: string;
  amount: number;
}

export interface ExpenseEntry {
  id: string;
  title: string;
  category: string;
  dateISO: string; // e.g., '2026-11-13'
  dateLabel: string; // e.g., 'Today, Nov 13'
  weekId: 'this_week' | 'payday_weekend'; // Nov 9-13 vs Nov 8
  type: 'expense' | 'shared' | 'refund' | 'bill_payment';
  totalPaid: number; // Full payment amount
  personalShare: number; // Personal spending amount (negative for refund in summary calc)
  fundingSplits: FundingSplitItem[];
  isMissedEntry?: boolean;
  recordedOnLabel?: string;
  sharedNote?: string;
  refundOriginalWeekId?: 'this_week' | 'payday_weekend';
  refundOriginalPurchaseLabel?: string;
}

export interface BillItem {
  id: string;
  name: string;
  dueDateISO: string;
  dueDateLabel: string;
  amount: number;
  reminderDaysBefore: number; // Default 3
  status: 'set_aside' | 'paid';
  paidDateLabel?: string;
  fromRoughReserve?: boolean;
}

export interface BudgetState {
  availableToday: number;
  flexibleMoneyLeft: number;
  essentialsReserveLeft: number;
  billsItemizedTotal: number; // Unpaid itemized bills still set aside
  roughReserveInitialEstimate: number; // 500.00 rough estimate
  roughReserveItemizedSoFar: number; // Amount moved from the 500.00 rough estimate into named bills
  roughReserveUnallocated: number; // Remaining unallocated from the 500.00 estimate (e.g., 400.00 after 100.00 internet bill)
  recordedBalance: number;
  lastCheckedLabel: string;
  cycleStartISO: string; // '2026-11-08'
  todayISO: string; // '2026-11-13'
  paydayISO: string; // '2026-11-23'
  paydayLabel: string; // 'Payday Nov 23'
  cycleStatus: CycleStatus;
  shortfallAmount: number;
  statusMessage: string | null;
  statusActionLabel: string | null;
  lastSavedConfirmation: string | null;
  monthlySavingsGoal: number;
  savedSoFarThisMonth: number;
  entries: ExpenseEntry[];
  bills: BillItem[];
}

export interface ReviewSettings {
  viewportPreset: ViewportPreset;
  largerText: boolean;
  reducedMotion: boolean;
  simulateKeyboard: boolean;
  showDesktopGuide: boolean;
}
