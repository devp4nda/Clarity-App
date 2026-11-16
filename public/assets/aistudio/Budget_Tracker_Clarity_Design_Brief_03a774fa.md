# Budget Tracker and Expense — Clarity design brief

**Selected direction.** Clarity, November 13, 2026. This brief describes the proposed first-release screens. App development remains paused.

## Today and purchase entry

- Put **Available today** first. Show the next payday beside it and explain that the estimate depends on recorded money, commitments, and purchases. Keep **Log expense** as the primary action and **Check a purchase** beside it. Show flexible and reserved amounts below.
- Open purchase entry with focus on the amount. Keep **Pay from** and the estimated effect on today’s allowance visible before saving. Show both sources when a protected reserve covers only part of a purchase. A purchase check carries the amount and funding source into the log form.
- Default the purchase date to today. Keep category and date in a secondary section. For a missed expense, show its actual date, allow only dates in the current cycle, and preview today’s recalculated amount. If replay would leave a later transaction without valid funding, identify the affected transaction before saving.
- Show shortfalls and a paused cycle in words. Give the user a clear next action and keep color supplementary.

## Activity and Your plan

- Activity has **This week** and **Since payday** views. Summaries count personal spending. Show the full payment and the personal share on shared entries. Apply a personal refund to the original purchase week in the summary and list the refund on its receipt date in Activity.
- Your plan keeps **Last checked** beside the recorded balance. If the actual balance matches, record the check without changing the budget. When it differs, direct the user to the missing transaction or a named adjustment.
- List **Bills before payday** with due dates and amounts. Each recurring bill has its own reminder timing, defaulting to three days before the due date. When itemizing a rough reserve, show the amount moved into the named bill and the estimate still unallocated.

## Motion and feedback

- Give controls immediate pressed feedback with no change to their layout. The sample expense form enters in 220 ms and secondary tab changes use a 150 ms fade.
- Carry the amount and funding source from **Check a purchase** into **Log expense** in place. Reveal the added expense details in 170 ms. Keep the current amount and funding visible throughout.
- On a successful save, show the exact new allowance and a text confirmation immediately. Use a 420 ms tint on the allowance panel to draw attention to the updated amount. A shortfall has its own visible text.
- In reduced-motion mode, apply screen and state changes immediately and retain written confirmations and focus behavior. In the native app, follow each platform’s navigation and Back behavior and verify the system motion setting on-device.

## Review before development

- Ask people with regular paydays to explain **Available today**, preview a purchase with two funding sources, and log an expense one-handed.
- Check the design with larger text and with the keyboard open on Android and iOS. Test errors, a shortfall, and a missed purchase alongside the typical flow.
- The interactive preview uses fictional values. It demonstrates same-day purchase entry, summary navigation, balance confirmation, and one reminder control. Earlier-date entry is shown for layout review. Replay, notification delivery, and native storage still need acceptance checks when implemented.

Product rules come from the [approved product description](Budget_Tracker_and_Expense_Product_Description.md), the [session handoff](handoff-2026-11-13-budget-tracker.md), and the [first-release acceptance checks](Budget_Tracker_First_Release_Acceptance.md).
