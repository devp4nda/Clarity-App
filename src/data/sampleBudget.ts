import { BudgetState, FundingSourceType, FundingSplitItem } from '../types/budget';

export const INITIAL_BUDGET_STATE: BudgetState = {
  availableToday: 880.0,
  flexibleMoneyLeft: 12580.0,
  essentialsReserveLeft: 2850.0,
  billsItemizedTotal: 7000.0,
  roughReserveInitialEstimate: 500.0,
  roughReserveItemizedSoFar: 0.0,
  roughReserveUnallocated: 500.0,
  recordedBalance: 22930.0,
  lastCheckedLabel: 'Today, 8:30 AM',
  cycleStartISO: '2026-11-08',
  todayISO: '2026-11-13',
  paydayISO: '2026-11-23',
  paydayLabel: 'Payday Nov 23',
  cycleStatus: 'active',
  shortfallAmount: 0,
  statusMessage: null,
  statusActionLabel: null,
  lastSavedConfirmation: null,
  monthlySavingsGoal: 6000.0,
  savedSoFarThisMonth: 2500.0,
  entries: [
    {
      id: 'tx-1',
      title: 'Coffee & pandesal',
      category: 'Food & Dining',
      dateISO: '2026-11-13',
      dateLabel: 'Today, Nov 13',
      weekId: 'this_week',
      type: 'expense',
      totalPaid: 145.0,
      personalShare: 145.0,
      fundingSplits: [
        { source: 'flexible', label: 'Flexible money', amount: 145.0 },
      ],
    },
    {
      id: 'tx-2',
      title: 'Shared group dinner (Manam)',
      category: 'Food & Dining',
      dateISO: '2026-11-12',
      dateLabel: 'Thu, Nov 12',
      weekId: 'this_week',
      type: 'shared',
      totalPaid: 1000.0,
      personalShare: 500.0,
      sharedNote: 'Full payment ₱1,000.00 · Personal share ₱500.00 counted in summaries',
      fundingSplits: [
        { source: 'flexible', label: 'Flexible money (your share)', amount: 500.0 },
      ],
    },
    {
      id: 'tx-3',
      title: 'Mercury Drug & Clinic',
      category: 'Essentials',
      dateISO: '2026-11-12',
      dateLabel: 'Thu, Nov 12',
      weekId: 'this_week',
      type: 'expense',
      totalPaid: 650.0,
      personalShare: 650.0,
      fundingSplits: [
        { source: 'essentials', label: 'Essentials', amount: 650.0 },
      ],
    },
    {
      id: 'tx-4',
      title: 'Uniqlo PH (Returned item refund)',
      category: 'Clothing',
      dateISO: '2026-11-11',
      dateLabel: 'Wed, Nov 11',
      weekId: 'this_week',
      type: 'refund',
      totalPaid: 590.0,
      personalShare: -590.0,
      refundOriginalWeekId: 'payday_weekend',
      refundOriginalPurchaseLabel:
        'Listed on Nov 11 receipt date · Credited to Nov 8 purchase week in summaries',
      fundingSplits: [
        { source: 'flexible', label: 'Returned to Flexible money', amount: 590.0 },
      ],
    },
    {
      id: 'tx-5',
      title: 'Beep Card MRT/Bus Reload',
      category: 'Transit',
      dateISO: '2026-11-10',
      dateLabel: 'Tue, Nov 10',
      weekId: 'this_week',
      type: 'expense',
      totalPaid: 300.0,
      personalShare: 300.0,
      fundingSplits: [
        { source: 'essentials', label: 'Essentials', amount: 300.0 },
      ],
    },
    {
      id: 'tx-6',
      title: 'Uniqlo PH (Work shirt)',
      category: 'Clothing',
      dateISO: '2026-11-08',
      dateLabel: 'Sun, Nov 8 (Payday)',
      weekId: 'payday_weekend',
      type: 'expense',
      totalPaid: 990.0,
      personalShare: 990.0,
      fundingSplits: [
        { source: 'flexible', label: 'Flexible money', amount: 990.0 },
      ],
    },
    {
      id: 'tx-7',
      title: 'Robinsons Supermarket',
      category: 'Essentials',
      dateISO: '2026-11-08',
      dateLabel: 'Sun, Nov 8 (Payday)',
      weekId: 'payday_weekend',
      type: 'expense',
      totalPaid: 1200.0,
      personalShare: 1200.0,
      fundingSplits: [
        { source: 'essentials', label: 'Essentials', amount: 1200.0 },
      ],
    },
  ],
  bills: [
    {
      id: 'bill-1',
      name: 'Meralco Electricity',
      dueDateISO: '2026-11-18',
      dueDateLabel: 'Due Nov 18',
      amount: 2800.0,
      reminderDaysBefore: 3,
      status: 'set_aside',
    },
    {
      id: 'bill-2',
      name: 'PLDT Home Fiber',
      dueDateISO: '2026-11-20',
      dueDateLabel: 'Due Nov 20',
      amount: 1900.0,
      reminderDaysBefore: 3,
      status: 'set_aside',
    },
    {
      id: 'bill-3',
      name: 'Maynilad Water',
      dueDateISO: '2026-11-21',
      dueDateLabel: 'Due Nov 21',
      amount: 800.0,
      reminderDaysBefore: 3,
      status: 'set_aside',
    },
    {
      id: 'bill-4',
      name: 'Condo Association Dues',
      dueDateISO: '2026-11-22',
      dueDateLabel: 'Due Nov 22',
      amount: 1500.0,
      reminderDaysBefore: 3,
      status: 'set_aside',
    },
  ],
};

export const POST_SAMPLE_PURCHASE_STATE: BudgetState = {
  ...INITIAL_BUDGET_STATE,
  availableToday: 730.0,
  flexibleMoneyLeft: 12430.0,
  essentialsReserveLeft: 0.0,
  billsItemizedTotal: 7000.0,
  roughReserveInitialEstimate: 500.0,
  roughReserveItemizedSoFar: 0.0,
  roughReserveUnallocated: 500.0,
  recordedBalance: 19930.0,
  lastSavedConfirmation: 'Sample expense saved.',
  entries: [
    {
      id: 'tx-sample-3000',
      title: 'Supermarket & weekly essentials',
      category: 'Essentials',
      dateISO: '2026-11-13',
      dateLabel: 'Today, Nov 13',
      weekId: 'this_week',
      type: 'expense',
      totalPaid: 3000.0,
      personalShare: 3000.0,
      fundingSplits: [
        { source: 'essentials', label: 'Essentials', amount: 2850.0 },
        { source: 'flexible', label: 'Flexible money', amount: 150.0 },
      ],
    },
    ...INITIAL_BUDGET_STATE.entries,
  ],
};

export const SHORTFALL_SAMPLE_STATE: BudgetState = {
  ...INITIAL_BUDGET_STATE,
  availableToday: 0.0,
  flexibleMoneyLeft: 11380.0,
  essentialsReserveLeft: 2850.0,
  recordedBalance: 21730.0,
  cycleStatus: 'shortfall',
  shortfallAmount: 320.0,
  statusMessage:
    'Today is ₱320.00 over your daily allowance after a ₱1,200.00 flexible purchase. Your protected bills (₱7,500.00) remain untouched, and tomorrow’s daily allowance will adjust to ₱812.00.',
  statusActionLabel: 'Rebalance from rough reserve',
  lastSavedConfirmation: 'Expense saved (₱320.00 over today’s allowance).',
};

export const PAUSED_CYCLE_SAMPLE_STATE: BudgetState = {
  ...INITIAL_BUDGET_STATE,
  availableToday: 0.0,
  flexibleMoneyLeft: 0.0,
  essentialsReserveLeft: 450.0,
  recordedBalance: 7950.0,
  cycleStatus: 'paused',
  shortfallAmount: 1420.0,
  statusMessage:
    'Daily allowance is paused because flexible spending exceeded money left until Nov 23 by ₱1,420.00. Bills set aside remain protected until you choose how to cover the difference.',
  statusActionLabel: 'Review reserve options',
  lastSavedConfirmation: 'Cycle paused — review funding options below.',
};

export interface PurchasePreviewResult {
  validAmount: boolean;
  effectiveSpend: number; // Personal share if shared, otherwise amount
  splits: FundingSplitItem[];
  fromEssentials: number;
  fromFlexible: number;
  fromBills: number;
  availableTodayAfter: number;
  flexibleAfter: number;
  billsAndEssentialsSetAsideAfter: number;
  isSplitFunded: boolean;
  hasDailyShortfall: boolean;
  dailyShortfallAmount: number;
  exceedsAllFlexible: boolean;
  replayConflict: {
    hasConflict: boolean;
    affectedEntryTitle: string;
    affectedEntryDate: string;
    affectedEntryAmount: number;
    shortfallOnAffected: number;
  } | null;
}

export function calculatePurchasePreview(
  state: BudgetState,
  rawAmount: number,
  fundingSource: FundingSourceType,
  isShared: boolean,
  personalShareRaw: number | null,
  dateISO: string
): PurchasePreviewResult {
  const amount = Number.isFinite(rawAmount) && rawAmount > 0 ? rawAmount : 0;
  const effectiveSpend =
    isShared && personalShareRaw !== null && personalShareRaw > 0 && personalShareRaw <= amount
      ? personalShareRaw
      : amount;

  const currentSetAside =
    state.essentialsReserveLeft + state.billsItemizedTotal + state.roughReserveUnallocated;

  if (effectiveSpend <= 0) {
    return {
      validAmount: false,
      effectiveSpend: 0,
      splits: [],
      fromEssentials: 0,
      fromFlexible: 0,
      fromBills: 0,
      availableTodayAfter: state.availableToday,
      flexibleAfter: state.flexibleMoneyLeft,
      billsAndEssentialsSetAsideAfter: currentSetAside,
      isSplitFunded: false,
      hasDailyShortfall: false,
      dailyShortfallAmount: 0,
      exceedsAllFlexible: false,
      replayConflict: null,
    };
  }

  let fromEssentials = 0;
  let fromFlexible = 0;
  let fromBills = 0;
  const splits: FundingSplitItem[] = [];

  if (fundingSource === 'essentials') {
    if (effectiveSpend <= state.essentialsReserveLeft) {
      fromEssentials = effectiveSpend;
      splits.push({ source: 'essentials', label: 'Essentials', amount: fromEssentials });
    } else {
      fromEssentials = state.essentialsReserveLeft;
      fromFlexible = effectiveSpend - fromEssentials;
      if (fromEssentials > 0) {
        splits.push({ source: 'essentials', label: 'Essentials', amount: fromEssentials });
      }
      if (fromFlexible > 0) {
        splits.push({ source: 'flexible', label: 'Flexible money', amount: fromFlexible });
      }
    }
  } else if (fundingSource === 'flexible') {
    fromFlexible = effectiveSpend;
    splits.push({ source: 'flexible', label: 'Flexible money', amount: fromFlexible });
  } else if (fundingSource === 'bills') {
    const availableBills = state.billsItemizedTotal + state.roughReserveUnallocated;
    if (effectiveSpend <= availableBills) {
      fromBills = effectiveSpend;
      splits.push({ source: 'bills', label: 'Bills & rough reserve', amount: fromBills });
    } else {
      fromBills = availableBills;
      fromFlexible = effectiveSpend - fromBills;
      if (fromBills > 0) {
        splits.push({ source: 'bills', label: 'Bills & rough reserve', amount: fromBills });
      }
      if (fromFlexible > 0) {
        splits.push({ source: 'flexible', label: 'Flexible money', amount: fromFlexible });
      }
    }
  }

  // Exact daily allowance impact:
  // Any flexible money used today comes directly out of today's available allowance first
  const rawAvailableAfter = state.availableToday - fromFlexible;
  const availableTodayAfter = Math.max(0, rawAvailableAfter);
  const hasDailyShortfall = rawAvailableAfter < 0;
  const dailyShortfallAmount = hasDailyShortfall ? Math.abs(rawAvailableAfter) : 0;

  const flexibleAfter = Math.max(0, state.flexibleMoneyLeft - fromFlexible);
  const exceedsAllFlexible = fromFlexible > state.flexibleMoneyLeft;

  const billsAndEssentialsSetAsideAfter = Math.max(
    0,
    currentSetAside - fromEssentials - fromBills
  );

  // Check if this is an earlier-date entry in the current cycle that causes a replay conflict
  let replayConflict: PurchasePreviewResult['replayConflict'] = null;
  if (
    dateISO < state.todayISO &&
    dateISO >= state.cycleStartISO &&
    fundingSource === 'essentials'
  ) {
    const essentialsRemainingBeforeNov12 = state.essentialsReserveLeft;
    if (effectiveSpend > essentialsRemainingBeforeNov12 - 650 && state.essentialsReserveLeft > 0) {
      const shortfallOnAffected = Math.min(
        650,
        Math.max(150, effectiveSpend - (essentialsRemainingBeforeNov12 - 650))
      );
      replayConflict = {
        hasConflict: true,
        affectedEntryTitle: 'Mercury Drug & Clinic',
        affectedEntryDate: 'Thu, Nov 12',
        affectedEntryAmount: 650.0,
        shortfallOnAffected,
      };
    }
  }

  return {
    validAmount: true,
    effectiveSpend,
    splits,
    fromEssentials,
    fromFlexible,
    fromBills,
    availableTodayAfter,
    flexibleAfter,
    billsAndEssentialsSetAsideAfter,
    isSplitFunded: splits.length > 1,
    hasDailyShortfall,
    dailyShortfallAmount,
    exceedsAllFlexible,
    replayConflict,
  };
}

export function formatPHP(amount: number, showSign = false): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (showSign && amount < 0) return `-₱${formatted}`;
  if (showSign && amount > 0) return `+₱${formatted}`;
  return `₱${formatted}`;
}
