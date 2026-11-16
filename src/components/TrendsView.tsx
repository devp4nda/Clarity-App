import React, { useState, useMemo, useEffect } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { BudgetState } from '../types/budget';
import { formatPHP } from '../data/sampleBudget';
import { CategoryIcon } from './CategoryIcon';
import { triggerHaptic } from '../utils/haptics';

interface TrendsViewProps {
  budget: BudgetState;
  reducedMotion: boolean;
}

type ComparisonBaseline = 'this_month' | 'last_month' | 'past_3_months';
type WindowRange = 'cycle_days' | 'mtd_13' | 'full_month' | 'custom';
type SpendCategoryFilter = 'all' | 'flexible' | 'essentials';

interface HistoricalDayRecord {
  day: number;
  novBaselineBeforeCycle: { flexible: number; essentials: number };
  this_month_target: { flexible: number; essentials: number };
  last_month: { flexible: number; essentials: number };
  past_3_months: { flexible: number; essentials: number };
}

// Realistic PHP daily spending aggregates for days 1..15 across Nov, This Month Target, Last Month (Oct), and Past 3 Months (Aug–Oct)
const HISTORICAL_DAILY_BASELINES: HistoricalDayRecord[] = [
  {
    day: 1,
    novBaselineBeforeCycle: { flexible: 420, essentials: 850 },
    this_month_target: { flexible: 880, essentials: 600 },
    last_month: { flexible: 510, essentials: 920 },
    past_3_months: { flexible: 460, essentials: 840 },
  },
  {
    day: 2,
    novBaselineBeforeCycle: { flexible: 310, essentials: 240 },
    this_month_target: { flexible: 880, essentials: 250 },
    last_month: { flexible: 380, essentials: 300 },
    past_3_months: { flexible: 395, essentials: 275 },
  },
  {
    day: 3,
    novBaselineBeforeCycle: { flexible: 280, essentials: 0 },
    this_month_target: { flexible: 880, essentials: 150 },
    last_month: { flexible: 340, essentials: 180 },
    past_3_months: { flexible: 320, essentials: 140 },
  },
  {
    day: 4,
    novBaselineBeforeCycle: { flexible: 520, essentials: 350 },
    this_month_target: { flexible: 880, essentials: 300 },
    last_month: { flexible: 610, essentials: 420 },
    past_3_months: { flexible: 550, essentials: 365 },
  },
  {
    day: 5,
    novBaselineBeforeCycle: { flexible: 290, essentials: 180 },
    this_month_target: { flexible: 880, essentials: 200 },
    last_month: { flexible: 430, essentials: 250 },
    past_3_months: { flexible: 385, essentials: 215 },
  },
  {
    day: 6,
    novBaselineBeforeCycle: { flexible: 640, essentials: 0 },
    this_month_target: { flexible: 880, essentials: 150 },
    last_month: { flexible: 790, essentials: 190 },
    past_3_months: { flexible: 740, essentials: 150 },
  },
  {
    day: 7,
    novBaselineBeforeCycle: { flexible: 480, essentials: 410 },
    this_month_target: { flexible: 880, essentials: 400 },
    last_month: { flexible: 540, essentials: 490 },
    past_3_months: { flexible: 520, essentials: 465 },
  },
  {
    day: 8, // Payday start
    novBaselineBeforeCycle: { flexible: 0, essentials: 0 },
    this_month_target: { flexible: 880, essentials: 950 },
    last_month: { flexible: 620, essentials: 1350 },
    past_3_months: { flexible: 590, essentials: 1210 },
  },
  {
    day: 9,
    novBaselineBeforeCycle: { flexible: 260, essentials: 190 },
    this_month_target: { flexible: 880, essentials: 250 },
    last_month: { flexible: 410, essentials: 280 },
    past_3_months: { flexible: 390, essentials: 245 },
  },
  {
    day: 10,
    novBaselineBeforeCycle: { flexible: 180, essentials: 0 },
    this_month_target: { flexible: 880, essentials: 300 },
    last_month: { flexible: 350, essentials: 420 },
    past_3_months: { flexible: 335, essentials: 385 },
  },
  {
    day: 11,
    novBaselineBeforeCycle: { flexible: 220, essentials: 150 },
    this_month_target: { flexible: 880, essentials: 250 },
    last_month: { flexible: 480, essentials: 310 },
    past_3_months: { flexible: 440, essentials: 290 },
  },
  {
    day: 12,
    novBaselineBeforeCycle: { flexible: 0, essentials: 0 },
    this_month_target: { flexible: 880, essentials: 450 },
    last_month: { flexible: 720, essentials: 540 },
    past_3_months: { flexible: 675, essentials: 505 },
  },
  {
    day: 13, // Today (Nov 13)
    novBaselineBeforeCycle: { flexible: 0, essentials: 0 },
    this_month_target: { flexible: 880, essentials: 950 },
    last_month: { flexible: 590, essentials: 1650 },
    past_3_months: { flexible: 560, essentials: 1510 },
  },
  {
    day: 14,
    novBaselineBeforeCycle: { flexible: 0, essentials: 0 },
    this_month_target: { flexible: 880, essentials: 300 },
    last_month: { flexible: 680, essentials: 390 },
    past_3_months: { flexible: 645, essentials: 365 },
  },
  {
    day: 15,
    novBaselineBeforeCycle: { flexible: 0, essentials: 0 },
    this_month_target: { flexible: 880, essentials: 600 },
    last_month: { flexible: 520, essentials: 890 },
    past_3_months: { flexible: 505, essentials: 820 },
  },
];

const COMPARISON_LABELS: Record<ComparisonBaseline, string> = {
  this_month: 'This Month (Target)',
  last_month: 'Last Month (Oct)',
  past_3_months: 'Past 3 Months',
};

const COMPARISON_SHORT_LABELS: Record<ComparisonBaseline, string> = {
  this_month: 'This Month',
  last_month: 'Last Month',
  past_3_months: 'Past 3 Months',
};

export const TrendsView: React.FC<TrendsViewProps> = ({
  budget,
  reducedMotion,
}) => {
  const [comparison, setComparison] = useState<ComparisonBaseline>('last_month');
  const [windowRange, setWindowRange] = useState<WindowRange>('cycle_days');
  const [categoryFilter, setCategoryFilter] =
    useState<SpendCategoryFilter>('all');
  const [showDatePicker, setShowDatePicker] = useState<boolean>(false);
  const [customStartDay, setCustomStartDay] = useState<number>(8);
  const [customEndDay, setCustomEndDay] = useState<number>(13);
  const [chartEntered, setChartEntered] = useState<boolean>(reducedMotion);

  const chartAnimationKey = `${windowRange}-${comparison}-${categoryFilter}-${customStartDay}-${customEndDay}`;

  // Trigger smooth entrance animation when Trends tab is selected, comparison view toggles, or date range changes
  useEffect(() => {
    if (reducedMotion) {
      setChartEntered(true);
      return;
    }
    setChartEntered(false);
    let nextFrameId = 0;
    const frameId = requestAnimationFrame(() => {
      nextFrameId = requestAnimationFrame(() => {
        setChartEntered(true);
      });
    });
    return () => {
      cancelAnimationFrame(frameId);
      cancelAnimationFrame(nextFrameId);
    };
  }, [chartAnimationKey, reducedMotion]);

  // Aggregate live November spending from `budget.entries` + pre-cycle Nov 1-7 baseline
  const dailyData = useMemo(() => {
    const novLiveMap = new Map<number, { flexible: number; essentials: number }>();

    for (const row of HISTORICAL_DAILY_BASELINES) {
      novLiveMap.set(row.day, {
        flexible: row.novBaselineBeforeCycle.flexible,
        essentials: row.novBaselineBeforeCycle.essentials,
      });
    }

    for (const entry of budget.entries) {
      const parts = entry.dateISO.split('-');
      const dayNum = parseInt(parts[2], 10);
      if (!Number.isFinite(dayNum)) continue;

      if (entry.type === 'refund') {
        const targetDay =
          entry.refundOriginalWeekId === 'payday_weekend' ? 8 : dayNum;
        const curr = novLiveMap.get(targetDay) || { flexible: 0, essentials: 0 };
        curr.flexible = Math.max(0, curr.flexible + entry.personalShare);
        novLiveMap.set(targetDay, curr);
        continue;
      }

      const curr = novLiveMap.get(dayNum) || { flexible: 0, essentials: 0 };
      for (const split of entry.fundingSplits) {
        if (split.source === 'flexible') {
          curr.flexible += split.amount;
        } else {
          curr.essentials += split.amount;
        }
      }
      novLiveMap.set(dayNum, curr);
    }

    const extractMetric = (bucket: { flexible: number; essentials: number }) => {
      if (categoryFilter === 'flexible') return bucket.flexible;
      if (categoryFilter === 'essentials') return bucket.essentials;
      return bucket.flexible + bucket.essentials;
    };

    const allDays = HISTORICAL_DAILY_BASELINES.map((row) => {
      const isFutureInNov = row.day > 13;
      const novBucket = novLiveMap.get(row.day) || { flexible: 0, essentials: 0 };
      const compBucket =
        comparison === 'this_month'
          ? row.this_month_target
          : comparison === 'last_month'
          ? row.last_month
          : row.past_3_months;

      const currentVal = isFutureInNov ? 0 : extractMetric(novBucket);
      const previousVal = extractMetric(compBucket);

      const dayEntries = budget.entries.filter((e) => {
        const parts = e.dateISO.split('-');
        const dNum = parseInt(parts[2], 10);
        return dNum === row.day && e.type !== 'refund' && e.type !== 'bill_payment';
      });

      const primaryCategory =
        dayEntries[0]?.category ||
        (novBucket.essentials >= novBucket.flexible && novBucket.essentials > 0
          ? 'Essentials'
          : novBucket.flexible > 0
          ? 'Food & Dining'
          : 'Essentials');

      return {
        day: row.day,
        dayShort: `Nov ${row.day}`,
        dayAxisLabel:
          windowRange === 'cycle_days' ? `Nov ${row.day}` : `${row.day}`,
        currentMonth: Math.round(currentVal),
        previousMonth: Math.round(previousVal),
        novFlexible: Math.round(novBucket.flexible),
        novEssentials: Math.round(novBucket.essentials),
        primaryCategory,
        dayEntries,
        isToday: row.day === 13,
        isFutureInNov,
      };
    });

    if (windowRange === 'cycle_days') {
      return allDays.filter((d) => d.day >= 8 && d.day <= 13);
    }
    if (windowRange === 'mtd_13') {
      return allDays.filter((d) => d.day >= 1 && d.day <= 13);
    }
    if (windowRange === 'custom') {
      const start = Math.min(customStartDay, customEndDay);
      const end = Math.max(customStartDay, customEndDay);
      return allDays.filter((d) => d.day >= start && d.day <= end);
    }
    return allDays;
  }, [
    budget.entries,
    comparison,
    windowRange,
    categoryFilter,
    customStartDay,
    customEndDay,
  ]);

  const summaryStats = useMemo(() => {
    const activeElapsedDays = dailyData.filter((d) => !d.isFutureInNov);
    const count = Math.max(1, activeElapsedDays.length);

    const currentTotal = activeElapsedDays.reduce(
      (sum, d) => sum + d.currentMonth,
      0
    );
    const previousTotal = activeElapsedDays.reduce(
      (sum, d) => sum + d.previousMonth,
      0
    );

    const currentDailyAvg = currentTotal / count;
    const previousDailyAvg = previousTotal / count;
    const deltaTotal = currentTotal - previousTotal;
    const deltaPct =
      previousTotal > 0 ? Math.round((deltaTotal / previousTotal) * 100) : 0;

    return {
      currentTotal,
      previousTotal,
      currentDailyAvg,
      previousDailyAvg,
      deltaTotal,
      deltaPct,
      daysCount: count,
    };
  }, [dailyData]);

  const categoryTrends = useMemo(() => {
    const map: Record<string, { current: number; baseline: number }> = {
      Essentials: { current: 0, baseline: 1950 },
      'Food & Dining': { current: 0, baseline: 1420 },
      Clothing: { current: 0, baseline: 680 },
      Transit: { current: 0, baseline: 320 },
    };

    for (const entry of budget.entries) {
      if (entry.type === 'bill_payment') continue;
      const cat = entry.category || 'Essentials';
      if (!map[cat]) {
        map[cat] = { current: 0, baseline: 400 };
      }
      map[cat].current = Math.max(0, map[cat].current + entry.personalShare);
    }

    return Object.entries(map)
      .filter(([, vals]) => vals.current > 0 || vals.baseline > 0)
      .sort((a, b) => b[1].current - a[1].current)
      .map(([name, vals]) => ({
        name,
        current: vals.current,
        baseline:
          comparison === 'this_month'
            ? Math.round(vals.baseline * 0.95)
            : comparison === 'last_month'
            ? vals.baseline
            : Math.round(vals.baseline * 0.92),
      }));
  }, [budget.entries, comparison]);

  return (
    <div className="px-5 pt-5 pb-8 space-y-4">
      {/* Page Title & Quick Comparison Dropdown */}
      <div className="flex items-center justify-between gap-3 animate-surface-in">
        <div>
          <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#0C1926]">
            Trends
          </h1>
          <p className="text-xs text-[#3B556E] mt-0.5">
            Nov 2026 vs. {COMPARISON_SHORT_LABELS[comparison]}
          </p>
        </div>

        <div className="shrink-0">
          <label htmlFor="trends-header-period-select" className="sr-only">
            Bar chart comparison period
          </label>
          <select
            id="trends-header-period-select"
            value={comparison}
            onChange={(e) => {
              triggerHaptic('light');
              setComparison(e.target.value as ComparisonBaseline);
            }}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-[#BAE6FD] text-xs font-bold text-[#0C1926] focus:outline-none focus:border-[#0369A1] shadow-2xs"
          >
            <option value="this_month">This Month</option>
            <option value="last_month">Last Month</option>
            <option value="past_3_months">Past 3 Months</option>
          </select>
        </div>
      </div>

      {/* Period & Date Picker Controls */}
      <div className="space-y-2.5 animate-surface-delay-1">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="trends-comparison-select"
              className="block text-[11px] font-semibold text-[#3B556E] mb-1"
            >
              Compare against
            </label>
            <select
              id="trends-comparison-select"
              value={comparison}
              onChange={(e) => {
                triggerHaptic('light');
                setComparison(e.target.value as ComparisonBaseline);
              }}
              className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl bg-white border border-[#BAE6FD] text-xs font-semibold text-[#0C1926] focus:outline-none focus:border-[#0369A1]"
            >
              <option value="this_month">This Month (Target)</option>
              <option value="last_month">Last Month (Oct)</option>
              <option value="past_3_months">Past 3 Months</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="trends-funding-select"
              className="block text-[11px] font-semibold text-[#3B556E] mb-1"
            >
              Spending filter
            </label>
            <select
              id="trends-funding-select"
              value={categoryFilter}
              onChange={(e) => {
                triggerHaptic('light');
                setCategoryFilter(e.target.value as SpendCategoryFilter);
              }}
              className="w-full min-h-[40px] px-2.5 py-1.5 rounded-xl bg-white border border-[#BAE6FD] text-xs font-semibold text-[#0C1926] focus:outline-none focus:border-[#0369A1]"
            >
              <option value="all">All personal spend</option>
              <option value="flexible">Flexible only</option>
              <option value="essentials">Essentials only</option>
            </select>
          </div>
        </div>

        {/* Segmented Date Window */}
        <div
          role="tablist"
          aria-label="Daily chart date window"
          className="grid grid-cols-4 p-1 bg-[#DCE8F5] rounded-2xl gap-1"
        >
          {(
            [
              { id: 'cycle_days', label: 'Nov 8–13' },
              { id: 'mtd_13', label: 'Nov 1–13' },
              { id: 'full_month', label: 'Nov 1–15' },
              { id: 'custom', label: 'Pick dates' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={windowRange === tab.id}
              onClick={() => {
                triggerHaptic('light');
                setWindowRange(tab.id);
                if (tab.id === 'custom') {
                  setShowDatePicker((prev) => !prev);
                } else {
                  setShowDatePicker(false);
                }
              }}
              className={`min-h-[38px] px-1.5 py-1 rounded-xl text-[11px] font-bold transition-all whitespace-nowrap truncate ${
                windowRange === tab.id
                  ? 'bg-white text-[#0369A1] shadow-xs'
                  : 'text-[#2C445A] hover:text-[#0C1926]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Expandable Date Range Picker */}
        {(showDatePicker || windowRange === 'custom') && (
          <div className="p-3.5 rounded-2xl surface-card space-y-2.5 animate-expand-in">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#0C1926]">
                Nov {Math.min(customStartDay, customEndDay)} – Nov{' '}
                {Math.max(customStartDay, customEndDay)}
              </span>
              <span className="text-[11px] text-[#3B556E]">
                vs. {COMPARISON_SHORT_LABELS[comparison]}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="custom-start-day"
                  className="block text-[11px] font-medium text-[#3B556E] mb-1"
                >
                  Start
                </label>
                <select
                  id="custom-start-day"
                  value={customStartDay}
                  onChange={(e) => {
                    setWindowRange('custom');
                    setCustomStartDay(Number(e.target.value));
                  }}
                  className="w-full min-h-[38px] px-2.5 py-1 rounded-xl bg-[#F4F8FC] border border-[#D4E4F4] text-xs font-semibold text-[#0C1926]"
                >
                  {HISTORICAL_DAILY_BASELINES.map((d) => (
                    <option key={`start-${d.day}`} value={d.day}>
                      Nov {d.day}, 2026
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="custom-end-day"
                  className="block text-[11px] font-medium text-[#3B556E] mb-1"
                >
                  End
                </label>
                <select
                  id="custom-end-day"
                  value={customEndDay}
                  onChange={(e) => {
                    setWindowRange('custom');
                    setCustomEndDay(Number(e.target.value));
                  }}
                  className="w-full min-h-[38px] px-2.5 py-1 rounded-xl bg-[#F4F8FC] border border-[#D4E4F4] text-xs font-semibold text-[#0C1926]"
                >
                  {HISTORICAL_DAILY_BASELINES.map((d) => (
                    <option key={`end-${d.day}`} value={d.day}>
                      Nov {d.day}, 2026
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Daily Pace Hero Card */}
      <section
        aria-label="Daily spending comparison summary"
        className="rounded-[24px] p-4.5 hero-sky-card space-y-2.5 animate-surface-delay-1"
      >
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#0369A1]">
            Daily avg ({summaryStats.daysCount}d)
          </span>
          <span className="text-xs text-[#3B556E] tabular-nums whitespace-nowrap">
            vs. {COMPARISON_LABELS[comparison]}
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-3">
          <div className="text-[30px] leading-tight font-bold text-[#0C1926] tabular-nums">
            {formatPHP(summaryStats.currentDailyAvg)}
            <span className="text-xs font-medium text-[#3B556E] ml-1">
              / day
            </span>
          </div>
          <div className="text-right">
            <span className="text-xs font-bold text-[#0369A1] tabular-nums block">
              {summaryStats.deltaTotal <= 0
                ? `${formatPHP(Math.abs(summaryStats.deltaTotal))} lower`
                : `${formatPHP(summaryStats.deltaTotal)} higher`}
            </span>
            <span className="text-[11px] text-[#3B556E] tabular-nums">
              Prior avg: {formatPHP(summaryStats.previousDailyAvg)}/d
            </span>
          </div>
        </div>

        <div className="pt-2.5 border-t border-[#BAE6FD]/80 grid grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-[#3B556E] block">Nov 2026 total</span>
            <span className="font-bold text-[#0C1926] tabular-nums">
              {formatPHP(summaryStats.currentTotal)}
            </span>
          </div>
          <div>
            <span className="text-[#3B556E] block">
              {COMPARISON_SHORT_LABELS[comparison]} total
            </span>
            <span className="font-bold text-[#0C1926] tabular-nums">
              {formatPHP(summaryStats.previousTotal)}
            </span>
          </div>
        </div>
      </section>

      {/* Recharts BarChart Panel */}
      <section
        aria-label="Daily spending bar chart"
        className="rounded-[22px] p-4 surface-card space-y-3 animate-surface-delay-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#0C1926]">
            Daily spend (₱)
          </h2>

          <div className="flex items-center gap-3 text-xs text-[#2C445A]">
            <span className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-[3px] bg-[#0284C7] inline-block"
                aria-hidden="true"
              />
              <span className="font-semibold text-[#0C1926]">Nov 2026</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-[3px] bg-[#7DD3FC] inline-block"
                aria-hidden="true"
              />
              <span>{COMPARISON_SHORT_LABELS[comparison]}</span>
            </span>
          </div>
        </div>

        <div
          key={`chart-wrap-${chartAnimationKey}`}
          className={`h-[220px] w-full pt-1 ${
            reducedMotion
              ? 'opacity-100 translate-y-0 scale-100'
              : `animate-chart-entrance transition-all duration-[320ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  chartEntered
                    ? 'opacity-100 translate-y-0 scale-100'
                    : 'opacity-0 translate-y-2.5 scale-[0.985]'
                }`
          }`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              key={`barchart-${chartAnimationKey}`}
              data={dailyData}
              margin={{ top: 8, right: 4, left: -16, bottom: 2 }}
              barGap={2}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E2ECF5"
              />
              <XAxis
                dataKey="dayAxisLabel"
                tick={{ fill: '#3B556E', fontSize: 11 }}
                axisLine={{ stroke: '#D4E4F4' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#3B556E', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val: number) =>
                  val >= 1000 ? `₱${(val / 1000).toFixed(1)}k` : `₱${val}`
                }
              />
              <Tooltip
                cursor={{ fill: '#E0F2FE', opacity: 0.7 }}
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null;
                  const item = payload[0].payload;
                  return (
                    <div className="rounded-xl bg-white border border-[#BAE6FD] shadow-md p-2.5 text-xs space-y-1">
                      <div className="font-bold text-[#0C1926]">
                        {item.dayShort}
                        {item.isToday ? ' · Today' : ''}
                      </div>
                      <div className="flex items-center justify-between gap-4 text-[#0369A1] font-semibold tabular-nums">
                        <span>Nov 2026:</span>
                        <span>
                          {item.isFutureInNov
                            ? 'Upcoming'
                            : formatPHP(item.currentMonth)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4 text-[#3B556E] tabular-nums">
                        <span>{COMPARISON_SHORT_LABELS[comparison]}:</span>
                        <span>{formatPHP(item.previousMonth)}</span>
                      </div>
                    </div>
                  );
                }}
              />
              <Bar
                dataKey="currentMonth"
                name="Nov 2026"
                fill="#0284C7"
                radius={[4, 4, 0, 0]}
                isAnimationActive={!reducedMotion}
                animationBegin={reducedMotion ? 0 : 25}
                animationDuration={reducedMotion ? 0 : 340}
                animationEasing="ease-out"
              />
              <Bar
                dataKey="previousMonth"
                name={COMPARISON_LABELS[comparison]}
                fill="#7DD3FC"
                radius={[4, 4, 0, 0]}
                isAnimationActive={!reducedMotion}
                animationBegin={reducedMotion ? 0 : 75}
                animationDuration={reducedMotion ? 0 : 340}
                animationEasing="ease-out"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <p className="text-[11px] text-[#3B556E] leading-snug">
          Live updates when you log expenses. Shared purchases count your personal share.
        </p>
      </section>

      {/* Category Trends with Modern Category Icons */}
      <section
        aria-label="Category spending trends"
        className="rounded-[22px] p-4 surface-card space-y-3 animate-surface-delay-2"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-bold text-[#0C1926]">
            By category
          </h2>
          <span className="text-xs text-[#3B556E]">
            Since payday vs. {COMPARISON_SHORT_LABELS[comparison]}
          </span>
        </div>

        <div className="divide-y divide-[#E2ECF5]">
          {categoryTrends.map((cat) => {
            const diff = cat.current - cat.baseline;
            return (
              <div
                key={cat.name}
                className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CategoryIcon category={cat.name} size="sm" />
                  <div className="min-w-0">
                    <span className="font-semibold text-[#0C1926] block truncate">
                      {cat.name}
                    </span>
                    <span className="text-[11px] text-[#3B556E] tabular-nums block">
                      {COMPARISON_SHORT_LABELS[comparison]}: {formatPHP(cat.baseline)}
                    </span>
                  </div>
                </div>

                <div className="text-right tabular-nums shrink-0">
                  <span className="font-bold text-[#0C1926] text-sm block">
                    {formatPHP(cat.current)}
                  </span>
                  <span
                    className={`text-[11px] ${
                      diff <= 0 ? 'text-[#0284C7]' : 'text-[#0369A1] font-medium'
                    }`}
                  >
                    {diff <= 0
                      ? `${formatPHP(Math.abs(diff))} under`
                      : `${formatPHP(diff)} over`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Daily Breakdown List */}
      <section aria-label="Daily breakdown table" className="space-y-2 animate-surface-delay-2">
        <div className="flex items-baseline justify-between px-1">
          <h2 className="text-sm font-bold text-[#0C1926]">
            Daily breakdown
          </h2>
          <span className="text-xs text-[#3B556E]">
            Nov 2026 vs. {COMPARISON_SHORT_LABELS[comparison]}
          </span>
        </div>

        <div className="rounded-2xl surface-card divide-y divide-[#E2ECF5] overflow-hidden">
          {[...dailyData]
            .filter((d) => !d.isFutureInNov)
            .reverse()
            .map((row) => {
              const diff = row.currentMonth - row.previousMonth;
              return (
                <div
                  key={row.day}
                  className="p-3.5 flex items-start justify-between gap-3 text-xs hover:bg-[#F8FBFF] transition-colors"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <CategoryIcon category={row.primaryCategory} size="sm" />
                    <div className="min-w-0">
                      <span className="font-semibold text-[#0C1926] block">
                        Nov {row.day}
                        {row.isToday ? ' · Today' : row.day === 8 ? ' · Payday' : ''}
                      </span>
                      <span className="block text-[11px] text-[#3B556E] tabular-nums">
                        {COMPARISON_SHORT_LABELS[comparison]}: {formatPHP(row.previousMonth)}
                      </span>
                      {row.dayEntries && row.dayEntries.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          {row.dayEntries.map((entry) => (
                            <span
                              key={entry.id}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F0F9FF] border border-[#BAE6FD] text-[11px] text-[#1E3A5F] max-w-full truncate"
                            >
                              <CategoryIcon
                                category={entry.category}
                                size="xs"
                                withBadge={false}
                              />
                              <span className="truncate">{entry.title}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-right tabular-nums shrink-0">
                    <span className="font-bold text-[#0C1926] text-sm block">
                      {formatPHP(row.currentMonth)}
                    </span>
                    <span
                      className={`text-[11px] ${
                        diff <= 0 ? 'text-[#0284C7]' : 'text-[#0369A1] font-medium'
                      }`}
                    >
                      {diff === 0
                        ? 'Same'
                        : diff < 0
                        ? `${formatPHP(Math.abs(diff))} less`
                        : `${formatPHP(diff)} more`}
                    </span>
                  </div>
                </div>
              );
            })}
        </div>
      </section>
    </div>
  );
};
