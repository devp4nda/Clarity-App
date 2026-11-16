import { useState } from 'react';
import { Text } from 'react-native';
import { cents, money } from '../domain/engine.ts';
import { spending } from '../domain/journal.ts';
import type { Budget, Command, Expense } from '../domain/types.ts';
import { Button, Choices, Field, Panel, Row, styles } from '../ui/controls.tsx';

export function Activity({
  budget,
  busy,
  onSave,
  showForm,
}: {
  budget: Budget;
  busy: boolean;
  onSave: (command: Command) => Promise<boolean>;
  showForm: () => void;
}) {
  const [period, setPeriod] = useState<'week' | 'cycle'>('week');
  const [limit, setLimit] = useState(30);
  const [entry, setEntry] = useState<Expense>();
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const summary = spending(budget, period);
  const expenses = new Map(budget.expenses.map((item) => [item.id, item]));
  const selected = entry && expenses.get(entry.id);
  async function record(returnKind: 'refund' | 'reimbursement') {
    if (!selected) return;
    setError('');
    try {
      if (
        await onSave({
          type: 'return',
          amount: cents(amount),
          expenseId: selected.id,
          returnKind,
        })
      )
        setEntry(undefined);
    } catch (problem) {
      setError((problem as Error).message);
    }
  }
  return (
    <>
      <Text accessibilityRole="header" style={styles.title}>
        Activity
      </Text>
      <Choices
        label="Personal spending"
        value={period}
        items={[
          ['week', 'This week'],
          ['cycle', 'Since payday'],
        ]}
        onChange={setPeriod}
      />
      <Panel>
        <Text style={styles.total}>{money(summary.total)}</Text>
        <Text style={styles.note}>
          {summary.start} to {summary.end}
        </Text>
        {summary.categories.map(([category, amount]) => (
          <Row key={category} label={category} value={money(amount)} />
        ))}
        {summary.categories.length === 0 && (
          <Text style={styles.note}>No payments in this period.</Text>
        )}
      </Panel>
      {budget.pending > 0 && (
        <Row label="Reimbursements pending" value={money(budget.pending)} />
      )}
      {selected && (
        <Panel>
          <Text style={styles.heading}>
            {selected.note || selected.category}
          </Text>
          <Field
            label="Amount received (₱)"
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            maxLength={16}
          />
          {error && (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          )}
          <Button
            label={selected.owed ? 'Record reimbursement' : 'Record refund'}
            disabled={busy || !amount}
            onPress={() =>
              void record(selected.owed ? 'reimbursement' : 'refund')
            }
          />
          <Button
            label="Cancel"
            secondary
            onPress={() => setEntry(undefined)}
          />
        </Panel>
      )}
      <Text style={styles.heading}>Entries</Text>
      {budget.activity.length === 0 && (
        <Text style={styles.note}>
          Payments, refunds, and balance checks will show here.
        </Text>
      )}
      {budget.activity
        .slice(-limit)
        .reverse()
        .map((item, index) => {
          const expense = expenses.get(item.id);
          let title: string = expense?.note || expense?.category || item.type;
          let detail = item.date;
          if (expense)
            detail +=
              ` · Paid ${money(expense.amount)}` +
              (expense.owed ? ` · My share ${money(expense.share)}` : '');
          else if (item.type === 'return') {
            title = item.returnKind === 'refund' ? 'Refund' : 'Reimbursement';
            const original = expenses.get(item.expenseId);
            if (original) title += ` · ${original.note || original.category}`;
            detail += ` · Received ${money(item.amount)}`;
          } else if (item.type === 'reconcile')
            title = item.note || 'Balance checked';
          else if (item.type === 'income') {
            title = item.note || 'Income';
            detail += ` · ${money(item.amount)}`;
          } else if (item.type === 'addBill')
            title = `Bill added · ${item.rule.name}`;
          else if (item.type === 'cycle') title = 'New payday cycle';
          else if (item.type === 'billReminder')
            title = 'Bill reminder updated';
          else if (item.type === 'billDueDate') title = 'Bill due date updated';
          else if (item.type === 'recalculate')
            title = 'Allowance recalculated';
          return (
            <Panel key={item.id}>
              <Text style={styles.label}>{title}</Text>
              <Text style={styles.note}>{detail}</Text>
              {expense &&
                (expense.owed
                  ? expense.received < expense.owed
                  : expense.refunded < expense.amount) && (
                  <Button
                    label={expense.owed ? 'Add reimbursement' : 'Add refund'}
                    secondary
                    onPress={() => {
                      setError('');
                      setAmount('');
                      setEntry(expense);
                      showForm();
                    }}
                  />
                )}
              {index === 0 &&
                ['expense', 'return', 'income', 'reconcile', 'sweep'].includes(
                  item.type,
                ) && (
                  <UndoButton
                    busy={busy}
                    undo={() => onSave({ type: 'undo', target: item.id })}
                  />
                )}
            </Panel>
          );
        })}
      {budget.activity.length > limit && (
        <Button label="Show older entries" secondary onPress={() => setLimit(limit + 30)} />
      )}
    </>
  );
}

function UndoButton({
  busy,
  undo,
}: {
  busy: boolean;
  undo: () => Promise<boolean>;
}) {
  const [confirming, setConfirming] = useState(false);
  return confirming ? (
    <>
      <Text style={styles.note}>
        This entry will be removed and the budget recalculated.
      </Text>
      <Button
        label="Confirm undo"
        disabled={busy}
        onPress={() => void undo()}
      />
      <Button
        label="Keep entry"
        secondary
        onPress={() => setConfirming(false)}
      />
    </>
  ) : (
    <Button
      label="Undo latest entry"
      secondary
      disabled={busy}
      onPress={() => setConfirming(true)}
    />
  );
}
