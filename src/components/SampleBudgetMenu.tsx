import React from 'react';
import { ReviewSettings, ViewportPreset } from '../types/budget';
import { X, RotateCcw, Smartphone, Type, Keyboard, Sparkles } from 'lucide-react';

interface SampleBudgetMenuProps {
  isOpen: boolean;
  onClose: () => void;
  activePresetName: string;
  onSelectPreset: (
    preset: 'initial_880' | 'post_3000_730' | 'shortfall' | 'paused'
  ) => void;
  settings: ReviewSettings;
  onUpdateSettings: (partial: Partial<ReviewSettings>) => void;
}

export const SampleBudgetMenu: React.FC<SampleBudgetMenuProps> = ({
  isOpen,
  onClose,
  activePresetName,
  onSelectPreset,
  settings,
  onUpdateSettings,
}) => {
  if (!isOpen) return null;

  const viewportOptions: { id: ViewportPreset; label: string; widthLabel: string }[] = [
    { id: 'small', label: 'Small', widthLabel: '320px' },
    { id: 'default', label: 'Standard', widthLabel: '390px' },
    { id: 'large', label: 'Large', widthLabel: '430px' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-[#0C1926]/45 backdrop-blur-xs p-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sample-menu-title"
    >
      <div className="w-full max-w-[400px] bg-[#F4F8FC] rounded-[28px] border border-[#BAE6FD] shadow-2xl overflow-hidden mt-8 sm:mt-0 animate-sheet-in">
        <div className="flex items-center justify-between px-5 py-3.5 bg-white/90 backdrop-blur-md border-b border-[#D4E4F4]">
          <div>
            <h2
              id="sample-menu-title"
              className="text-base font-bold text-[#0C1926]"
            >
              Sample states &amp; display
            </h2>
            <p className="text-xs text-[#3B556E]">
              Switch test scenarios or preview device modes
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sample budget menu"
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#3B556E] hover:bg-[#E0F2FE] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Scenario Presets */}
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0369A1] block">
              Budget scenarios
            </span>

            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  onSelectPreset('initial_880');
                  onClose();
                }}
                className={`w-full min-h-[48px] p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                  activePresetName === 'initial_880'
                    ? 'bg-[#0369A1] text-white border-[#0369A1] shadow-xs'
                    : 'bg-white text-[#0C1926] border-[#D4E4F4] hover:bg-[#F0F9FF]'
                }`}
              >
                <div>
                  <div className="text-xs font-bold">
                    1. Start — ₱880.00 available today
                  </div>
                  <div
                    className={`text-[11px] ${
                      activePresetName === 'initial_880'
                        ? 'text-[#BAE6FD]'
                        : 'text-[#3B556E]'
                    }`}
                  >
                    ₱2,850 Essentials · Ready for ₱3,000 test
                  </div>
                </div>
                <RotateCcw className="w-4 h-4 shrink-0 ml-2" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectPreset('post_3000_730');
                  onClose();
                }}
                className={`w-full min-h-[48px] p-3 rounded-xl border text-left transition-all ${
                  activePresetName === 'post_3000_730'
                    ? 'bg-[#0369A1] text-white border-[#0369A1] shadow-xs'
                    : 'bg-white text-[#0C1926] border-[#D4E4F4] hover:bg-[#F0F9FF]'
                }`}
              >
                <div className="text-xs font-bold">
                  2. Post-₱3,000 — ₱730.00 available today
                </div>
                <div
                  className={`text-[11px] ${
                    activePresetName === 'post_3000_730'
                      ? 'text-[#BAE6FD]'
                      : 'text-[#3B556E]'
                  }`}
                >
                  ₱12,430.00 flexible · ₱7,500.00 protected
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectPreset('shortfall');
                  onClose();
                }}
                className={`w-full min-h-[48px] p-3 rounded-xl border text-left transition-all ${
                  activePresetName === 'shortfall'
                    ? 'bg-[#0369A1] text-white border-[#0369A1] shadow-xs'
                    : 'bg-white text-[#0C1926] border-[#D4E4F4] hover:bg-[#F0F9FF]'
                }`}
              >
                <div className="text-xs font-bold">
                  3. Over today’s allowance — ₱320.00 over limit
                </div>
                <div
                  className={`text-[11px] ${
                    activePresetName === 'shortfall'
                      ? 'text-[#BAE6FD]'
                      : 'text-[#3B556E]'
                  }`}
                >
                  Shows over-allowance notice &amp; rebalance action
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectPreset('paused');
                  onClose();
                }}
                className={`w-full min-h-[48px] p-3 rounded-xl border text-left transition-all ${
                  activePresetName === 'paused'
                    ? 'bg-[#0369A1] text-white border-[#0369A1] shadow-xs'
                    : 'bg-white text-[#0C1926] border-[#D4E4F4] hover:bg-[#F0F9FF]'
                }`}
              >
                <div className="text-xs font-bold">
                  4. Paused cycle — Flexible limit exceeded
                </div>
                <div
                  className={`text-[11px] ${
                    activePresetName === 'paused'
                      ? 'text-[#BAE6FD]'
                      : 'text-[#3B556E]'
                  }`}
                >
                  Keeps bills protected while pausing daily allowance
                </div>
              </button>
            </div>
          </div>

          {/* Layout & Accessibility Review Checks */}
          <div className="space-y-3 pt-2 border-t border-[#D4E4F4]">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0369A1] block">
              Viewport &amp; accessibility
            </span>

            <div>
              <span className="text-[11px] text-[#3B556E] flex items-center gap-1.5 mb-1.5">
                <Smartphone className="w-3.5 h-3.5 text-[#0369A1]" />
                <span>Screen width</span>
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {viewportOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ viewportPreset: opt.id })
                    }
                    className={`min-h-[42px] px-2 py-1.5 rounded-xl border text-center transition-all ${
                      settings.viewportPreset === opt.id
                        ? 'bg-[#0369A1] text-white border-[#0369A1]'
                        : 'bg-white text-[#0C1926] border-[#D4E4F4] hover:bg-[#F0F9FF]'
                    }`}
                  >
                    <div className="text-xs font-bold">{opt.label}</div>
                    <div
                      className={`text-[10px] ${
                        settings.viewportPreset === opt.id
                          ? 'text-[#BAE6FD]'
                          : 'text-[#4E6880]'
                      }`}
                    >
                      {opt.widthLabel}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ largerText: !settings.largerText })
                }
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-[#D4E4F4] flex items-center justify-between text-xs font-semibold text-[#0C1926]"
              >
                <span className="flex items-center gap-2">
                  <Type className="w-4 h-4 text-[#0369A1]" />
                  <span>Larger text (112.5%)</span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                    settings.largerText
                      ? 'bg-[#0369A1] text-white'
                      : 'bg-[#E2ECF5] text-[#3B556E]'
                  }`}
                >
                  {settings.largerText ? 'On' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    simulateKeyboard: !settings.simulateKeyboard,
                  })
                }
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-[#D4E4F4] flex items-center justify-between text-xs font-semibold text-[#0C1926]"
              >
                <span className="flex items-center gap-2">
                  <Keyboard className="w-4 h-4 text-[#0369A1]" />
                  <span>Mobile keypad in form</span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                    settings.simulateKeyboard
                      ? 'bg-[#0369A1] text-white'
                      : 'bg-[#E2ECF5] text-[#3B556E]'
                  }`}
                >
                  {settings.simulateKeyboard ? 'On' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ reducedMotion: !settings.reducedMotion })
                }
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-[#D4E4F4] flex items-center justify-between text-xs font-semibold text-[#0C1926]"
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#0369A1]" />
                  <span>Reduced motion</span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                    settings.reducedMotion
                      ? 'bg-[#0369A1] text-white'
                      : 'bg-[#E2ECF5] text-[#3B556E]'
                  }`}
                >
                  {settings.reducedMotion ? 'On' : 'Off'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
