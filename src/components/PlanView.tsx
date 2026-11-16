import React, { useState } from 'react';
import { BillItem, BudgetState } from '../types/budget';
import { formatPHP } from '../data/sampleBudget';
import { triggerHaptic } from '../utils/haptics';
import {
  Bell,
  CheckCircle2,
  AlertCircle,
  Plus,
  ArrowRight,
  Check,
} from 'lucide-react';

interface PlanViewProps {
  budget: BudgetState;
  reducedMotion?: boolean;
  onConfirmBalanceMatch: () => void;
  onApplyNamedAdjustment: (newActualBalance: number, reason: string) => void;
  onOpenMissingExpenseFromBalanceCheck: () => void;
  onUpdateBillReminder: (billId: string, reminderDaysBefore: number) => void;
  onRecordBillPayment: (billId: string) => void;
  onItemizeRoughReserve: (newBill: BillItem, amountMoved: number) => void;
  onUpdateSavingsGoal: (newGoal: number) => void;
  onAllocateToSavings: (amountFromFlexible: number) => void;
}

const REMINDER_OPTIONS = [
  { value: 3, label: '3 days before' },
  { value: 5, label: '5 days before' },
  { value: 1, label: '1 day before' },
  { value: 0, label: 'On due date' },
];

const SAVINGS_GOAL_PRESETS = [4000, 6000, 8000, 10000];

export const PlanView: React.FC<PlanViewProps> = ({
  budget,
  reducedMotion = false,
  onConfirmBalanceMatch,
  onApplyNamedAdjustment,
  onOpenMissingExpenseFromBalanceCheck,
  onUpdateBillReminder,
  onRecordBillPayment,
  onItemizeRoughReserve,
  onUpdateSavingsGoal,
  onAllocateToSavings,
}) => {
  const [isCheckingBalance, setIsCheckingBalance] = useState(false);
  const [actualBalanceInput, setActualBalanceInput] = useState(
    String(budget.recordedBalance)
  );
  const [adjustmentName, setAdjustmentName] = useState(
    'ATM fee / unrecorded cash'
  );
  const [balanceFeedback, setBalanceFeedback] = useState<string | null>(null);

  // Rough reserve itemization state (Defaults to ₱100 Internet bill from ₱500 estimate)
  const [isItemizingReserve, setIsItemizingReserve] = useState(false);
  const [newBillName, setNewBillName] = useState('Internet bill');
  const [newBillDueLabel, setNewBillDueLabel] = useState('Due Nov 19');
  const [newBillAmountStr, setNewBillAmountStr] = useState('100');
  const [itemizeFeedback, setItemizeFeedback] = useState<string | null>(null);
  const [itemizeError, setItemizeError] = useState<string | null>(null);

  const [billFeedbackText, setBillFeedbackText] = useState<string | null>(null);

  // Monthly Savings Goal state
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [goalInputStr, setGoalInputStr] = useState(
    String(budget.monthlySavingsGoal)
  );
  const [savingsFeedback, setSavingsFeedback] = useState<string | null>(null);
  const [savingsError, setSavingsError] = useState<string | null>(null);

  const projectedFromRemainingBudget = Math.max(
    0,
    Math.round(Math.max(0, budget.flexibleMoneyLeft - 7920) * 0.5)
  );
  const totalProjectedTowardsGoal =
    budget.savedSoFarThisMonth + projectedFromRemainingBudget;
  const effectiveGoal = Math.max(1, budget.monthlySavingsGoal);
  const lockedProgressPct = Math.min(
    100,
    Math.round((budget.savedSoFarThisMonth / effectiveGoal) * 100)
  );
  const totalProgressPct = Math.min(
    100,
    Math.round((totalProjectedTowardsGoal / effectiveGoal) * 100)
  );
  const projectedSegmentPct = Math.max(0, totalProgressPct - lockedProgressPct);
  const remainingToGoal = Math.max(
    0,
    budget.monthlySavingsGoal - totalProjectedTowardsGoal
  );

  const parsedActual = parseFloat(actualBalanceInput.replace(/,/g, ''));
  const hasValidActual = Number.isFinite(parsedActual) && parsedActual >= 0;
  const balanceDelta = hasValidActual
    ? parsedActual - budget.recordedBalance
    : 0;
  const isBalanceExactMatch = hasValidActual && Math.abs(balanceDelta) < 0.01;

  const parsedItemizeAmount = parseFloat(newBillAmountStr.replace(/,/g, ''));
  const validItemizeAmount =
    Number.isFinite(parsedItemizeAmount) &&
    parsedItemizeAmount > 0 &&
    parsedItemizeAmount <= budget.roughReserveUnallocated;
  const previewAmountMoved = validItemizeAmount ? parsedItemizeAmount : 0;
  const previewRemainingUnallocated = Math.max(
    0,
    budget.roughReserveUnallocated - previewAmountMoved
  );
  const totalRoughEstimateSetAside =
    budget.roughReserveItemizedSoFar + budget.roughReserveUnallocated;

  const handleOpenBalanceCheck = () => {
    triggerHaptic('selection');
    setActualBalanceInput(String(budget.recordedBalance));
    setBalanceFeedback(null);
    setIsCheckingBalance((prev) => !prev);
  };

  const handleConfirmMatch = () => {
    onConfirmBalanceMatch();
    setIsCheckingBalance(false);
    setBalanceFeedback('Balance verified. No adjustments needed.');
  };

  const handleSaveNamedAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasValidActual) return;
    onApplyNamedAdjustment(
      parsedActual,
      adjustmentName.trim() || 'Named balance adjustment'
    );
    setIsCheckingBalance(false);
    setBalanceFeedback(
      `Saved adjustment ("${
        adjustmentName.trim() || 'Named balance adjustment'
      }") for ${formatPHP(balanceDelta, true)}.`
    );
  };

  const handleItemizeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setItemizeError(null);

    if (!newBillName.trim()) {
      triggerHaptic('warning');
      setItemizeError('Enter a bill name.');
      return;
    }

    if (!Number.isFinite(parsedItemizeAmount) || parsedItemizeAmount <= 0) {
      triggerHaptic('warning');
      setItemizeError('Enter an amount above ₱0.00.');
      return;
    }

    if (parsedItemizeAmount > budget.roughReserveUnallocated) {
      triggerHaptic('warning');
      setItemizeError(
        `Exceeds ${formatPHP(budget.roughReserveUnallocated)} unallocated.`
      );
    }

    if (parsedItemizeAmount > budget.roughReserveUnallocated) return;

    const createdBill: BillItem = {
      id: `bill-${Date.now()}`,
      name: newBillName.trim(),
      dueDateISO: '2026-11-19',
      dueDateLabel: newBillDueLabel,
      amount: parsedItemizeAmount,
      reminderDaysBefore: 3,
      status: 'set_aside',
      fromRoughReserve: true,
    };

    const remainingAfter = budget.roughReserveUnallocated - parsedItemizeAmount;
    const totalEstimateSetAside =
      budget.roughReserveItemizedSoFar +
      parsedItemizeAmount +
      remainingAfter;

    onItemizeRoughReserve(createdBill, parsedItemizeAmount);
    setIsItemizingReserve(false);
    setItemizeFeedback(
      `Itemized ${formatPHP(parsedItemizeAmount)} "${
        createdBill.name
      }": ${formatPHP(remainingAfter)} unallocated · ${formatPHP(
        totalEstimateSetAside
      )} total set aside.`
    );
    setNewBillName('Internet bill');
    setNewBillAmountStr('100');
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    setSavingsError(null);
    const parsedGoal = parseFloat(goalInputStr.replace(/,/g, ''));
    if (!Number.isFinite(parsedGoal) || parsedGoal <= 0) {
      triggerHaptic('warning');
      setSavingsError('Enter a goal greater than ₱0.00.');
      return;
    }
    onUpdateSavingsGoal(parsedGoal);
    setIsEditingGoal(false);
    setSavingsFeedback(`Monthly goal updated to ${formatPHP(parsedGoal)}.`);
  };

  const handleQuickPresetGoal = (presetAmount: number) => {
    setGoalInputStr(String(presetAmount));
    setSavingsError(null);
    onUpdateSavingsGoal(presetAmount);
    setSavingsFeedback(`Monthly goal set to ${formatPHP(presetAmount)}.`);
  };

  const handleLockSavingsFromFlexible = () => {
    if (budget.flexibleMoneyLeft < 500) return;
    onAllocateToSavings(500);
    setSavingsFeedback('Locked ₱500.00 from flexible money into savings.');
  };

  return (
    <div className="px-5 pt-5 pb-8 space-y-5">
      {/* Page Header */}
      <h1 className="text-[26px] leading-tight font-bold tracking-tight text-[#0C1926] animate-surface-in">
        Your plan
      </h1>

      {/* 1. Recorded Balance with Last Checked Next to It */}
      <section
        aria-label="Recorded balance and reconciliation"
        className="rounded-[24px] p-4.5 hero-sky-card space-y-3 animate-surface-in"
      >
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#0369A1]">
            Recorded balance
          </span>
          <span className="text-xs text-[#3B556E] whitespace-nowrap">
            Last checked: <strong className="text-[#0C1926]">{budget.lastCheckedLabel}</strong>
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="text-[32px] leading-tight font-bold text-[#0C1926] tabular-nums">
            {formatPHP(budget.recordedBalance)}
          </div>
          <button
            type="button"
            onClick={handleOpenBalanceCheck}
            className="min-h-[42px] px-4 py-2 rounded-xl btn-primary-sky text-xs font-bold whitespace-nowrap"
          >
            {isCheckingBalance ? 'Close' : 'Check balance'}
          </button>
        </div>

        <p className="text-xs text-[#2C445A] leading-snug">
          {formatPHP(budget.flexibleMoneyLeft)} flexible ·{' '}
          {formatPHP(
            budget.essentialsReserveLeft +
              budget.billsItemizedTotal +
              budget.roughReserveUnallocated
          )}{' '}
          protected until {budget.paydayLabel}.
        </p>

        {/* Interactive Balance Check Drawer */}
        {isCheckingBalance && (
          <div className="mt-3 pt-3 border-t border-[#BAE6FD]/80 space-y-3 animate-expand-in">
            <div className="flex items-center justify-between">
              <label
                htmlFor="actual-balance-input"
                className="text-xs font-semibold text-[#1E3A5F]"
              >
                Actual balance (₱)
              </label>
              <button
                type="button"
                onClick={() =>
                  setActualBalanceInput(String(budget.recordedBalance - 350))
                }
                className="text-[11px] font-semibold text-[#0369A1] underline underline-offset-2"
              >
                Test -₱350 diff
              </button>
            </div>

            <input
              id="actual-balance-input"
              type="text"
              inputMode="decimal"
              value={actualBalanceInput}
              onChange={(e) =>
                setActualBalanceInput(e.target.value.replace(/[^0-9.]/g, ''))
              }
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white border border-[#BAE6FD] text-base font-bold tabular-nums text-[#0C1926] focus:outline-none focus:border-[#0369A1]"
            />

            {isBalanceExactMatch ? (
              <div className="p-3 rounded-xl bg-white/95 border border-[#BAE6FD] space-y-2.5">
                <p className="text-xs text-[#1E3A5F]">
                  Matches recorded balance ({formatPHP(budget.recordedBalance)}).
                </p>
                <button
                  type="button"
                  onClick={handleConfirmMatch}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl btn-primary-sky text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm match</span>
                </button>
              </div>
            ) : hasValidActual ? (
              <form
                onSubmit={handleSaveNamedAdjustment}
                className="p-3 rounded-xl bg-[#DBEAFE] border border-[#93C5FD] text-[#0C1926] space-y-2.5"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#0369A1]" />
                  <div className="text-xs leading-snug text-[#1E3A5F]">
                    <strong className="text-[#0369A1]">Differs by {formatPHP(balanceDelta, true)}</strong>. Log a missing expense or save an adjustment.
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="adjustment-name-input"
                    className="block text-[11px] font-semibold mb-1"
                  >
                    Adjustment label
                  </label>
                  <input
                    id="adjustment-name-input"
                    type="text"
                    value={adjustmentName}
                    onChange={(e) => setAdjustmentName(e.target.value)}
                    className="w-full min-h-[38px] px-2.5 py-1.5 text-xs bg-white text-[#0C1926] border border-[#D4E4F4] rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onOpenMissingExpenseFromBalanceCheck}
                    className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-white border border-[#BAE6FD] text-[#0C1926] text-xs font-bold hover:bg-[#F0F9FF] whitespace-nowrap"
                  >
                    Log missing
                  </button>
                  <button
                    type="submit"
                    className="min-h-[40px] px-2.5 py-1.5 rounded-lg btn-primary-sky text-xs font-bold whitespace-nowrap"
                  >
                    Save adjustment
                  </button>
                </div>
              </form>
            ) : null}
          </div>
        )}

        {balanceFeedback && (
          <p
            role="status"
            className="text-xs font-medium text-[#0369A1] bg-white/90 p-2.5 rounded-xl border border-[#BAE6FD] animate-expand-in"
          >
            {balanceFeedback}
          </p>
        )}
      </section>

      {/* 2. Bills Before Payday */}
      <section aria-label="Bills before payday" className="space-y-2.5 animate-surface-delay-1">
        <div className="flex items-baseline justify-between gap-2 px-1">
          <div>
            <h2 className="text-base font-bold text-[#0C1926]">
              Bills before payday
            </h2>
            <p className="text-[11px] text-[#3B556E]">
              Default reminder: 3 days before (preview)
            </p>
          </div>
          <span className="text-sm font-bold text-[#0369A1] tabular-nums whitespace-nowrap">
            {formatPHP(budget.billsItemizedTotal)} set aside
          </span>
        </div>

        {billFeedbackText && (
          <p
            role="status"
            className="text-xs font-medium text-[#0369A1] bg-[#E0F2FE] px-3 py-2 rounded-xl border border-[#BAE6FD] animate-expand-in"
          >
            {billFeedbackText}
          </p>
        )}

        <div className="rounded-[22px] surface-card divide-y divide-[#E2ECF5] overflow-hidden">
          {budget.bills.map((bill) => {
            const isPaid = bill.status === 'paid';
            return (
              <div key={bill.id} className="p-4 space-y-2.5 hover:bg-[#F8FBFF] transition-colors">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-sm font-bold text-[#0C1926] block truncate">
                      {bill.name}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#3B556E] mt-0.5">
                      <span>{bill.dueDateLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          isPaid
                            ? 'font-bold text-[#0284C7]'
                            : 'font-semibold text-[#0369A1]'
                        }
                      >
                        {isPaid
                          ? `Paid (${bill.paidDateLabel || 'Today'})`
                          : 'Set aside'}
                      </span>
                      {bill.fromRoughReserve && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>From estimate</span>
                        </>
                      )}
                    </div>
                  </div>
                  <span className="text-sm font-bold text-[#0C1926] tabular-nums shrink-0">
                    {formatPHP(bill.amount)}
                  </span>
                </div>

                {/* Per-bill reminder control + Record payment action */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={`reminder-${bill.id}`}
                      className="text-xs text-[#2C445A] flex items-center gap-1"
                    >
                      <Bell className="w-3.5 h-3.5 text-[#0369A1]" />
                      <span>Remind:</span>
                    </label>
                    <select
                      id={`reminder-${bill.id}`}
                      value={bill.reminderDaysBefore}
                      disabled={isPaid}
                      onChange={(e) => {
                        const days = Number(e.target.value);
                        onUpdateBillReminder(bill.id, days);
                        const optLabel =
                          REMINDER_OPTIONS.find((o) => o.value === days)
                            ?.label || `${days} days before`;
                        setBillFeedbackText(
                          `Preview reminder for ${bill.name}: ${optLabel.toLowerCase()}.`
                        );
                      }}
                      className="min-h-[36px] px-2.5 py-1 rounded-xl bg-[#F4F8FC] border border-[#BAE6FD] text-xs font-semibold text-[#0C1926] disabled:opacity-50 focus:outline-none focus:border-[#0369A1]"
                    >
                      {REMINDER_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {!isPaid ? (
                    <button
                      type="button"
                      onClick={() => {
                        onRecordBillPayment(bill.id);
                        setBillFeedbackText(
                          `Marked ${bill.name} (${formatPHP(bill.amount)}) as Paid.`
                        );
                      }}
                      className="min-h-[36px] px-3 py-1 rounded-xl btn-secondary-sky text-xs font-bold text-[#0369A1] whitespace-nowrap"
                    >
                      Record payment
                    </button>
                  ) : (
                    <span className="min-h-[36px] px-2.5 py-1 flex items-center gap-1 text-xs font-bold text-[#0284C7]">
                      <Check className="w-3.5 h-3.5" />
                      <span>Paid</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Itemizing a Rough Reserve */}
      <section
        aria-label="Rough reserve itemization"
        className="rounded-[22px] p-4 surface-card space-y-3 animate-surface-delay-2"
      >
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#0C1926]">
              Rough bill estimate
            </h2>
            <p className="text-xs text-[#3B556E]">
              Itemize bills covered by your {formatPHP(budget.roughReserveInitialEstimate)} reserve
            </p>
          </div>
          <span className="text-sm font-bold text-[#0C1926] tabular-nums whitespace-nowrap">
            {formatPHP(totalRoughEstimateSetAside)} set aside
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-[#E2ECF5] divide-x divide-[#E2ECF5] text-xs">
          <div className="pr-1">
            <span className="text-[#3B556E] block text-[11px]">
              Itemized
            </span>
            <span className="font-bold text-[#0C1926] tabular-nums">
              {formatPHP(budget.roughReserveItemizedSoFar)}
            </span>
          </div>
          <div className="px-2">
            <span className="text-[#3B556E] block text-[11px]">
              Unallocated
            </span>
            <span className="font-bold text-[#0369A1] tabular-nums">
              {formatPHP(budget.roughReserveUnallocated)}
            </span>
          </div>
          <div className="pl-2">
            <span className="text-[#3B556E] block text-[11px]">
              Total set aside
            </span>
            <span className="font-bold text-[#0C1926] tabular-nums">
              {formatPHP(totalRoughEstimateSetAside)}
            </span>
          </div>
        </div>

        {itemizeFeedback && (
          <p
            role="status"
            className="text-xs font-medium text-[#0369A1] bg-[#E0F2FE] p-2.5 rounded-xl border border-[#BAE6FD] animate-expand-in"
          >
            {itemizeFeedback}
          </p>
        )}

        {!isItemizingReserve ? (
          <button
            type="button"
            disabled={budget.roughReserveUnallocated <= 0}
            onClick={() => {
              setIsItemizingReserve(true);
              setItemizeFeedback(null);
              setItemizeError(null);
              setNewBillName('Internet bill');
              setNewBillAmountStr(
                String(Math.min(100, budget.roughReserveUnallocated))
              );
            }}
            className="w-full min-h-[42px] px-4 py-2 rounded-xl btn-secondary-sky text-[#0C1926] text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Plus className="w-4 h-4 text-[#0369A1]" />
            <span>
              Itemize ₱100.00 internet bill from {formatPHP(budget.roughReserveUnallocated)} estimate
            </span>
          </button>
        ) : (
          <form
            onSubmit={handleItemizeSubmit}
            className="pt-2.5 border-t border-[#E2ECF5] space-y-3 animate-expand-in"
          >
            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2 sm:col-span-1">
                <label
                  htmlFor="new-bill-name"
                  className="block text-[11px] font-semibold text-[#3B556E] mb-1"
                >
                  Named bill
                </label>
                <input
                  id="new-bill-name"
                  type="text"
                  placeholder="Internet bill"
                  value={newBillName}
                  onChange={(e) => setNewBillName(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 py-1.5 text-xs text-[#0C1926] bg-[#F4F8FC] border border-[#D4E4F4] rounded-xl"
                />
              </div>
              <div>
                <label
                  htmlFor="new-bill-due"
                  className="block text-[11px] font-semibold text-[#3B556E] mb-1"
                >
                  Due date
                </label>
                <select
                  id="new-bill-due"
                  value={newBillDueLabel}
                  onChange={(e) => setNewBillDueLabel(e.target.value)}
                  className="w-full min-h-[40px] px-2.5 py-1.5 text-xs text-[#0C1926] bg-[#F4F8FC] border border-[#D4E4F4] rounded-xl"
                >
                  <option value="Due Nov 16">Due Nov 16</option>
                  <option value="Due Nov 19">Due Nov 19</option>
                  <option value="Due Nov 21">Due Nov 21</option>
                  <option value="Due Nov 22">Due Nov 22</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="new-bill-amount"
                className="block text-[11px] font-semibold text-[#3B556E] mb-1"
              >
                Amount from {formatPHP(budget.roughReserveUnallocated)} estimate (₱)
              </label>
              <input
                id="new-bill-amount"
                type="text"
                inputMode="decimal"
                placeholder="100.00"
                value={newBillAmountStr}
                onChange={(e) => {
                  setNewBillAmountStr(e.target.value.replace(/[^0-9.]/g, ''));
                  setItemizeError(null);
                }}
                className="w-full min-h-[40px] px-3 py-1.5 text-sm font-bold tabular-nums text-[#0C1926] bg-[#F4F8FC] border border-[#D4E4F4] rounded-xl"
              />
            </div>

            <div className="p-3 rounded-xl bg-[#E0F2FE]/80 border border-[#BAE6FD] text-xs space-y-1">
              <div className="flex items-center justify-between text-[#1E3A5F]">
                <span>
                  Moved to <strong>{newBillName.trim() || 'bill'}</strong>
                </span>
                <span className="font-bold tabular-nums">
                  {formatPHP(previewAmountMoved)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#1E3A5F]">
                <span>Still unallocated</span>
                <span className="font-bold tabular-nums text-[#0369A1]">
                  {formatPHP(previewRemainingUnallocated)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#0C1926] pt-1 border-t border-[#93C5FD]/60">
                <span className="font-semibold">Total set aside</span>
                <span className="font-bold tabular-nums">
                  {formatPHP(
                    budget.roughReserveItemizedSoFar +
                      previewAmountMoved +
                      previewRemainingUnallocated
                  )}
                </span>
              </div>
            </div>

            {itemizeError && (
              <p role="alert" className="text-xs text-[#0369A1] font-semibold">
                {itemizeError}
              </p>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsItemizingReserve(false)}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl btn-secondary-sky text-xs font-semibold text-[#0C1926]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[40px] px-3.5 py-1.5 rounded-xl btn-primary-sky text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <span>Save itemized bill</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        )}
      </section>

      {/* 4. Monthly Savings Goal & Visual Progress Bar */}
      <section
        aria-label="Monthly savings goal"
        className="rounded-[22px] p-4 surface-card space-y-3.5 animate-surface-delay-2"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#0C1926]">
              Monthly savings goal
            </h2>
            <p className="text-xs text-[#3B556E]">
              Locked savings + projected flexible buffer
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setGoalInputStr(String(budget.monthlySavingsGoal));
              setSavingsError(null);
              setSavingsFeedback(null);
              setIsEditingGoal((prev) => !prev);
            }}
            className="min-h-[36px] px-3 py-1 rounded-xl btn-secondary-sky text-[#0C1926] text-xs font-bold whitespace-nowrap shrink-0"
          >
            {isEditingGoal ? 'Close' : 'Set goal'}
          </button>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <div className="tabular-nums">
            <span className="text-[26px] leading-tight font-bold text-[#0C1926]">
              {formatPHP(totalProjectedTowardsGoal)}
            </span>
            <span className="text-xs text-[#3B556E] ml-1.5">
              of {formatPHP(budget.monthlySavingsGoal)}
            </span>
          </div>
          <span className="text-sm font-bold text-[#0369A1] tabular-nums">
            {totalProgressPct}%
          </span>
        </div>

        <div className="space-y-1.5">
          <div
            role="progressbar"
            aria-label="Monthly savings goal progress"
            aria-valuenow={totalProgressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-3 w-full rounded-full bg-[#E0F2FE] overflow-hidden flex"
          >
            <div
              style={{ width: `${lockedProgressPct}%` }}
              className={`h-full bg-[#0284C7] ${
                reducedMotion
                  ? ''
                  : 'transition-all duration-[260ms] ease-[cubic-bezier(0.16,1,0.3,1)]'
              }`}
              title={`Locked savings: ${formatPHP(budget.savedSoFarThisMonth)}`}
            />
            <div
              style={{ width: `${projectedSegmentPct}%` }}
              className={`h-full bg-[#38BDF8] ${
                reducedMotion
                  ? ''
                  : 'transition-all duration-[260ms] ease-[cubic-bezier(0.16,1,0.3,1)]'
              }`}
              title={`Projected from remaining budget: ${formatPHP(
                projectedFromRemainingBudget
              )}`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#2C445A] tabular-nums">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-xs bg-[#0284C7] inline-block"
                  aria-hidden="true"
                />
                <span>Locked: {formatPHP(budget.savedSoFarThisMonth)}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-xs bg-[#38BDF8] inline-block"
                  aria-hidden="true"
                />
                <span>Projected: {formatPHP(projectedFromRemainingBudget)}</span>
              </span>
            </div>
            <span className="font-semibold text-[#0C1926]">
              {remainingToGoal <= 0
                ? 'Goal reached'
                : `${formatPHP(remainingToGoal)} left`}
            </span>
          </div>
        </div>

        <div className="pt-2.5 border-t border-[#E2ECF5] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {SAVINGS_GOAL_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleQuickPresetGoal(preset)}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums transition-colors ${
                  Math.abs(budget.monthlySavingsGoal - preset) < 0.01
                    ? 'bg-[#0369A1] text-white'
                    : 'bg-[#F0F9FF] text-[#1E3A5F] hover:bg-[#E0F2FE]'
                }`}
              >
                ₱{(preset / 1000).toFixed(0)}k
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={budget.flexibleMoneyLeft < 500}
            onClick={handleLockSavingsFromFlexible}
            className="min-h-[36px] px-3 py-1 rounded-xl btn-primary-sky text-xs font-bold disabled:opacity-50 whitespace-nowrap"
          >
            + Lock ₱500
          </button>
        </div>

        {isEditingGoal && (
          <form
            onSubmit={handleSaveGoal}
            className="pt-3 border-t border-[#E2ECF5] space-y-2.5 animate-expand-in"
          >
            <div>
              <label
                htmlFor="monthly-savings-goal-input"
                className="block text-xs font-semibold text-[#1E3A5F] mb-1"
              >
                Monthly target (₱)
              </label>
              <input
                id="monthly-savings-goal-input"
                type="text"
                inputMode="decimal"
                placeholder="6000.00"
                value={goalInputStr}
                onChange={(e) => {
                  setGoalInputStr(e.target.value.replace(/[^0-9.]/g, ''));
                  setSavingsError(null);
                }}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-[#F4F8FC] border border-[#BAE6FD] text-base font-bold tabular-nums text-[#0C1926] focus:outline-none focus:border-[#0369A1]"
              />
            </div>

            {savingsError && (
              <p role="alert" className="text-xs text-[#0369A1] font-semibold">
                {savingsError}
              </p>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditingGoal(false)}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl btn-secondary-sky text-xs font-semibold text-[#0C1926]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[40px] px-3.5 py-1.5 rounded-xl btn-primary-sky text-xs font-bold"
              >
                Save goal
              </button>
            </div>
          </form>
        )}

        {savingsFeedback && (
          <p
            role="status"
            className="text-xs font-medium text-[#0369A1] bg-[#E0F2FE] px-3 py-2 rounded-xl animate-expand-in"
          >
            {savingsFeedback}
          </p>
        )}
      </section>
    </div>
  );
};
