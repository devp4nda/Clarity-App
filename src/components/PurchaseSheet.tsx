import React, { useState, useEffect, useRef } from 'react';
import {
  BudgetState,
  ExpenseEntry,
  FundingSourceType,
} from '../types/budget';
import {
  calculatePurchasePreview,
  formatPHP,
} from '../data/sampleBudget';
import { triggerHaptic } from '../utils/haptics';
import { X, Keyboard, AlertCircle, Check, Users, Calendar } from 'lucide-react';

interface PurchaseSheetProps {
  isOpen: boolean;
  initialMode: 'check' | 'log';
  budget: BudgetState;
  reducedMotion: boolean;
  simulateKeyboard: boolean;
  onToggleKeyboard: () => void;
  onClose: () => void;
  onSaveExpense: (
    entry: ExpenseEntry,
    fromEssentials: number,
    fromFlexible: number,
    fromBills: number,
    availableTodayAfter: number,
    isSample3000: boolean,
    dailyShortfallAmount: number,
    exceedsAllFlexible: boolean
  ) => void;
}

const CYCLE_DATES = [
  { iso: '2026-11-13', label: 'Today, Nov 13', short: 'Today (Nov 13)' },
  { iso: '2026-11-12', label: 'Thu, Nov 12', short: 'Yesterday (Nov 12)' },
  { iso: '2026-11-11', label: 'Wed, Nov 11', short: 'Wed, Nov 11' },
  { iso: '2026-11-10', label: 'Tue, Nov 10', short: 'Tue, Nov 10' },
  { iso: '2026-11-09', label: 'Mon, Nov 9', short: 'Mon, Nov 9' },
  { iso: '2026-11-08', label: 'Sun, Nov 8 (Payday)', short: 'Sun, Nov 8 (Cycle start)' },
  { iso: '2026-11-05', label: 'Thu, Nov 5 (Previous cycle)', short: 'Nov 5 (Before payday)' },
];

export const PurchaseSheet: React.FC<PurchaseSheetProps> = ({
  isOpen,
  initialMode,
  budget,
  reducedMotion,
  simulateKeyboard,
  onToggleKeyboard,
  onClose,
  onSaveExpense,
}) => {
  const [mode, setMode] = useState<'check' | 'log'>(initialMode);
  const [amountStr, setAmountStr] = useState<string>('');
  const [fundingSource, setFundingSource] = useState<FundingSourceType>('essentials');
  const [title, setTitle] = useState<string>('');
  const [category, setCategory] = useState<string>('Essentials');
  const [dateISO, setDateISO] = useState<string>(budget.todayISO);
  const [isShared, setIsShared] = useState<boolean>(false);
  const [personalShareStr, setPersonalShareStr] = useState<string>('');
  const [sharedNote, setSharedNote] = useState<string>('Shared purchase');
  const [replayResolved, setReplayResolved] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [detailsVisible, setDetailsVisible] = useState<boolean>(initialMode === 'log');

  const amountInputRef = useRef<HTMLInputElement>(null);
  const isSubmittingRef = useRef<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      isSubmittingRef.current = false;
      setMode(initialMode);
      setDetailsVisible(initialMode === 'log');
      setAmountStr('');
      setFundingSource(budget.essentialsReserveLeft > 0 ? 'essentials' : 'flexible');
      setTitle('');
      setCategory('Essentials');
      setDateISO(budget.todayISO);
      setIsShared(false);
      setPersonalShareStr('');
      setReplayResolved(false);
      setErrorMessage(null);

      const timer = setTimeout(() => {
        amountInputRef.current?.focus();
      }, reducedMotion ? 0 : 60);
      return () => clearTimeout(timer);
    }
  }, [isOpen, initialMode, budget.todayISO, budget.essentialsReserveLeft, reducedMotion]);

  if (!isOpen) return null;

  const rawAmount = parseFloat(amountStr.replace(/,/g, ''));
  const rawPersonalShare = isShared ? parseFloat(personalShareStr.replace(/,/g, '')) : null;

  const isOutOfCycleDate = dateISO < budget.cycleStartISO || dateISO > budget.todayISO;
  const isMissedEarlierDate = dateISO < budget.todayISO && dateISO >= budget.cycleStartISO;

  const preview = calculatePurchasePreview(
    budget,
    rawAmount,
    fundingSource,
    isShared,
    rawPersonalShare,
    dateISO
  );

  const handleCarryToLog = () => {
    triggerHaptic('selection');
    setErrorMessage(null);
    setMode('log');
    setDetailsVisible(true);
  };

  const handleAmountChange = (val: string) => {
    const cleaned = val.replace(/[^0-9.]/g, '');
    setAmountStr(cleaned);
    setErrorMessage(null);
    setReplayResolved(false);
    if (isShared && !personalShareStr && parseFloat(cleaned) > 0) {
      setPersonalShareStr(String(Math.round(parseFloat(cleaned) / 2)));
    }
  };

  const handleQuickSample3000 = () => {
    triggerHaptic('selection');
    setAmountStr('3000');
    setFundingSource('essentials');
    setCategory('Essentials');
    setTitle('Supermarket & weekly essentials');
    setIsShared(false);
    setErrorMessage(null);
    setReplayResolved(false);
  };

  const handleQuickShared1000 = () => {
    triggerHaptic('selection');
    setAmountStr('1000');
    setIsShared(true);
    setPersonalShareStr('500');
    setFundingSource('flexible');
    setCategory('Food & Dining');
    setTitle('Shared group meal');
    setErrorMessage(null);
    setReplayResolved(false);
  };

  const handleVirtualKey = (key: string) => {
    triggerHaptic('light');
    setErrorMessage(null);
    if (key === 'BACKSPACE') {
      setAmountStr((prev) => prev.slice(0, -1));
    } else if (key === 'CLEAR') {
      setAmountStr('');
    } else if (key === '.') {
      if (!amountStr.includes('.')) {
        setAmountStr((prev) => (prev ? `${prev}.` : '0.'));
      }
    } else {
      setAmountStr((prev) => {
        const next = `${prev}${key}`;
        if (next.length > 8) return prev;
        return next;
      });
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    setErrorMessage(null);

    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
      triggerHaptic('warning');
      setErrorMessage('Enter an amount greater than ₱0.00.');
      amountInputRef.current?.focus();
      return;
    }

    if (isShared) {
      if (
        rawPersonalShare === null ||
        !Number.isFinite(rawPersonalShare) ||
        rawPersonalShare <= 0
      ) {
        triggerHaptic('warning');
        setErrorMessage('Enter your personal share (> ₱0.00).');
        return;
      }
      if (rawPersonalShare > rawAmount) {
        triggerHaptic('warning');
        setErrorMessage(
          `Personal share (${formatPHP(rawPersonalShare)}) cannot exceed full payment (${formatPHP(rawAmount)}).`
        );
        return;
      }
    }

    if (isOutOfCycleDate) {
      triggerHaptic('warning');
      setErrorMessage(
        'Select a date within the current cycle (Nov 8 – Nov 13), or adjust your balance in Your plan.'
      );
      return;
    }

    if (preview.replayConflict?.hasConflict && !replayResolved) {
      triggerHaptic('warning');
      setErrorMessage(
        `Leaves "${preview.replayConflict.affectedEntryTitle}" (${preview.replayConflict.affectedEntryDate}) short by ${formatPHP(preview.replayConflict.shortfallOnAffected)} in Essentials. Confirm below to cover from Flexible money.`
      );
      return;
    }

    isSubmittingRef.current = true;

    const selectedDateObj =
      CYCLE_DATES.find((d) => d.iso === dateISO) || CYCLE_DATES[0];

    const isSample3000 =
      Math.abs(rawAmount - 3000) < 0.01 &&
      fundingSource === 'essentials' &&
      !isShared;

    const finalTitle =
      title.trim() ||
      (isSample3000
        ? 'Supermarket & weekly essentials'
        : isShared
        ? 'Shared purchase'
        : category === 'Essentials'
        ? 'Household essentials'
        : `${category} purchase`);

    const newEntry: ExpenseEntry = {
      id: `tx-${Date.now()}`,
      title: finalTitle,
      category,
      dateISO,
      dateLabel: selectedDateObj.label,
      weekId: dateISO === '2026-11-08' ? 'payday_weekend' : 'this_week',
      type: isShared ? 'shared' : 'expense',
      totalPaid: rawAmount,
      personalShare: preview.effectiveSpend,
      fundingSplits: preview.splits,
      isMissedEntry: isMissedEarlierDate,
      recordedOnLabel: isMissedEarlierDate ? 'Preview replay' : undefined,
      sharedNote: isShared
        ? `Full ${formatPHP(rawAmount)} · Your share ${formatPHP(preview.effectiveSpend)}`
        : undefined,
    };

    onSaveExpense(
      newEntry,
      preview.fromEssentials,
      preview.fromFlexible,
      preview.fromBills,
      preview.availableTodayAfter,
      isSample3000,
      preview.dailyShortfallAmount,
      preview.exceedsAllFlexible
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0C1926]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-title"
    >
      <div
        className={`w-full max-w-[412px] bg-[#F4F8FC] rounded-t-[28px] sm:rounded-[28px] border border-[#BAE6FD] shadow-2xl overflow-hidden flex flex-col max-h-[94vh] ${
          reducedMotion ? '' : 'animate-sheet-in'
        }`}
      >
        {/* Top Sheet Bar */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 bg-white/90 backdrop-blur-md border-b border-[#D4E4F4] shrink-0">
          <div>
            <h2
              id="sheet-title"
              className="text-lg font-bold tracking-tight text-[#0C1926]"
            >
              {mode === 'check' ? 'Check a purchase' : 'Log expense'}
            </h2>
            <p className="text-xs text-[#3B556E]">
              {mode === 'check'
                ? 'Preview leaves your budget untouched'
                : 'Amount, source & allowance impact'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleKeyboard}
              className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-[0.98] ${
                simulateKeyboard
                  ? 'btn-primary-sky text-white border-[#0369A1]'
                  : 'bg-[#F0F9FF] text-[#1E3A5F] border-[#BAE6FD] hover:bg-[#E0F2FE]'
              }`}
              title="Toggle on-screen decimal keyboard"
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span className="whitespace-nowrap">Keypad</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close form"
              className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#3B556E] hover:bg-[#E0F2FE] active:scale-[0.96] transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex flex-col flex-1 overflow-y-auto">
          <div className="px-5 pt-3.5 pb-3 space-y-3 flex-1 overflow-y-auto">
            {/* 1. AMOUNT FIRST */}
            <div className="surface-card rounded-2xl p-3.5 border border-[#D4E4F4]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <label
                  htmlFor="purchase-amount-input"
                  className="text-xs font-semibold text-[#2C445A]"
                >
                  {isShared ? 'Full payment (₱)' : 'Amount (₱)'}
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleQuickSample3000}
                    className="px-2 py-0.5 rounded-md bg-[#F0F9FF] border border-[#BAE6FD] text-[11px] font-semibold text-[#0369A1] hover:bg-[#E0F2FE] active:scale-[0.98] transition-all whitespace-nowrap"
                  >
                    ₱3,000 sample
                  </button>
                  {mode === 'log' && (
                    <button
                      type="button"
                      onClick={handleQuickShared1000}
                      className="px-2 py-0.5 rounded-md bg-[#F0F9FF] border border-[#BAE6FD] text-[11px] font-semibold text-[#1E3A5F] hover:bg-[#E0F2FE] active:scale-[0.98] transition-all whitespace-nowrap"
                    >
                      ₱1,000 shared
                    </button>
                  )}
                </div>
              </div>
              <div className="relative flex items-baseline">
                <span className="text-2xl font-bold text-[#0369A1] mr-1.5 select-none">
                  ₱
                </span>
                <input
                  ref={amountInputRef}
                  id="purchase-amount-input"
                  type="text"
                  inputMode="decimal"
                  pattern="[0-9]*\.?[0-9]*"
                  placeholder="0.00"
                  value={amountStr}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  className="w-full text-3xl font-bold text-[#0C1926] bg-transparent focus:outline-none tabular-nums placeholder:text-[#94B3CD]"
                />
                {amountStr && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setAmountStr('');
                      setErrorMessage(null);
                      amountInputRef.current?.focus();
                    }}
                    className="text-xs font-semibold text-[#4E6880] hover:text-[#0C1926] px-2 py-1 rounded-lg"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* 2. PAY FROM */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-[#2C445A]">
                  Pay from
                </span>
                <span className="text-xs text-[#3B556E] tabular-nums">
                  {fundingSource === 'essentials'
                    ? `${formatPHP(budget.essentialsReserveLeft)} essentials left`
                    : fundingSource === 'flexible'
                    ? `${formatPHP(budget.flexibleMoneyLeft)} flexible left`
                    : `${formatPHP(budget.billsItemizedTotal + budget.roughReserveUnallocated)} bills reserve`}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    setFundingSource('essentials');
                    setErrorMessage(null);
                  }}
                  className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-left transition-all active:scale-[0.98] ${
                    fundingSource === 'essentials'
                      ? 'btn-primary-sky text-white border-[#0369A1]'
                      : 'bg-white text-[#0C1926] border-[#D4E4F4] hover:bg-[#F0F9FF]'
                  }`}
                >
                  <div className="text-xs font-semibold whitespace-nowrap truncate">
                    Essentials
                  </div>
                  <div
                    className={`text-[11px] tabular-nums truncate ${
                      fundingSource === 'essentials'
                        ? 'text-[#BAE6FD]'
                        : 'text-[#3B556E]'
                    }`}
                  >
                    {formatPHP(budget.essentialsReserveLeft)}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    setFundingSource('flexible');
                    setErrorMessage(null);
                  }}
                  className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-left transition-all active:scale-[0.98] ${
                    fundingSource === 'flexible'
                      ? 'btn-primary-sky text-white border-[#0369A1]'
                      : 'bg-white text-[#0C1926] border-[#D4E4F4] hover:bg-[#F0F9FF]'
                  }`}
                >
                  <div className="text-xs font-semibold whitespace-nowrap truncate">
                    Flexible money
                  </div>
                  <div
                    className={`text-[11px] tabular-nums truncate ${
                      fundingSource === 'flexible'
                        ? 'text-[#BAE6FD]'
                        : 'text-[#3B556E]'
                    }`}
                  >
                    {formatPHP(budget.flexibleMoneyLeft)}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    setFundingSource('bills');
                    setErrorMessage(null);
                  }}
                  className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-left transition-all active:scale-[0.98] ${
                    fundingSource === 'bills'
                      ? 'btn-primary-sky text-white border-[#0369A1]'
                      : 'bg-white text-[#0C1926] border-[#D4E4F4] hover:bg-[#F0F9FF]'
                  }`}
                >
                  <div className="text-xs font-semibold whitespace-nowrap truncate">
                    Bills reserve
                  </div>
                  <div
                    className={`text-[11px] tabular-nums truncate ${
                      fundingSource === 'bills'
                        ? 'text-[#BAE6FD]'
                        : 'text-[#3B556E]'
                    }`}
                  >
                    {formatPHP(budget.billsItemizedTotal + budget.roughReserveUnallocated)}
                  </div>
                </button>
              </div>
            </div>

            {/* 3. ALLOWANCE AFTER PURCHASE & EXACT FUNDING AMOUNTS */}
            <div
              className={`rounded-2xl p-3.5 border transition-all ${
                preview.hasDailyShortfall
                  ? 'bg-[#DBEAFE] border-[#93C5FD]'
                  : 'hero-sky-card border-[#BAE6FD]'
              }`}
              aria-live="polite"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-[#1E3A5F]">
                  {isMissedEarlierDate
                    ? 'Recalculated available today'
                    : 'Available today after purchase'}
                </span>
                <span className="text-xl font-bold text-[#0C1926] tabular-nums">
                  {formatPHP(preview.availableTodayAfter)}
                </span>
              </div>

              {preview.validAmount ? (
                <div className="mt-2 pt-2 border-t border-[#93C5FD]/60 space-y-1 animate-expand-in">
                  {preview.splits.map((s, idx) => (
                    <div
                      key={`${s.source}-${idx}`}
                      className="flex items-center justify-between text-xs text-[#1E3A5F]"
                    >
                      <span>
                        From <strong>{s.label.toLowerCase()}</strong>
                      </span>
                      <span className="font-semibold tabular-nums">
                        {formatPHP(s.amount)}
                      </span>
                    </div>
                  ))}
                  {preview.isSplitFunded && (
                    <p className="text-[11px] text-[#2C445A] pt-0.5 leading-snug">
                      {formatPHP(preview.fromEssentials)} from essentials,{' '}
                      {formatPHP(preview.fromFlexible)} from flexible money,{' '}
                      {formatPHP(preview.availableTodayAfter)} available today.
                    </p>
                  )}
                  {preview.hasDailyShortfall && (
                    <p className="text-xs font-medium text-[#0369A1] pt-1 leading-snug">
                      {preview.exceedsAllFlexible
                        ? `Exceeds flexible money by ${formatPHP(
                            preview.fromFlexible - budget.flexibleMoneyLeft
                          )}. Pauses daily allowance until rebalanced.`
                        : `Uses ${formatPHP(
                            preview.dailyShortfallAmount
                          )} over today’s ${formatPHP(
                            budget.availableToday
                          )} allowance.`}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[#3B556E] mt-1">
                  Starts with {formatPHP(budget.availableToday)} today ·{' '}
                  {formatPHP(budget.essentialsReserveLeft)} essentials set aside.
                </p>
              )}
            </div>

            {/* 4. SECONDARY SECTION: Category, Date, Shared Purchase, and Note */}
            {mode === 'log' && (
              <div
                className={`space-y-3 pt-0.5 ${
                  reducedMotion || !detailsVisible ? '' : 'animate-expand-in'
                }`}
              >
                <div className="surface-card rounded-2xl p-3.5 border border-[#D4E4F4] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#2C445A]">
                      Details
                    </span>
                    <span className="text-[11px] text-[#4E6880]">
                      Default: Today, Nov 13
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label
                        htmlFor="expense-category"
                        className="block text-[11px] font-semibold text-[#3B556E] mb-1"
                      >
                        Category
                      </label>
                      <select
                        id="expense-category"
                        value={category}
                        onChange={(e) => {
                          triggerHaptic('light');
                          setCategory(e.target.value);
                        }}
                        className="w-full min-h-[40px] px-2.5 py-1.5 text-xs font-medium text-[#0C1926] bg-[#F4F8FC] border border-[#D4E4F4] rounded-xl focus:outline-none focus:border-[#0369A1]"
                      >
                        <option value="Essentials">Essentials</option>
                        <option value="Food & Dining">Food &amp; Dining</option>
                        <option value="Transit">Transit</option>
                        <option value="Clothing">Clothing</option>
                        <option value="Household">Household</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="expense-date"
                        className="block text-[11px] font-semibold text-[#3B556E] mb-1"
                      >
                        Purchase date
                      </label>
                      <select
                        id="expense-date"
                        value={dateISO}
                        onChange={(e) => {
                          triggerHaptic('light');
                          setDateISO(e.target.value);
                          setReplayResolved(false);
                          setErrorMessage(null);
                        }}
                        className="w-full min-h-[40px] px-2.5 py-1.5 text-xs font-medium text-[#0C1926] bg-[#F4F8FC] border border-[#D4E4F4] rounded-xl focus:outline-none focus:border-[#0369A1]"
                      >
                        {CYCLE_DATES.map((d) => (
                          <option key={d.iso} value={d.iso}>
                            {d.short}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="expense-title"
                      className="block text-[11px] font-semibold text-[#3B556E] mb-1"
                    >
                      Merchant or note
                    </label>
                    <input
                      id="expense-title"
                      type="text"
                      placeholder="e.g., Supermarket & weekly essentials"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full min-h-[38px] px-3 py-1.5 text-xs text-[#0C1926] bg-[#F4F8FC] border border-[#D4E4F4] rounded-xl focus:outline-none focus:border-[#0369A1]"
                    />
                  </div>

                  {isOutOfCycleDate && (
                    <div className="rounded-xl p-3 bg-[#DBEAFE] border border-[#93C5FD] text-xs text-[#0C1926] space-y-1 animate-expand-in">
                      <div className="font-semibold text-[#0369A1] flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 shrink-0 text-[#0369A1]" />
                        <span>Before current cycle (Nov 8)</span>
                      </div>
                      <p className="text-[11px] text-[#1E3A5F] leading-snug">
                        Choose a date since Nov 8, or reconcile your balance in Your plan.
                      </p>
                    </div>
                  )}

                  {isMissedEarlierDate && (
                    <div className="rounded-xl p-3 bg-[#F0F9FF] border border-[#BAE6FD] text-xs text-[#1E3A5F] space-y-1.5 animate-expand-in">
                      <div className="flex items-center justify-between font-semibold">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#0369A1]" />
                          Missed entry · {CYCLE_DATES.find((d) => d.iso === dateISO)?.label}
                        </span>
                        <span className="text-[11px] font-medium text-[#0369A1]">
                          Preview replay
                        </span>
                      </div>
                      <p className="text-[11px] text-[#2C445A] leading-snug">
                        Recalculates today’s allowance to{' '}
                        <strong className="tabular-nums">
                          {formatPHP(preview.availableTodayAfter)}
                        </strong>
                        .
                      </p>

                      {preview.replayConflict?.hasConflict && (
                        <div className="mt-2 p-2.5 rounded-lg bg-[#E0F2FE] border border-[#7DD3FC] text-[#0C1926] space-y-2">
                          <div className="font-semibold text-xs text-[#0369A1]">
                            Affects {preview.replayConflict.affectedEntryTitle} ({preview.replayConflict.affectedEntryDate})
                          </div>
                          <p className="text-[11px] text-[#1E3A5F] leading-snug">
                            Leaves Essentials short by{' '}
                            <strong className="tabular-nums">
                              {formatPHP(preview.replayConflict.shortfallOnAffected)}
                            </strong>{' '}
                            on {preview.replayConflict.affectedEntryDate}.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic('success');
                              setReplayResolved(true);
                              setErrorMessage(null);
                            }}
                            className={`w-full min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all ${
                              replayResolved
                                ? 'btn-primary-sky text-white border-[#0369A1]'
                                : 'bg-white text-[#0369A1] border-[#0369A1] hover:bg-[#E0F2FE]'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>
                              {replayResolved
                                ? `Covered ${formatPHP(preview.replayConflict.shortfallOnAffected)} from Flexible`
                                : `Cover ${formatPHP(preview.replayConflict.shortfallOnAffected)} from Flexible`}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Shared Purchase Toggle */}
                  <div className="pt-1 border-t border-[#E2ECF5]">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        const next = !isShared;
                        setIsShared(next);
                        if (next && rawAmount > 0 && !personalShareStr) {
                          setPersonalShareStr(String(Math.round(rawAmount / 2)));
                        }
                      }}
                      className="w-full min-h-[38px] flex items-center justify-between text-xs font-medium text-[#1E3A5F]"
                    >
                      <span className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#0369A1]" />
                        <span>Shared purchase (split personal share)</span>
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors ${
                          isShared
                            ? 'bg-[#0369A1] text-white'
                            : 'bg-[#E2ECF5] text-[#3B556E]'
                        }`}
                      >
                        {isShared ? 'On' : 'Off'}
                      </span>
                    </button>

                    {isShared && (
                      <div className="mt-2 grid grid-cols-2 gap-2 bg-[#F4F8FC] p-2.5 rounded-xl border border-[#D4E4F4] animate-expand-in">
                        <div>
                          <label
                            htmlFor="personal-share-input"
                            className="block text-[11px] font-semibold text-[#3B556E] mb-1"
                          >
                            Personal share (₱)
                          </label>
                          <input
                            id="personal-share-input"
                            type="text"
                            inputMode="decimal"
                            placeholder="500.00"
                            value={personalShareStr}
                            onChange={(e) =>
                              setPersonalShareStr(e.target.value.replace(/[^0-9.]/g, ''))
                            }
                            className="w-full min-h-[36px] px-2.5 py-1 text-xs font-bold tabular-nums text-[#0C1926] bg-white border border-[#D4E4F4] rounded-lg"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="shared-with-note"
                            className="block text-[11px] font-semibold text-[#3B556E] mb-1"
                          >
                            Split note
                          </label>
                          <input
                            id="shared-with-note"
                            type="text"
                            value={sharedNote}
                            onChange={(e) => setSharedNote(e.target.value)}
                            className="w-full min-h-[36px] px-2.5 py-1 text-xs text-[#0C1926] bg-white border border-[#D4E4F4] rounded-lg"
                          />
                        </div>
                        <div className="col-span-2 text-[11px] text-[#3B556E] tabular-nums">
                          Full: {formatPHP(rawAmount || 0)} · Counts {formatPHP(preview.effectiveSpend)} in summaries.
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl p-3 bg-[#DBEAFE] border border-[#93C5FD] text-xs text-[#0369A1] font-medium flex items-start gap-2 animate-expand-in"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#0369A1]" />
                <span>{errorMessage}</span>
              </div>
            )}
          </div>

          {/* 5. STICKY ACTION BAR */}
          <div className="px-5 py-3 bg-white/95 backdrop-blur-md border-t border-[#D4E4F4] shrink-0">
            {mode === 'check' ? (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[48px] px-4 rounded-xl border border-[#BAE6FD] btn-secondary-sky text-[#0C1926] font-semibold text-sm whitespace-nowrap"
                >
                  Done
                </button>
                <button
                  type="button"
                  onClick={handleCarryToLog}
                  className="flex-1 min-h-[48px] px-4 rounded-xl btn-primary-sky text-white font-semibold text-sm whitespace-nowrap"
                >
                  Log this purchase
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[48px] px-4 rounded-xl border border-[#BAE6FD] btn-secondary-sky text-[#0C1926] font-semibold text-sm whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[48px] px-4 rounded-xl btn-primary-sky text-white font-semibold text-sm whitespace-nowrap flex items-center justify-center gap-2"
                >
                  <span>Save</span>
                  {preview.validAmount && (
                    <span className="text-xs font-normal text-[#E0F2FE] tabular-nums">
                      ({formatPHP(preview.availableTodayAfter)} left today)
                    </span>
                  )}
                </button>
              </div>
            )}
          </div>

          {simulateKeyboard && (
            <div
              className="bg-[#CFDCE9] p-2 border-t border-[#B8CADB] shrink-0 select-none animate-expand-in"
              aria-label="Simulated mobile decimal keypad"
            >
              <div className="grid grid-cols-3 gap-1.5 max-w-[360px] mx-auto">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'BACKSPACE'].map(
                  (key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleVirtualKey(key)}
                      className="h-10 rounded-lg bg-white text-[#0C1926] font-semibold text-base shadow-xs active:bg-[#E0F2FE] active:scale-[0.97] transition-all flex items-center justify-center tabular-nums"
                    >
                      {key === 'BACKSPACE' ? '⌫' : key}
                    </button>
                  )
                )}
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
