import React, { useState } from 'react';
import { BudgetState } from '../types/budget';
import { formatPHP } from '../data/sampleBudget';
import { triggerHaptic } from '../utils/haptics';
import {
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  PauseCircle,
  Info,
} from 'lucide-react';

interface TodayViewProps {
  budget: BudgetState;
  highlightAllowance: boolean;
  reducedMotion: boolean;
  onOpenLogExpense: () => void;
  onOpenCheckPurchase: () => void;
  onResolveShortfallAction: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  budget,
  highlightAllowance,
  reducedMotion,
  onOpenLogExpense,
  onOpenCheckPurchase,
  onResolveShortfallAction,
}) => {
  const [showCalculationBreakdown, setShowCalculationBreakdown] =
    useState(false);
  const [showReserveBreakdown, setShowReserveBreakdown] = useState(false);

  const totalProtectedMoney =
    budget.essentialsReserveLeft +
    budget.billsItemizedTotal +
    budget.roughReserveUnallocated;

  return (
    <div className="px-5 pt-4 pb-8 space-y-4">
      {/* Page Title */}
      <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#0C1926] animate-surface-in">
        Today
      </h1>

      {/* Primary Allowance Card — Available today, Next Payday, How this is calculated, Log expense, Check a purchase */}
      <section
        aria-label="Available today summary"
        className={`rounded-[24px] p-5 border animate-surface-in transition-all ${
          reducedMotion ? 'duration-0' : 'duration-[420ms]'
        } ${
          highlightAllowance
            ? 'bg-[#BAE6FD] border-[#38BDF8] shadow-[0_12px_28px_-6px_rgba(2,132,199,0.25)]'
            : budget.cycleStatus === 'paused'
            ? 'bg-[#DBEAFE] border-[#93C5FD]'
            : 'hero-sky-card border-[#BAE6FD]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[14px] font-semibold text-[#1E3A5F]">
            {budget.cycleStatus === 'paused'
              ? 'Available today · Paused'
              : 'Available today'}
          </span>
          <span className="px-2.5 py-0.5 rounded-lg bg-white/75 border border-[#BAE6FD] text-[12px] font-semibold text-[#0369A1] whitespace-nowrap">
            {budget.paydayLabel}
          </span>
        </div>

        {/* Amount + Visible "How this is calculated" Action Next to the Amount */}
        <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1.5">
          <div
            className="text-[40px] leading-[1.08] font-bold tracking-tight text-[#0C1926] tabular-nums"
            aria-live="polite"
          >
            {formatPHP(budget.availableToday)}
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setShowCalculationBreakdown((prev) => !prev);
            }}
            aria-expanded={showCalculationBreakdown}
            className="min-h-[34px] px-2.5 py-1 rounded-xl bg-white/70 border border-[#BAE6FD] text-xs font-semibold text-[#0369A1] hover:bg-white active:scale-[0.98] transition-all flex items-center gap-1 whitespace-nowrap"
          >
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>How this is calculated</span>
          </button>
        </div>

        <p className="mt-2 text-[13px] leading-snug text-[#2C445A]">
          Based on recorded balance, commitments, and purchases.
        </p>

        {/* Expandable Calculation Breakdown */}
        {showCalculationBreakdown && (
          <div
            role="region"
            aria-label="How Available today is calculated"
            className="mt-3.5 p-3.5 rounded-2xl bg-white/85 border border-[#BAE6FD] space-y-2 text-xs text-[#1E3A5F] animate-expand-in"
          >
            <div className="font-bold text-[#0C1926] flex items-center justify-between">
              <span>Allowance formula</span>
              <span className="text-[11px] font-medium text-[#3B556E]">
                Until {budget.paydayLabel}
              </span>
            </div>

            <div className="space-y-1.5 pt-0.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#2C445A]">1. Recorded balance</span>
                <span className="font-semibold text-[#0C1926] tabular-nums">
                  {formatPHP(budget.recordedBalance)}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#2C445A]">2. Protected money</span>
                <span className="font-semibold text-[#0C1926] tabular-nums">
                  −{formatPHP(totalProtectedMoney)}
                </span>
              </div>

              <div className="pl-3 text-[11px] text-[#3B556E] space-y-0.5 border-l-2 border-[#7DD3FC]">
                <div className="flex items-center justify-between tabular-nums">
                  <span>Essentials reserve</span>
                  <span>{formatPHP(budget.essentialsReserveLeft)}</span>
                </div>
                <div className="flex items-center justify-between tabular-nums">
                  <span>Bills &amp; rough estimate</span>
                  <span>
                    {formatPHP(
                      budget.billsItemizedTotal + budget.roughReserveUnallocated
                    )}
                  </span>
                </div>
              </div>

              <div className="flex items-baseline justify-between gap-2 pt-1 border-t border-[#D4E4F4]">
                <span className="font-medium text-[#1E3A5F]">
                  3. Flexible left until payday
                </span>
                <span className="font-bold text-[#0C1926] tabular-nums">
                  {formatPHP(budget.flexibleMoneyLeft)}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2 pt-1 border-t border-[#BAE6FD]">
                <span className="font-bold text-[#0369A1]">
                  4. Today’s allowance
                </span>
                <span className="font-bold text-[#0369A1] text-sm tabular-nums">
                  {formatPHP(budget.availableToday)}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-[#3B556E] leading-snug pt-0.5">
              Estimate depends on recorded money, commitments, and purchases.
            </p>
          </div>
        )}

        {/* Primary & Secondary Action Buttons */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onOpenLogExpense}
            className="min-h-[48px] px-3 py-2.5 rounded-[14px] btn-primary-sky text-white text-[14px] font-bold tracking-tight flex items-center justify-center whitespace-nowrap"
          >
            Log expense
          </button>
          <button
            type="button"
            onClick={onOpenCheckPurchase}
            className="min-h-[48px] px-3 py-2.5 rounded-[14px] btn-secondary-sky border border-[#93C5FD] text-[#0C1926] text-[14px] font-bold tracking-tight flex items-center justify-center whitespace-nowrap"
          >
            Check a purchase
          </button>
        </div>
      </section>

      {/* Post-save Written Confirmation */}
      {budget.lastSavedConfirmation && (
        <div
          role="status"
          aria-live="polite"
          className="px-3.5 py-2.5 rounded-2xl bg-white border border-[#BAE6FD] text-[13px] font-semibold text-[#0369A1] shadow-2xs animate-expand-in"
        >
          {budget.lastSavedConfirmation}
        </div>
      )}

      {/* Shortfall or Paused Cycle Notice */}
      {budget.cycleStatus !== 'active' && budget.statusMessage && (
        <div
          role="region"
          aria-label="Budget status notice"
          className="rounded-2xl p-4 border bg-[#DBEAFE] border-[#93C5FD] text-[#0C1926] space-y-3 animate-expand-in"
        >
          <div className="flex items-start gap-2.5">
            {budget.cycleStatus === 'paused' ? (
              <PauseCircle className="w-5 h-5 shrink-0 mt-0.5 text-[#0369A1]" />
            ) : (
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#0284C7]" />
            )}
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-[#0C1926]">
                {budget.cycleStatus === 'paused'
                  ? 'Daily allowance paused'
                  : `Over today’s allowance · ${formatPHP(budget.shortfallAmount)}`}
              </h2>
              <p className="text-xs leading-relaxed text-[#1E3A5F]">
                {budget.statusMessage}
              </p>
            </div>
          </div>
          {budget.statusActionLabel && (
            <button
              type="button"
              onClick={onResolveShortfallAction}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-[#93C5FD] text-xs font-bold text-[#0369A1] hover:bg-[#F0F9FF] active:scale-[0.98] transition-all"
            >
              {budget.statusActionLabel}
            </button>
          )}
        </div>
      )}

      {/* Until Payday Section */}
      <section
        aria-label="Until payday breakdown"
        className="surface-card rounded-[22px] border border-[#D4E4F4] p-4 animate-surface-delay-1"
      >
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-[16px] font-bold text-[#0C1926]">Until payday</h2>
          <span className="text-xs text-[#3B556E]">{budget.paydayLabel}</span>
        </div>

        <div className="divide-y divide-[#E2ECF5]">
          {/* Row 1: Flexible money left */}
          <div className="py-3 flex items-baseline justify-between gap-4">
            <span className="text-[14px] font-medium text-[#2C445A]">
              Flexible money left
            </span>
            <span className="text-[16px] font-bold text-[#0C1926] tabular-nums">
              {formatPHP(budget.flexibleMoneyLeft)}
            </span>
          </div>

          {/* Row 2: Bills & essentials set aside */}
          <div className="pt-3 pb-0.5">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setShowReserveBreakdown((prev) => !prev);
              }}
              className="w-full flex items-baseline justify-between gap-4 text-left group"
              aria-expanded={showReserveBreakdown}
            >
              <span className="text-[14px] font-medium text-[#2C445A] flex items-center gap-1.5 group-hover:text-[#0C1926] transition-colors">
                <span>Bills &amp; essentials set aside</span>
                {showReserveBreakdown ? (
                  <ChevronUp className="w-4 h-4 text-[#0369A1] translate-y-0.5" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#0369A1] translate-y-0.5" />
                )}
              </span>
              <span className="text-[16px] font-bold text-[#0C1926] tabular-nums">
                {formatPHP(totalProtectedMoney)}
              </span>
            </button>

            {showReserveBreakdown && (
              <div className="mt-2.5 pt-2.5 border-t border-[#E2ECF5] space-y-1.5 text-xs text-[#3B556E] animate-expand-in">
                <div className="flex items-center justify-between">
                  <span>Essentials set aside</span>
                  <span className="font-semibold text-[#0C1926] tabular-nums">
                    {formatPHP(budget.essentialsReserveLeft)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Itemized bills</span>
                  <span className="font-semibold text-[#0C1926] tabular-nums">
                    {formatPHP(budget.billsItemizedTotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Unallocated rough estimate</span>
                  <span className="font-semibold text-[#0C1926] tabular-nums">
                    {formatPHP(budget.roughReserveUnallocated)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
