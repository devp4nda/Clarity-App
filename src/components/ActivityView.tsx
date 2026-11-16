import React, { useState, useMemo } from 'react';
import { BudgetState, ExpenseEntry } from '../types/budget';
import { formatPHP } from '../data/sampleBudget';
import { triggerHaptic } from '../utils/haptics';
import { Plus, Calendar, ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import { CategoryIcon } from './CategoryIcon';

interface ActivityViewProps {
  budget: BudgetState;
  onOpenLogExpense: () => void;
}

type ActivityDatePreset =
  | 'this_week'
  | 'since_payday'
  | 'this_month'
  | 'last_month'
  | 'custom';

const HISTORICAL_ARCHIVE_ENTRIES: ExpenseEntry[] = [
  {
    id: 'hist-nov-6',
    title: 'GrabCar (Rainy commute)',
    category: 'Transit',
    dateISO: '2026-11-06',
    dateLabel: 'Fri, Nov 6',
    weekId: 'payday_weekend',
    type: 'expense',
    totalPaid: 340.0,
    personalShare: 340.0,
    fundingSplits: [
      { source: 'flexible', label: 'Flexible money', amount: 340.0 },
    ],
  },
  {
    id: 'hist-nov-4',
    title: 'SM Hypermarket Groceries',
    category: 'Essentials',
    dateISO: '2026-11-04',
    dateLabel: 'Wed, Nov 4',
    weekId: 'payday_weekend',
    type: 'expense',
    totalPaid: 1450.0,
    personalShare: 1450.0,
    fundingSplits: [
      { source: 'essentials', label: 'Essentials', amount: 1450.0 },
    ],
  },
  {
    id: 'hist-nov-1',
    title: 'Weekend family lunch (Shared)',
    category: 'Food & Dining',
    dateISO: '2026-11-01',
    dateLabel: 'Sun, Nov 1',
    weekId: 'payday_weekend',
    type: 'shared',
    totalPaid: 1600.0,
    personalShare: 800.0,
    sharedNote: 'Full ₱1,600.00 · Personal share ₱800.00 counted in summaries',
    fundingSplits: [
      { source: 'flexible', label: 'Flexible money (your share)', amount: 800.0 },
    ],
  },
  {
    id: 'hist-oct-28',
    title: 'Landers Superstore Restock',
    category: 'Essentials',
    dateISO: '2026-10-28',
    dateLabel: 'Wed, Oct 28',
    weekId: 'payday_weekend',
    type: 'expense',
    totalPaid: 2450.0,
    personalShare: 2450.0,
    fundingSplits: [
      { source: 'essentials', label: 'Essentials', amount: 2450.0 },
    ],
  },
  {
    id: 'hist-oct-24',
    title: 'Coffee Bean & Tea Leaf',
    category: 'Food & Dining',
    dateISO: '2026-10-24',
    dateLabel: 'Sat, Oct 24',
    weekId: 'payday_weekend',
    type: 'expense',
    totalPaid: 385.0,
    personalShare: 385.0,
    fundingSplits: [
      { source: 'flexible', label: 'Flexible money', amount: 385.0 },
    ],
  },
  {
    id: 'hist-oct-19',
    title: 'Beep Card & LRT Pass',
    category: 'Transit',
    dateISO: '2026-10-19',
    dateLabel: 'Mon, Oct 19',
    weekId: 'payday_weekend',
    type: 'expense',
    totalPaid: 500.0,
    personalShare: 500.0,
    fundingSplits: [
      { source: 'essentials', label: 'Essentials', amount: 500.0 },
    ],
  },
  {
    id: 'hist-oct-14',
    title: 'Zara PH (Office jacket)',
    category: 'Clothing',
    dateISO: '2026-10-14',
    dateLabel: 'Wed, Oct 14',
    weekId: 'payday_weekend',
    type: 'expense',
    totalPaid: 1890.0,
    personalShare: 1890.0,
    fundingSplits: [
      { source: 'flexible', label: 'Flexible money', amount: 1890.0 },
    ],
  },
];

const PRESET_METADATA: Record<
  ActivityDatePreset,
  {
    shortLabel: string;
    rangeLabel: string;
    startISO: string;
    endISO: string;
  }
> = {
  this_week: {
    shortLabel: 'This week (Nov 9–13)',
    rangeLabel: 'This week (Nov 9–13)',
    startISO: '2026-11-09',
    endISO: '2026-11-13',
  },
  since_payday: {
    shortLabel: 'Since payday (Nov 8–13)',
    rangeLabel: 'Since payday (Nov 8–13)',
    startISO: '2026-11-08',
    endISO: '2026-11-13',
  },
  this_month: {
    shortLabel: 'This month (Nov 2026)',
    rangeLabel: 'Nov 1–13, 2026',
    startISO: '2026-11-01',
    endISO: '2026-11-13',
  },
  last_month: {
    shortLabel: 'Last month (Oct 2026)',
    rangeLabel: 'Oct 1–31, 2026',
    startISO: '2026-10-01',
    endISO: '2026-10-31',
  },
  custom: {
    shortLabel: 'Custom date range',
    rangeLabel: 'Custom range',
    startISO: '2026-11-01',
    endISO: '2026-11-13',
  },
};

function formatISODateShort(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const m = parseInt(parts[1], 10);
  const d = parseInt(parts[2], 10);
  if (!Number.isFinite(m) || !Number.isFinite(d)) return iso;
  return `${monthNames[m - 1] || 'Nov'} ${d}`;
}

export const ActivityView: React.FC<ActivityViewProps> = ({
  budget,
  onOpenLogExpense,
}) => {
  const [period, setPeriod] = useState<ActivityDatePreset>('this_week');
  const [customStartISO, setCustomStartISO] = useState<string>('2026-11-01');
  const [customEndISO, setCustomEndISO] = useState<string>('2026-11-13');
  const [isDatePickerExpanded, setIsDatePickerExpanded] =
    useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const { activeStartISO, activeEndISO, activeRangeLabel } = useMemo(() => {
    if (period === 'custom') {
      const start =
        customStartISO <= customEndISO ? customStartISO : customEndISO;
      const end =
        customStartISO <= customEndISO ? customEndISO : customStartISO;
      return {
        activeStartISO: start,
        activeEndISO: end,
        activeRangeLabel: `${formatISODateShort(start)}–${formatISODateShort(
          end
        )}, 2026`,
      };
    }
    const meta = PRESET_METADATA[period];
    return {
      activeStartISO: meta.startISO,
      activeEndISO: meta.endISO,
      activeRangeLabel: meta.rangeLabel,
    };
  }, [period, customStartISO, customEndISO]);

  const allAvailableEntries = useMemo(() => {
    return [...budget.entries, ...HISTORICAL_ARCHIVE_ENTRIES];
  }, [budget.entries]);

  const displayedEntries = useMemo(() => {
    let baseList: ExpenseEntry[];
    if (period === 'this_week') {
      baseList = budget.entries.filter((entry) => entry.weekId === 'this_week');
    } else if (period === 'since_payday') {
      baseList = budget.entries;
    } else {
      baseList = allAvailableEntries.filter(
        (entry) =>
          entry.dateISO >= activeStartISO && entry.dateISO <= activeEndISO
      );
    }

    const trimmedQuery = searchQuery.trim().toLowerCase();
    if (!trimmedQuery) {
      return baseList;
    }

    return baseList.filter((entry) => {
      const searchableFields = [
        entry.title,
        entry.category,
        entry.dateLabel,
        entry.dateISO,
        formatISODateShort(entry.dateISO),
        entry.type,
        entry.sharedNote || '',
        entry.refundOriginalPurchaseLabel || '',
        String(entry.totalPaid),
        String(Math.abs(entry.personalShare)),
        ...entry.fundingSplits.map((s) => s.label),
      ]
        .join(' ')
        .toLowerCase();

      return searchableFields.includes(trimmedQuery);
    });
  }, [
    budget.entries,
    allAvailableEntries,
    period,
    activeStartISO,
    activeEndISO,
    searchQuery,
  ]);

  const groupedByDate = useMemo(() => {
    const groups: {
      dateISO: string;
      dateLabel: string;
      entries: ExpenseEntry[];
      dayPersonalTotal: number;
    }[] = [];

    for (const entry of displayedEntries) {
      let group = groups.find((g) => g.dateISO === entry.dateISO);
      if (!group) {
        group = {
          dateISO: entry.dateISO,
          dateLabel: entry.dateLabel,
          entries: [],
          dayPersonalTotal: 0,
        };
        groups.push(group);
      }
      group.entries.push(entry);
      if (entry.type !== 'refund' && entry.type !== 'bill_payment') {
        group.dayPersonalTotal += entry.personalShare;
      }
    }

    return groups.sort((a, b) => (a.dateISO < b.dateISO ? 1 : -1));
  }, [displayedEntries]);

  const summary = useMemo(() => {
    let total = 0;
    let flexibleSpent = 0;
    let reservesUsed = 0;
    const categoryMap: Record<string, number> = {
      Essentials: 0,
      'Food & Dining': 0,
      Transit: 0,
      Clothing: 0,
    };

    const sourceList =
      period === 'this_week' || period === 'since_payday'
        ? budget.entries
        : allAvailableEntries;

    for (const entry of sourceList) {
      if (entry.type === 'bill_payment') {
        continue;
      }

      if (entry.type === 'refund') {
        const creditDateISO =
          entry.refundOriginalWeekId === 'payday_weekend'
            ? '2026-11-08'
            : entry.dateISO;
        const includeRefundInSummary =
          period === 'this_week'
            ? entry.refundOriginalWeekId === 'this_week'
            : period === 'since_payday'
            ? true
            : creditDateISO >= activeStartISO && creditDateISO <= activeEndISO;

        if (includeRefundInSummary) {
          total += entry.personalShare;
          flexibleSpent += entry.personalShare;
          const cat = entry.category || 'Clothing';
          categoryMap[cat] = Math.max(
            0,
            (categoryMap[cat] || 0) + entry.personalShare
          );
        }
        continue;
      }

      const includeExpense =
        period === 'this_week'
          ? entry.weekId === 'this_week'
          : period === 'since_payday'
          ? true
          : entry.dateISO >= activeStartISO && entry.dateISO <= activeEndISO;

      if (includeExpense) {
        total += entry.personalShare;
        const cat = entry.category || 'Essentials';
        categoryMap[cat] = (categoryMap[cat] || 0) + entry.personalShare;

        for (const split of entry.fundingSplits) {
          if (split.source === 'flexible') {
            flexibleSpent += split.amount;
          } else {
            reservesUsed += split.amount;
          }
        }
      }
    }

    const cleanTotal = Math.max(0, total);
    const categories = Object.entries(categoryMap)
      .filter(([, amount]) => amount > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([name, amount]) => ({
        name,
        amount,
        sharePct: cleanTotal > 0 ? Math.round((amount / cleanTotal) * 100) : 0,
      }));

    return {
      total: cleanTotal,
      flexibleSpent: Math.max(0, flexibleSpent),
      reservesUsed: Math.max(0, reservesUsed),
      categories,
    };
  }, [budget.entries, allAvailableEntries, period, activeStartISO, activeEndISO]);

  const handleSelectPreset = (nextPreset: ActivityDatePreset) => {
    triggerHaptic('light');
    setPeriod(nextPreset);
    if (nextPreset === 'custom') {
      setIsDatePickerExpanded(true);
    } else {
      setCustomStartISO(PRESET_METADATA[nextPreset].startISO);
      setCustomEndISO(PRESET_METADATA[nextPreset].endISO);
    }
  };

  const renderEntryRow = (entry: ExpenseEntry) => {
    const isShared = entry.type === 'shared';
    const isRefund = entry.type === 'refund';
    const isBillPayment = entry.type === 'bill_payment';
    const isSplit = entry.fundingSplits.length > 1;

    return (
      <div
        key={entry.id}
        className="py-3 border-b border-[#E2ECF5] last:border-b-0 space-y-1.5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <CategoryIcon
              category={entry.category}
              entryType={entry.type}
              size="sm"
            />
            <div className="min-w-0">
              <h4 className="text-[14px] font-semibold text-[#0C1926] truncate leading-snug">
                {entry.title}
              </h4>
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#3B556E] mt-0.5">
                <span className="inline-flex items-center gap-1 font-medium text-[#1E3A5F]">
                  <CategoryIcon
                    category={entry.category}
                    size="xs"
                    withBadge={false}
                  />
                  <span>{entry.category}</span>
                </span>
                {isShared && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#0369A1]">Shared</span>
                  </>
                )}
                {isRefund && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#0284C7]">Refund</span>
                  </>
                )}
                {entry.isMissedEntry && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#0369A1] font-medium">
                      {entry.recordedOnLabel || 'Preview replay'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span
              className={`text-[14px] font-bold tabular-nums block ${
                isRefund ? 'text-[#0284C7]' : 'text-[#0C1926]'
              }`}
            >
              {isRefund
                ? `+${formatPHP(entry.totalPaid)}`
                : formatPHP(entry.personalShare)}
            </span>
            {!isSplit && !isRefund && entry.fundingSplits[0] && (
              <span className="text-[11px] text-[#3B556E] tabular-nums block mt-0.5">
                {isBillPayment
                  ? 'Bills reserve'
                  : entry.fundingSplits[0].label}
              </span>
            )}
          </div>
        </div>

        {/* Shared Purchase Detail Box */}
        {isShared && (
          <div className="mt-1.5 p-2.5 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] text-xs text-[#1E3A5F] flex items-center justify-between gap-2 tabular-nums">
            <span>Full payment: {formatPHP(entry.totalPaid)}</span>
            <span className="font-bold text-[#0C1926]">
              Personal share: {formatPHP(entry.personalShare)}
            </span>
          </div>
        )}

        {/* Split Funding Detail Box */}
        {isSplit && (
          <div className="mt-1.5 p-2.5 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] text-xs text-[#1E3A5F] space-y-1">
            {entry.fundingSplits.map((split, idx) => (
              <div
                key={`${entry.id}-split-${idx}`}
                className="flex items-center justify-between tabular-nums"
              >
                <span>From {split.label.toLowerCase()}</span>
                <span className="font-semibold">{formatPHP(split.amount)}</span>
              </div>
            ))}
          </div>
        )}

        {/* Personal Refund Detail Box */}
        {isRefund && (
          <div className="mt-1.5 p-2.5 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] text-[11px] text-[#1E3A5F]">
            Received {entry.dateLabel} · Credited to Nov 8 purchase week in summaries.
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="px-5 pt-4 pb-8 space-y-4">
      {/* Header + Quick Log CTA */}
      <div className="flex items-center justify-between gap-3 animate-surface-in">
        <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#0C1926]">
          Activity
        </h1>
        <button
          type="button"
          onClick={onOpenLogExpense}
          className="min-h-[40px] px-3.5 py-2 rounded-xl btn-primary-sky text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Log expense</span>
        </button>
      </div>

      {/* Date Range Picker Component */}
      <div className="space-y-2 animate-surface-in">
        <div
          role="tablist"
          aria-label="Activity summary period"
          className="grid grid-cols-2 p-1 bg-[#DCE8F5] rounded-xl gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={period === 'this_week'}
            onClick={() => {
              handleSelectPreset('this_week');
              setIsDatePickerExpanded(false);
            }}
            className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap truncate ${
              period === 'this_week'
                ? 'bg-white text-[#0C1926] shadow-xs'
                : 'text-[#2C445A] hover:text-[#0C1926]'
            }`}
          >
            This week (Nov 9–13)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={period === 'since_payday'}
            onClick={() => {
              handleSelectPreset('since_payday');
              setIsDatePickerExpanded(false);
            }}
            className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap truncate ${
              period === 'since_payday'
                ? 'bg-white text-[#0C1926] shadow-xs'
                : 'text-[#2C445A] hover:text-[#0C1926]'
            }`}
          >
            Since payday (Nov 8–13)
          </button>
        </div>

        {/* Monthly & Custom Date Range Bar */}
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <label htmlFor="activity-period-select" className="sr-only">
              Select monthly or custom date range
            </label>
            <select
              id="activity-period-select"
              value={period}
              onChange={(e) =>
                handleSelectPreset(e.target.value as ActivityDatePreset)
              }
              className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-[#BAE6FD] text-xs font-bold text-[#0C1926] focus:outline-none focus:border-[#0369A1]"
            >
              <option value="this_week">This week (Nov 9–13)</option>
              <option value="since_payday">Since payday (Nov 8–13)</option>
              <option value="this_month">This month (Nov 1–13)</option>
              <option value="last_month">Last month (Oct 2026)</option>
              <option value="custom">
                Custom ({formatISODateShort(activeStartISO)}–
                {formatISODateShort(activeEndISO)})
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setIsDatePickerExpanded((prev) => !prev);
            }}
            aria-expanded={isDatePickerExpanded}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
              isDatePickerExpanded || period === 'custom'
                ? 'btn-primary-sky text-white border-[#0369A1]'
                : 'btn-secondary-sky text-[#0369A1] border-[#BAE6FD]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Dates</span>
            {isDatePickerExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {isDatePickerExpanded && (
          <div
            role="region"
            aria-label="Custom and monthly date range picker"
            className="p-3.5 rounded-2xl surface-card border border-[#BAE6FD] space-y-3 animate-expand-in"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0C1926]">
                Date range
              </span>
              <span className="text-[11px] font-semibold text-[#0369A1] tabular-nums">
                {activeRangeLabel}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleSelectPreset('this_month')}
                className={`min-h-[36px] px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                  period === 'this_month'
                    ? 'btn-primary-sky text-white border-[#0369A1]'
                    : 'bg-[#F4F8FC] text-[#1E3A5F] border-[#D4E4F4] hover:bg-[#E0F2FE]'
                }`}
              >
                This month (Nov)
              </button>
              <button
                type="button"
                onClick={() => handleSelectPreset('last_month')}
                className={`min-h-[36px] px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                  period === 'last_month'
                    ? 'btn-primary-sky text-white border-[#0369A1]'
                    : 'bg-[#F4F8FC] text-[#1E3A5F] border-[#D4E4F4] hover:bg-[#E0F2FE]'
                }`}
              >
                Last month (Oct)
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#E2ECF5]">
              <div>
                <label
                  htmlFor="activity-start-date"
                  className="block text-[11px] font-semibold text-[#3B556E] mb-1"
                >
                  Start
                </label>
                <input
                  id="activity-start-date"
                  type="date"
                  min="2026-10-01"
                  max="2026-11-13"
                  value={customStartISO}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    triggerHaptic('light');
                    setPeriod('custom');
                    setCustomStartISO(e.target.value);
                  }}
                  className="w-full min-h-[36px] px-2.5 py-1 rounded-xl bg-[#F4F8FC] border border-[#D4E4F4] text-xs font-semibold text-[#0C1926] focus:outline-none focus:border-[#0369A1] tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="activity-end-date"
                  className="block text-[11px] font-semibold text-[#3B556E] mb-1"
                >
                  End
                </label>
                <input
                  id="activity-end-date"
                  type="date"
                  min="2026-10-01"
                  max="2026-11-13"
                  value={customEndISO}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    triggerHaptic('light');
                    setPeriod('custom');
                    setCustomEndISO(e.target.value);
                  }}
                  className="w-full min-h-[36px] px-2.5 py-1 rounded-xl bg-[#F4F8FC] border border-[#D4E4F4] text-xs font-semibold text-[#0C1926] focus:outline-none focus:border-[#0369A1] tabular-nums"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Personal Spending Summary Card */}
      <section
        aria-label="Personal spending summary and category breakdown"
        className="rounded-[22px] p-4 hero-sky-card border border-[#BAE6FD] space-y-3 animate-surface-delay-1"
      >
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-semibold text-[#1E3A5F]">
            Personal spending · {activeRangeLabel}
          </span>
          <span className="text-[11px] font-medium text-[#3B556E] whitespace-nowrap">
            Your share
          </span>
        </div>

        <div className="text-[34px] leading-tight font-bold text-[#0C1926] tabular-nums">
          {formatPHP(summary.total)}
        </div>

        {/* Exact Category Amounts + Labeled Comparison Bar */}
        <div className="pt-2.5 border-t border-[#93C5FD]/60 space-y-2">
          {summary.categories.length > 0 ? (
            <div className="space-y-2">
              {summary.categories.map((cat) => (
                <div key={cat.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0C1926] flex items-center gap-2">
                      <CategoryIcon category={cat.name} size="xs" />
                      <span>{cat.name}</span>
                    </span>
                    <span className="font-bold text-[#0C1926] tabular-nums">
                      {formatPHP(cat.amount)}{' '}
                      <span className="text-[11px] font-normal text-[#3B556E]">
                        ({cat.sharePct}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#BAE6FD] overflow-hidden">
                    <div
                      style={{ width: `${Math.max(4, cat.sharePct)}%` }}
                      className="h-full rounded-full bg-[#0284C7] transition-all duration-300 ease-out"
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#3B556E] py-1">
              No personal spending in this range.
            </p>
          )}
        </div>

        <div className="pt-2.5 border-t border-[#93C5FD]/60 grid grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-[#3B556E] block">Flexible used</span>
            <span className="font-bold text-[#0C1926] tabular-nums">
              {formatPHP(summary.flexibleSpent)}
            </span>
          </div>
          <div>
            <span className="text-[#3B556E] block">Essentials used</span>
            <span className="font-bold text-[#0C1926] tabular-nums">
              {formatPHP(summary.reservesUsed)}
            </span>
          </div>
        </div>
      </section>

      {/* Date-Grouped Transactions List + Search Bar */}
      <section
        aria-label="Date-grouped transactions"
        className="space-y-3 animate-surface-delay-2"
      >
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-bold text-[#0C1926]">
            Transactions ({activeRangeLabel})
          </h2>
          <span className="text-xs text-[#3B556E] tabular-nums">
            {displayedEntries.length}{' '}
            {displayedEntries.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {/* Transaction Search Bar */}
        <div className="space-y-2">
          <div className="relative flex items-center">
            <label htmlFor="activity-search-input" className="sr-only">
              Search transactions by keyword, category, or date
            </label>
            <Search
              className="w-4 h-4 text-[#0369A1] absolute left-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="activity-search-input"
              type="search"
              placeholder="Search keyword, category, or date..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[42px] pl-9 pr-9 py-2 rounded-xl bg-white border border-[#BAE6FD] text-xs font-medium text-[#0C1926] placeholder:text-[#4E6880] focus:outline-none focus:border-[#0369A1] shadow-2xs transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setSearchQuery('');
                }}
                aria-label="Clear search query"
                className="absolute right-2 min-h-[30px] min-w-[30px] rounded-lg flex items-center justify-center text-[#3B556E] hover:bg-[#E0F2FE] hover:text-[#0C1926] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { label: 'All', value: '' },
              { label: 'Essentials', value: 'Essentials' },
              { label: 'Food & Dining', value: 'Food & Dining' },
              { label: 'Transit', value: 'Transit' },
              { label: 'Clothing', value: 'Clothing' },
              { label: 'Nov 12', value: 'Nov 12' },
            ].map((chip) => {
              const isSelected =
                searchQuery.trim().toLowerCase() ===
                chip.value.trim().toLowerCase();
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setSearchQuery(isSelected && chip.value !== '' ? '' : chip.value);
                  }}
                  className={`min-h-[28px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all active:scale-[0.97] ${
                    isSelected
                      ? 'btn-primary-sky text-white border-[#0369A1]'
                      : 'bg-white text-[#1E3A5F] border-[#D4E4F4] hover:bg-[#F0F9FF]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {groupedByDate.length > 0 ? (
          <div className="space-y-3">
            {groupedByDate.map((group) => (
              <div
                key={group.dateISO}
                className="rounded-2xl surface-card border border-[#D4E4F4] px-4 py-3"
              >
                <div className="flex items-baseline justify-between pb-2 border-b border-[#E2ECF5]">
                  <h3 className="text-xs font-bold text-[#0369A1]">
                    {group.dateLabel}
                  </h3>
                  <span className="text-xs font-semibold text-[#3B556E] tabular-nums">
                    {group.dayPersonalTotal > 0
                      ? formatPHP(group.dayPersonalTotal)
                      : 'Refund receipt'}
                  </span>
                </div>

                <div className="divide-y divide-[#E2ECF5]">
                  {group.entries.map(renderEntryRow)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            role="status"
            aria-live="polite"
            className="rounded-2xl surface-card border border-[#BAE6FD] p-6 text-center space-y-2.5 animate-expand-in"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#E0F2FE] border border-[#BAE6FD] flex items-center justify-center mx-auto">
              <Search className="w-5 h-5 text-[#0369A1]" />
            </div>
            <p className="text-sm font-bold text-[#0C1926]">
              No results found
            </p>
            <p className="text-xs text-[#3B556E] max-w-[260px] mx-auto leading-relaxed">
              {searchQuery.trim()
                ? `No matches for "${searchQuery.trim()}" in ${activeRangeLabel}.`
                : `No transactions in ${activeRangeLabel}.`}
            </p>
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setSearchQuery('');
                }}
                className="min-h-[36px] px-3.5 py-1.5 rounded-xl btn-primary-sky text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear search</span>
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
