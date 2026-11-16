import React, { useState, useEffect } from 'react';
import {
  BillItem,
  BudgetState,
  ExpenseEntry,
  ReviewSettings,
  TabId,
} from './types/budget';
import {
  INITIAL_BUDGET_STATE,
  POST_SAMPLE_PURCHASE_STATE,
  SHORTFALL_SAMPLE_STATE,
  PAUSED_CYCLE_SAMPLE_STATE,
  formatPHP,
} from './data/sampleBudget';
import { TodayView } from './components/TodayView';
import { ActivityView } from './components/ActivityView';
import { TrendsView } from './components/TrendsView';
import { PlanView } from './components/PlanView';
import { PurchaseSheet } from './components/PurchaseSheet';
import { SampleBudgetMenu } from './components/SampleBudgetMenu';
import { triggerHaptic } from './utils/haptics';
import {
  RotateCcw,
  CheckCircle2,
  Smartphone,
  Type,
  Keyboard,
  SlidersHorizontal,
  Wallet,
  ReceiptText,
  BarChart3,
  CalendarCheck2,
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [tabFading, setTabFading] = useState<boolean>(false);

  const [budget, setBudget] = useState<BudgetState>(INITIAL_BUDGET_STATE);
  const [activePresetName, setActivePresetName] = useState<string>('initial_880');

  // Purchase / Expense sheet state
  const [sheetOpen, setSheetOpen] = useState<boolean>(false);
  const [sheetMode, setSheetMode] = useState<'check' | 'log'>('check');

  // Post-save 420ms tint highlight on Available today panel
  const [highlightAllowance, setHighlightAllowance] = useState<boolean>(false);

  // Sample budget & accessibility switcher modal
  const [sampleMenuOpen, setSampleMenuOpen] = useState<boolean>(false);

  // Detect system reduced-motion preference on mount
  const [settings, setSettings] = useState<ReviewSettings>(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return {
      viewportPreset: 'default',
      largerText: false,
      reducedMotion: Boolean(prefersReduced),
      simulateKeyboard: false,
      showDesktopGuide: true,
    };
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => {
      setSettings((prev) => ({ ...prev, reducedMotion: e.matches }));
    };
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  const updateSettings = (partial: Partial<ReviewSettings>) => {
    triggerHaptic('light');
    setSettings((prev) => ({ ...prev, ...partial }));
  };

  // Switch tabs with haptic tap + smooth fade (or instant in reduced-motion mode)
  const handleTabChange = (nextTab: TabId) => {
    if (nextTab === activeTab) return;
    triggerHaptic('light');
    if (settings.reducedMotion) {
      setActiveTab(nextTab);
      return;
    }
    setTabFading(true);
    setTimeout(() => {
      setActiveTab(nextTab);
      setTabFading(false);
    }, 80);
  };

  const triggerAllowanceHighlight = () => {
    if (settings.reducedMotion) return;
    setHighlightAllowance(true);
    setTimeout(() => {
      setHighlightAllowance(false);
    }, 450);
  };

  const handleSelectPreset = (
    preset: 'initial_880' | 'post_3000_730' | 'shortfall' | 'paused'
  ) => {
    triggerHaptic('selection');
    setActivePresetName(preset);
    if (preset === 'initial_880') {
      setBudget(INITIAL_BUDGET_STATE);
    } else if (preset === 'post_3000_730') {
      setBudget(POST_SAMPLE_PURCHASE_STATE);
      triggerAllowanceHighlight();
    } else if (preset === 'shortfall') {
      setBudget(SHORTFALL_SAMPLE_STATE);
    } else if (preset === 'paused') {
      setBudget(PAUSED_CYCLE_SAMPLE_STATE);
    }
    setActiveTab('today');
  };

  const handleOpenLogExpense = () => {
    triggerHaptic('selection');
    setSheetMode('log');
    setSheetOpen(true);
  };

  const handleOpenCheckPurchase = () => {
    triggerHaptic('selection');
    setSheetMode('check');
    setSheetOpen(true);
  };

  const handleSaveExpense = (
    newEntry: ExpenseEntry,
    fromEssentials: number,
    fromFlexible: number,
    fromBills: number,
    availableTodayAfter: number,
    isSample3000: boolean,
    dailyShortfallAmount: number,
    exceedsAllFlexible: boolean
  ) => {
    triggerHaptic(
      exceedsAllFlexible || dailyShortfallAmount > 0 ? 'warning' : 'success'
    );

    setBudget((prev) => {
      const nextEssentials = Math.max(0, prev.essentialsReserveLeft - fromEssentials);
      const nextFlexible = Math.max(0, prev.flexibleMoneyLeft - fromFlexible);

      let nextRoughReserve = prev.roughReserveUnallocated;
      let nextBillsItemized = prev.billsItemizedTotal;
      if (fromBills > 0) {
        if (fromBills <= nextRoughReserve) {
          nextRoughReserve -= fromBills;
        } else {
          const rem = fromBills - nextRoughReserve;
          nextRoughReserve = 0;
          nextBillsItemized = Math.max(0, nextBillsItemized - rem);
        }
      }

      const nextRecordedBalance = Math.max(
        0,
        prev.recordedBalance - newEntry.personalShare
      );

      let nextStatus = prev.cycleStatus;
      let nextShortfall = prev.shortfallAmount;
      let nextStatusMessage = prev.statusMessage;
      let nextStatusActionLabel = prev.statusActionLabel;

      if (exceedsAllFlexible) {
        nextStatus = 'paused';
        nextShortfall = fromFlexible - prev.flexibleMoneyLeft;
        nextStatusMessage = `Daily allowance paused — flexible spending exceeded money left until Nov 23 by ${formatPHP(
          nextShortfall
        )}. Protected bills remain untouched.`;
        nextStatusActionLabel = 'Review reserves in Your plan';
      } else if (dailyShortfallAmount > 0) {
        nextStatus = 'shortfall';
        nextShortfall = dailyShortfallAmount;
        nextStatusMessage = `Today is ${formatPHP(
          dailyShortfallAmount
        )} over allowance. Protected bills stay untouched; future days adjust slightly.`;
        nextStatusActionLabel = 'Rebalance from rough reserve';
      } else {
        nextStatus = 'active';
        nextShortfall = 0;
        nextStatusMessage = null;
        nextStatusActionLabel = null;
      }

      const confirmation = isSample3000
        ? 'Sample expense saved.'
        : exceedsAllFlexible
        ? `Saved ${newEntry.title}. Allowance paused.`
        : dailyShortfallAmount > 0
        ? `Saved ${newEntry.title} (${formatPHP(dailyShortfallAmount)} over today’s allowance).`
        : newEntry.fundingSplits.length > 1
        ? `Sample expense saved. (${formatPHP(fromEssentials)} Essentials + ${formatPHP(
            fromFlexible
          )} Flexible)`
        : `Saved ${newEntry.title} (${formatPHP(newEntry.personalShare)}).`;

      return {
        ...prev,
        availableToday: availableTodayAfter,
        flexibleMoneyLeft: nextFlexible,
        essentialsReserveLeft: nextEssentials,
        roughReserveUnallocated: nextRoughReserve,
        billsItemizedTotal: nextBillsItemized,
        recordedBalance: nextRecordedBalance,
        cycleStatus: nextStatus,
        shortfallAmount: nextShortfall,
        statusMessage: nextStatusMessage,
        statusActionLabel: nextStatusActionLabel,
        lastSavedConfirmation: confirmation,
        entries: [newEntry, ...prev.entries],
      };
    });

    if (isSample3000) {
      setActivePresetName('post_3000_730');
    } else {
      setActivePresetName('custom');
    }

    setSheetOpen(false);
    setActiveTab('today');
    triggerAllowanceHighlight();
  };

  // Resolve shortfall or paused cycle
  const handleResolveShortfallAction = () => {
    if (
      budget.cycleStatus === 'shortfall' &&
      budget.roughReserveUnallocated >= budget.shortfallAmount
    ) {
      triggerHaptic('success');
      const covered = budget.shortfallAmount;
      setBudget((prev) => ({
        ...prev,
        roughReserveUnallocated: prev.roughReserveUnallocated - covered,
        flexibleMoneyLeft: prev.flexibleMoneyLeft + covered,
        availableToday: 250.0,
        cycleStatus: 'active',
        shortfallAmount: 0,
        statusMessage: null,
        statusActionLabel: null,
        lastSavedConfirmation: `Covered ${formatPHP(covered)} over-allowance from rough reserve.`,
      }));
      triggerAllowanceHighlight();
    } else {
      handleTabChange('plan');
    }
  };

  // Your plan handlers
  const handleConfirmBalanceMatch = () => {
    triggerHaptic('success');
    setBudget((prev) => ({
      ...prev,
      lastCheckedLabel: 'Just now',
    }));
  };

  const handleApplyNamedAdjustment = (newActualBalance: number, reason: string) => {
    triggerHaptic('success');
    setBudget((prev) => {
      const delta = newActualBalance - prev.recordedBalance;
      const nextFlexible = Math.max(0, prev.flexibleMoneyLeft + delta);
      const nextAvailable = Math.max(
        0,
        prev.availableToday + Math.round(delta / 10)
      );

      const adjustmentEntry: ExpenseEntry = {
        id: `adj-${Date.now()}`,
        title: reason,
        category: 'Essentials',
        dateISO: prev.todayISO,
        dateLabel: 'Today, Nov 13',
        weekId: 'this_week',
        type: delta >= 0 ? 'refund' : 'expense',
        totalPaid: Math.abs(delta),
        personalShare: delta >= 0 ? -Math.abs(delta) : Math.abs(delta),
        fundingSplits: [
          {
            source: 'flexible',
            label: 'Flexible money adjustment',
            amount: Math.abs(delta),
          },
        ],
      };

      return {
        ...prev,
        recordedBalance: newActualBalance,
        flexibleMoneyLeft: nextFlexible,
        availableToday: nextAvailable,
        lastCheckedLabel: 'Just now',
        lastSavedConfirmation: `Balance reconciled (${reason}).`,
        entries: [adjustmentEntry, ...prev.entries],
      };
    });
  };

  const handleUpdateBillReminder = (billId: string, reminderDaysBefore: number) => {
    triggerHaptic('light');
    setBudget((prev) => ({
      ...prev,
      bills: prev.bills.map((b) =>
        b.id === billId ? { ...b, reminderDaysBefore } : b
      ),
    }));
  };

  const handleRecordBillPayment = (billId: string) => {
    triggerHaptic('success');
    setBudget((prev) => {
      const targetBill = prev.bills.find((b) => b.id === billId);
      if (!targetBill || targetBill.status === 'paid') return prev;

      const paymentEntry: ExpenseEntry = {
        id: `bill-pay-${Date.now()}`,
        title: `${targetBill.name} (Bill paid)`,
        category: 'Essentials',
        dateISO: prev.todayISO,
        dateLabel: 'Today, Nov 13',
        weekId: 'this_week',
        type: 'bill_payment',
        totalPaid: targetBill.amount,
        personalShare: targetBill.amount,
        fundingSplits: [
          {
            source: 'bills',
            label: 'Bills set aside',
            amount: targetBill.amount,
          },
        ],
      };

      return {
        ...prev,
        bills: prev.bills.map((b) =>
          b.id === billId
            ? { ...b, status: 'paid', paidDateLabel: 'Nov 13' }
            : b
        ),
        billsItemizedTotal: Math.max(
          0,
          prev.billsItemizedTotal - targetBill.amount
        ),
        recordedBalance: Math.max(0, prev.recordedBalance - targetBill.amount),
        entries: [paymentEntry, ...prev.entries],
      };
    });
  };

  const handleItemizeRoughReserve = (newBill: BillItem, amountMoved: number) => {
    triggerHaptic('success');
    setBudget((prev) => ({
      ...prev,
      bills: [...prev.bills, newBill],
      billsItemizedTotal: prev.billsItemizedTotal + amountMoved,
      roughReserveItemizedSoFar: prev.roughReserveItemizedSoFar + amountMoved,
      roughReserveUnallocated: Math.max(
        0,
        prev.roughReserveUnallocated - amountMoved
      ),
    }));
  };

  const handleUpdateSavingsGoal = (newGoal: number) => {
    triggerHaptic('success');
    setBudget((prev) => ({
      ...prev,
      monthlySavingsGoal: newGoal,
    }));
  };

  const handleAllocateToSavings = (amountFromFlexible: number) => {
    triggerHaptic('success');
    setBudget((prev) => {
      const actualMove = Math.min(amountFromFlexible, prev.flexibleMoneyLeft);
      if (actualMove <= 0) return prev;
      return {
        ...prev,
        flexibleMoneyLeft: Math.max(0, prev.flexibleMoneyLeft - actualMove),
        savedSoFarThisMonth: prev.savedSoFarThisMonth + actualMove,
        availableToday: Math.max(
          0,
          prev.availableToday - Math.round(actualMove / 10)
        ),
      };
    });
  };

  const frameWidthClass =
    settings.viewportPreset === 'small'
      ? 'w-[320px]'
      : settings.viewportPreset === 'large'
      ? 'w-[430px]'
      : 'w-full max-w-[390px] sm:w-[390px]';

  const navItems: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'today', label: 'Today', icon: <Wallet className="w-4 h-4" /> },
    { id: 'activity', label: 'Activity', icon: <ReceiptText className="w-4 h-4" /> },
    { id: 'trends', label: 'Trends', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'plan', label: 'Your plan', icon: <CalendarCheck2 className="w-4 h-4" /> },
  ];

  return (
    <div
      className={`min-h-screen bg-[#E2ECF5] text-[#0C1926] flex flex-col justify-between ${
        settings.reducedMotion ? 'force-reduced-motion' : ''
      }`}
    >
      {/* Main Workspace Container */}
      <div className="w-full max-w-6xl mx-auto flex-1 flex flex-col lg:flex-row items-center lg:items-start justify-center gap-8 sm:py-6 sm:px-4">
        {/* MOBILE PROTOTYPE DEVICE FRAME — Modern Blue / SkyBlue Aesthetic */}
        <div
          className={`${frameWidthClass} ${
            settings.largerText ? 'scale-large-text' : ''
          } min-h-screen sm:min-h-[760px] bg-[#F4F8FC] sm:rounded-[32px] sm:border sm:border-[#BFD7ED] sm:shadow-2xl flex flex-col justify-between overflow-hidden shrink-0 transition-all duration-200`}
        >
          {/* Top App Header with Glassmorphism */}
          <header className="px-5 h-[56px] bg-white/90 backdrop-blur-md border-b border-[#D4E4F4]/80 flex items-center justify-between gap-4 shrink-0 sticky top-0 z-30">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0284C7] inline-block" />
              <span className="text-[18px] font-bold tracking-tight text-[#0C1926] whitespace-nowrap shrink-0">
                Budget
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                setSampleMenuOpen(true);
              }}
              className="min-h-[38px] px-3 py-1 rounded-full bg-[#F0F9FF] border border-[#BAE6FD] text-xs font-semibold text-[#0369A1] hover:bg-[#E0F2FE] active:scale-[0.98] transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Open sample budget states and accessibility controls"
            >
              <span>Sample budget</span>
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#0369A1]" />
            </button>
          </header>

          {/* Main Tab Content Viewport */}
          <main
            className={`flex-1 overflow-y-auto ${
              settings.reducedMotion
                ? ''
                : 'transition-opacity duration-[150ms] ease-out'
            } ${tabFading ? 'opacity-0' : 'opacity-100'}`}
          >
            {activeTab === 'today' && (
              <TodayView
                budget={budget}
                highlightAllowance={highlightAllowance}
                reducedMotion={settings.reducedMotion}
                onOpenLogExpense={handleOpenLogExpense}
                onOpenCheckPurchase={handleOpenCheckPurchase}
                onResolveShortfallAction={handleResolveShortfallAction}
              />
            )}

            {activeTab === 'activity' && (
              <ActivityView
                budget={budget}
                onOpenLogExpense={handleOpenLogExpense}
              />
            )}

            {activeTab === 'trends' && (
              <TrendsView
                budget={budget}
                reducedMotion={settings.reducedMotion}
              />
            )}

            {activeTab === 'plan' && (
              <PlanView
                budget={budget}
                reducedMotion={settings.reducedMotion}
                onConfirmBalanceMatch={handleConfirmBalanceMatch}
                onApplyNamedAdjustment={handleApplyNamedAdjustment}
                onOpenMissingExpenseFromBalanceCheck={handleOpenLogExpense}
                onUpdateBillReminder={handleUpdateBillReminder}
                onRecordBillPayment={handleRecordBillPayment}
                onItemizeRoughReserve={handleItemizeRoughReserve}
                onUpdateSavingsGoal={handleUpdateSavingsGoal}
                onAllocateToSavings={handleAllocateToSavings}
              />
            )}
          </main>

          {/* Bottom Navigation Bar — Modern Floating Pill Feel */}
          <nav
            aria-label="Primary sections"
            className="bg-white/95 backdrop-blur-md border-t border-[#D4E4F4]/80 px-2.5 py-2 shrink-0 sticky bottom-0 z-30"
          >
            <div className="grid grid-cols-4 gap-1 items-center">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleTabChange(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`min-h-[48px] px-1.5 py-1.5 rounded-2xl text-[11px] font-bold tracking-tight transition-all flex flex-col items-center justify-center gap-0.5 whitespace-nowrap active:scale-[0.96] ${
                      isActive
                        ? 'bg-[#E0F2FE] text-[#0369A1] shadow-2xs'
                        : 'bg-transparent text-[#3B556E] hover:bg-[#F0F9FF] hover:text-[#0C1926]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>

        {/* DESKTOP REVIEW & WALKTHROUGH COMPANION PANEL (Visible on lg+ viewports) */}
        <aside
          aria-label="Prototype walkthrough and quick test controls"
          className="hidden lg:flex flex-col w-full max-w-[400px] surface-card rounded-[28px] p-6 space-y-5 animate-surface-in"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#E2ECF5] pb-4">
            <div>
              <h2 className="text-base font-bold text-[#0C1926]">
                Clarity Prototype Guide
              </h2>
              <p className="text-xs text-[#3B556E] mt-0.5">
                Quick scenarios &amp; ergonomic checks
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleSelectPreset('initial_880')}
              className="min-h-[36px] px-3 py-1.5 rounded-xl btn-secondary-sky text-xs font-bold text-[#0369A1] flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset ₱880</span>
            </button>
          </div>

          {/* Concise Step-by-Step Sample Flow */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0369A1]">
              Key test flows
            </h3>
            <div className="p-3.5 rounded-2xl bg-[#F4F8FC] border border-[#D4E4F4] space-y-2.5 text-xs text-[#1E3A5F]">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0369A1] shrink-0 mt-0.5" />
                <div>
                  <strong>Today (₱880.00)</strong>: Tap <em>How this is calculated</em> to view balance, protected bills, and flexible allowance.
                </div>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0369A1] shrink-0 mt-0.5" />
                <div>
                  <strong>₱3,000 Purchase</strong>: Open <em>Check a purchase</em> → preview ₱2,850 Essentials + ₱150 Flexible (leaves ₱730) → <em>Log this purchase</em> → <em>Save</em>.
                </div>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0369A1] shrink-0 mt-0.5" />
                <div>
                  <strong>Activity, Trends &amp; Plan</strong>: Filter or search entries, compare daily bars, and itemize the ₱100 internet bill from the ₱500 estimate.
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSelectPreset('initial_880')}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                  activePresetName === 'initial_880'
                    ? 'bg-[#0369A1] text-white border-[#0369A1] shadow-xs'
                    : 'bg-white text-[#0C1926] border-[#D4E4F4] hover:bg-[#F0F9FF]'
                }`}
              >
                Start (₱880.00)
              </button>
              <button
                type="button"
                onClick={() => handleSelectPreset('post_3000_730')}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                  activePresetName === 'post_3000_730'
                    ? 'bg-[#0369A1] text-white border-[#0369A1] shadow-xs'
                    : 'bg-white text-[#0C1926] border-[#D4E4F4] hover:bg-[#F0F9FF]'
                }`}
              >
                Post-₱3,000 (₱730.00)
              </button>
              <button
                type="button"
                onClick={() => handleSelectPreset('shortfall')}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                  activePresetName === 'shortfall'
                    ? 'bg-[#0369A1] text-white border-[#0369A1] shadow-xs'
                    : 'bg-white text-[#0C1926] border-[#D4E4F4] hover:bg-[#F0F9FF]'
                }`}
              >
                Over daily limit
              </button>
              <button
                type="button"
                onClick={() => handleSelectPreset('paused')}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                  activePresetName === 'paused'
                    ? 'bg-[#0369A1] text-white border-[#0369A1] shadow-xs'
                    : 'bg-white text-[#0C1926] border-[#D4E4F4] hover:bg-[#F0F9FF]'
                }`}
              >
                Paused cycle
              </button>
            </div>
          </div>

          {/* Quick Layout & Ergonomics Toggles */}
          <div className="space-y-2.5 pt-2 border-t border-[#E2ECF5]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0369A1]">
              Display &amp; ergonomics
            </h3>

            <div className="grid grid-cols-3 gap-1.5">
              {(['small', 'default', 'large'] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateSettings({ viewportPreset: preset })}
                  className={`min-h-[38px] px-2 py-1.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
                    settings.viewportPreset === preset
                      ? 'bg-[#0369A1] text-white border-[#0369A1]'
                      : 'bg-[#F4F8FC] text-[#0C1926] border-[#D4E4F4] hover:bg-[#E0F2FE]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>
                    {preset === 'small'
                      ? '320px'
                      : preset === 'default'
                      ? '390px'
                      : '430px'}
                  </span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  updateSettings({ largerText: !settings.largerText })
                }
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all ${
                  settings.largerText
                    ? 'bg-[#0369A1] text-white border-[#0369A1]'
                    : 'bg-[#F4F8FC] text-[#0C1926] border-[#D4E4F4]'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5" />
                  <span>Larger text</span>
                </span>
                <span>{settings.largerText ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    simulateKeyboard: !settings.simulateKeyboard,
                  })
                }
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all ${
                  settings.simulateKeyboard
                    ? 'bg-[#0369A1] text-white border-[#0369A1]'
                    : 'bg-[#F4F8FC] text-[#0C1926] border-[#D4E4F4]'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Keyboard className="w-3.5 h-3.5" />
                  <span>Keyboard</span>
                </span>
                <span>{settings.simulateKeyboard ? 'On' : 'Off'}</span>
              </button>
            </div>
          </div>

          {/* Concise Preview Notice */}
          <div className="p-3 rounded-2xl bg-[#E0F2FE]/70 border border-[#BAE6FD] text-[11px] text-[#1E3A5F] leading-relaxed">
            <strong className="text-[#0C1926]">Preview mode:</strong> Reminders, haptics, and historical missed-expense replay run on local sample state.
          </div>
        </aside>
      </div>

      {/* Purchase Check & Log Expense Sheet */}
      <PurchaseSheet
        isOpen={sheetOpen}
        initialMode={sheetMode}
        budget={budget}
        reducedMotion={settings.reducedMotion}
        simulateKeyboard={settings.simulateKeyboard}
        onToggleKeyboard={() =>
          updateSettings({ simulateKeyboard: !settings.simulateKeyboard })
        }
        onClose={() => {
          triggerHaptic('light');
          setSheetOpen(false);
        }}
        onSaveExpense={handleSaveExpense}
      />

      {/* Sample Budget & Review Settings Modal */}
      <SampleBudgetMenu
        isOpen={sampleMenuOpen}
        onClose={() => {
          triggerHaptic('light');
          setSampleMenuOpen(false);
        }}
        activePresetName={activePresetName}
        onSelectPreset={handleSelectPreset}
        settings={settings}
        onUpdateSettings={updateSettings}
      />
    </div>
  );
}
