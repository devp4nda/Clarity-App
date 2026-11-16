import { useState } from 'react';
import { Text } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { addDays, cents, money, validDate } from '../domain/engine.ts';
import { occurrences } from '../domain/bills.ts';
import type { BillRule, Budget, Command, Frequency } from '../domain/types.ts';
import { Button, Choices, Field, Panel, Row, styles } from '../ui/controls.tsx';

type Form = 'balance' | 'income' | 'bill' | 'cycle' | 'savings' | 'cushion';
type Save = (command: Command) => Promise<boolean>;

export function Plan({
  budget,
  busy,
  onSave,
  reminders,
  showForm,
}: {
  budget: Budget;
  busy: boolean;
  onSave: Save;
  reminders: () => void;
  showForm: () => void;
}) {
  const [form, setForm] = useState<Form>();
  function open(next: Form) {
    setForm(next);
    showForm();
  }
  const rough = budget.reserves.find((reserve) => reserve.id === 'rough-bills');
  const activeBills = budget.reserves.filter(
    (reserve) =>
      reserve.ruleId && reserve.balance > 0 && reserve.due < budget.end,
  );
  return (
    <>
      <Text accessibilityRole="header" style={styles.title}>
        Your plan
      </Text>
      {form && (
        <PlanForm
          key={form}
          form={form}
          budget={budget}
          busy={busy}
          onClose={() => setForm(undefined)}
          onSave={onSave}
        />
      )}
      <Panel>
        <Row label="Recorded balance" value={money(budget.cash)} />
        <Row
          label="Last checked"
          value={
            budget.lastChecked
              ? new Intl.DateTimeFormat('en-PH', {
                  timeZone: 'Asia/Manila',
                  dateStyle: 'medium',
                  timeStyle: 'short',
                }).format(new Date(budget.lastChecked))
              : 'Never'
          }
        />
        <Button
          label="Check balance"
          secondary
          onPress={() => open('balance')}
        />
        <Button
          label="Record income"
          secondary
          onPress={() => open('income')}
        />
      </Panel>
      <Panel>
        <Text style={styles.heading}>Bills before payday</Text>
        {rough && (
          <Row label="Unallocated bill estimate" value={money(rough.balance)} />
        )}
        {!activeBills.length && (
          <Text style={styles.note}>
            No unpaid named bills before {budget.end}.
          </Text>
        )}
        {activeBills
          .sort((a, b) => a.due.localeCompare(b.due))
          .map((reserve) => (
            <PaidBill
              key={reserve.id}
              name={reserve.name}
              due={reserve.due}
              amount={reserve.balance}
              overdue={reserve.due < budget.date}
              busy={busy}
              reschedule={(due) =>
                onSave({ type: 'billDueDate', reserveId: reserve.id, due })
              }
              record={() =>
                onSave({
                  type: 'payBill',
                  reserveId: reserve.id,
                  amount: reserve.balance,
                  note: reserve.name,
                })
              }
            />
          ))}
        <Button
          label="Add a named bill"
          secondary
          onPress={() => open('bill')}
        />
      </Panel>
      {budget.bills.length > 0 && (
        <Panel>
          <Text style={styles.heading}>Bill reminders</Text>
          {budget.bills.map((rule) => (
            <Reminder key={rule.id} rule={rule} busy={busy} onSave={onSave} />
          ))}
          <Button
            label="Enable Android notifications"
            secondary
            disabled={busy}
            onPress={reminders}
          />
        </Panel>
      )}
      <Panel>
        <Text style={styles.heading}>Protected money</Text>
        {budget.reserves
          .filter((reserve) => reserve.kind === 'essentials')
          .map((item) => (
            <Row key={item.id} label={item.name} value={money(item.balance)} />
          ))}
        {budget.buckets.map((item) => (
          <Row key={item.id} label={item.name} value={money(item.balance)} />
        ))}
        <Row label="Safety cushion" value={money(budget.cushion)} />
        <Button
          label="Move savings"
          secondary
          onPress={() => open('savings')}
        />
        <Button
          label="Change safety cushion"
          secondary
          onPress={() => open('cushion')}
        />
      </Panel>
      <Panel>
        <Row label="Current cycle start" value={budget.cycleStart} />
        <Row label="Next payday" value={budget.end} />
        <Button
          label="Start a new payday cycle"
          secondary
          onPress={() => open('cycle')}
        />
        <Button
          label="Recalculate daily allowance"
          secondary
          disabled={busy || budget.pace.paused}
          onPress={() => void onSave({ type: 'recalculate' })}
        />
      </Panel>
    </>
  );
}

function PaidBill({
  name,
  due,
  amount,
  overdue,
  busy,
  record,
  reschedule,
}: {
  name: string;
  due: string;
  amount: number;
  overdue: boolean;
  busy: boolean;
  record: () => Promise<boolean>;
  reschedule: (date: string) => Promise<boolean>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [editing, setEditing] = useState(false);
  const [newDate, setNewDate] = useState(due);
  return (
    <>
      <Row label={name} value={money(amount)} />
      <Text style={styles.note}>
        {overdue ? 'Overdue since' : 'Due'} {due}
      </Text>
      {confirming && (
        <Text style={styles.body}>
          Deduct {money(amount)} from recorded cash for {name}?
        </Text>
      )}
      <Button
        label={confirming ? 'Confirm bill payment' : `Record ${name} payment`}
        secondary
        disabled={busy || editing}
        onPress={() => (confirming ? void record() : setConfirming(true))}
      />
      {confirming && (
        <Button
          label="Cancel payment"
          secondary
          onPress={() => setConfirming(false)}
        />
      )}
      {!confirming &&
        (editing ? (
          <>
            <Field
              label="New due date (YYYY-MM-DD)"
              value={newDate}
              onChangeText={setNewDate}
              maxLength={10}
            />
            <Text style={styles.note}>
              This changes the date for this payment. Future monthly dates stay
              on their original schedule.
            </Text>
            <Button
              label="Save new due date"
              secondary
              disabled={busy || !validDate(newDate)}
              onPress={() =>
                void reschedule(newDate).then((ok) => {
                  if (ok) setEditing(false);
                })
              }
            />
            <Button
              label="Cancel date change"
              secondary
              onPress={() => setEditing(false)}
            />
          </>
        ) : (
          <Button
            label={`Change ${name} due date`}
            secondary
            disabled={busy}
            onPress={() => {
              setNewDate(due);
              setEditing(true);
            }}
          />
        ))}
    </>
  );
}

function Reminder({
  rule,
  busy,
  onSave,
}: {
  rule: BillRule;
  busy: boolean;
  onSave: Save;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(rule.reminderDays ?? 3));
  const timing =
    rule.reminderDays === null
      ? 'Off'
      : rule.reminderDays
        ? `${rule.reminderDays} days before`
        : 'On due date';
  const valid = /^\d{1,2}$/.test(value) && Number(value) <= 30;
  async function save(reminderDays: number | null) {
    if (await onSave({ type: 'billReminder', ruleId: rule.id, reminderDays }))
      setEditing(false);
  }
  return (
    <>
      <Row label={rule.name} value={timing} />
      {editing ? (
        <>
          <Field
            label="Days before due date (0–30)"
            value={value}
            onChangeText={setValue}
            keyboardType="number-pad"
            maxLength={2}
          />
          <Button
            label="Save reminder timing"
            secondary
            disabled={busy || !valid}
            onPress={() => void save(Number(value))}
          />
          <Button
            label="Turn reminder off"
            secondary
            disabled={busy}
            onPress={() => void save(null)}
          />
          <Button label="Cancel" secondary onPress={() => setEditing(false)} />
        </>
      ) : (
        <Button
          label={`Change reminder for ${rule.name}`}
          secondary
          onPress={() => setEditing(true)}
        />
      )}
    </>
  );
}

function PlanForm({
  form,
  budget,
  busy,
  onClose,
  onSave,
}: {
  form: Form;
  budget: Budget;
  busy: boolean;
  onClose: () => void;
  onSave: Save;
}) {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(
    form === 'cycle' ? addDays(budget.date, 14) : budget.date,
  );
  const [frequency, setFrequency] = useState<Frequency>('monthly');
  const [estimate, setEstimate] = useState<'included' | 'separate'>('included');
  const [movement, setMovement] = useState<'allocate' | 'release' | 'sweep'>(
    'allocate',
  );
  const [id] = useState(randomUUID);
  const [error, setError] = useState('');
  let billAmount = 0;
  if (form === 'bill' && amount) {
    try {
      billAmount = cents(amount);
    } catch {
      // Leave the estimate unchanged while the amount field is incomplete.
    }
  }
  const count =
    form === 'bill' && validDate(date) && date >= budget.date
      ? occurrences(
          {
            id,
            name: note,
            amount: 0,
            firstDue: date,
            frequency,
            reminderDays: 3,
          },
          budget.cycleStart,
          budget.end,
        ).length
      : 0;
  const rough =
    budget.reserves.find((item) => item.id === 'rough-bills')?.balance ?? 0;
  const upcoming = billAmount * count;
  const replaced = estimate === 'included' ? Math.min(upcoming, rough) : 0;
  async function save() {
    setError('');
    const noteText = note.trim();
    try {
      let command: Command;
      if (form === 'cycle') command = { type: 'cycle', end: date };
      else {
        const value = cents(
          form === 'balance' && amount.trim().startsWith('-')
            ? amount.trim().slice(1)
            : amount,
        );
        const balance = amount.trim().startsWith('-') ? -value : value;
        if (form === 'balance') {
          const adjustment = balance - budget.cash;
          if (adjustment && !noteText)
            throw Error(
              'Add a reason for the adjustment, or record the missing payment or income in its own entry.',
            );
          command = {
            type: 'reconcile',
            amount: Math.abs(adjustment),
            adjustment,
            note: noteText,
          };
        } else if (form === 'bill') {
          if (
            !noteText ||
            !validDate(date) ||
            date < budget.date ||
            date > addDays(budget.date, 366)
          )
            throw Error(
              'Enter a bill name and a due date within one year, starting today.',
            );
          command = {
            type: 'addBill',
            replaceEstimate: estimate === 'included',
            rule: {
              id,
              name: noteText,
              amount: value,
              firstDue: date,
              frequency,
              reminderDays: 3,
            },
          };
        } else if (form === 'income')
          command = { type: 'income', amount: value, note: noteText };
        else if (form === 'cushion')
          command = { type: 'cushion', amount: value };
        else command = { type: movement, amount: value, bucketId: 'savings' };
        if (!value && (form === 'savings' || form === 'income'))
          throw Error('Enter an amount above zero.');
      }
      if (await onSave(command)) onClose();
    } catch (problem) {
      setError((problem as Error).message);
    }
  }
  return (
    <Panel>
      <Text accessibilityRole="header" style={styles.heading}>
        {
          {
            balance: 'Check your recorded balance',
            income: 'Record income',
            bill: 'Add a named bill',
            cycle: 'Start a payday cycle',
            savings: 'Move protected savings',
            cushion: 'Set a safety cushion',
          }[form]
        }
      </Text>
      {form === 'savings' && (
        <Choices
          label="Action"
          value={movement}
          items={[
            ['allocate', 'Set aside'],
            ['release', 'Move back to flexible'],
            ['sweep', 'Save from today’s allowance'],
          ]}
          onChange={setMovement}
        />
      )}
      {form === 'bill' && (
        <Field
          label="Bill name"
          value={note}
          onChangeText={setNote}
          maxLength={80}
        />
      )}
      {form !== 'cycle' && (
        <Field
          label={form === 'balance' ? 'Actual balance (₱)' : 'Amount (₱)'}
          value={amount}
          onChangeText={setAmount}
          keyboardType={form === 'balance' ? 'default' : 'decimal-pad'}
          maxLength={16}
        />
      )}
      {form === 'balance' && (
        <Button
          label="Use recorded balance"
          secondary
          onPress={() => setAmount((budget.cash / 100).toFixed(2))}
        />
      )}
      {form === 'balance' && (
        <Text style={styles.note}>
          If the balance differs, log any missing payment or income first. You
          can also enter a reason to record an adjustment.
        </Text>
      )}
      {form === 'balance' || form === 'income' ? (
        <Field
          label={
            form === 'balance'
              ? 'Reason for any difference'
              : 'Income description (optional)'
          }
          value={note}
          onChangeText={setNote}
          maxLength={180}
        />
      ) : null}
      {form === 'cycle' || form === 'bill' ? (
        <Field
          label={
            form === 'bill'
              ? 'First due date (YYYY-MM-DD)'
              : 'Next payday (YYYY-MM-DD)'
          }
          value={date}
          onChangeText={setDate}
          maxLength={10}
        />
      ) : null}
      {form === 'bill' && (
        <>
          <Choices
            label="Repeats"
            value={frequency}
            items={[
              ['monthly', 'Monthly'],
              ['once', 'Once'],
            ]}
            onChange={setFrequency}
          />
          {rough > 0 && (
            <Choices
              label="Was this bill part of your estimate?"
              value={estimate}
              items={[
                ['included', 'Yes, use estimate'],
                ['separate', 'No, set aside more'],
              ]}
              onChange={setEstimate}
            />
          )}
          <Row label="Moved from the estimate" value={money(replaced)} />
          <Row
            label="Estimate left unallocated"
            value={money(rough - replaced)}
          />
          <Row
            label="Additional money set aside before payday"
            value={money(upcoming - replaced)}
          />
          <Text style={styles.note}>
            Reminders default to three days before the due date.
          </Text>
        </>
      )}
      {form === 'cycle' && (
        <Text style={styles.note}>
          The new cycle starts today. Your recorded balance and any unpaid bills
          carry forward.
        </Text>
      )}
      {error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
      <Button
        label={form === 'balance' ? 'Save balance check' : 'Save changes'}
        disabled={busy}
        onPress={() => void save()}
      />
      <Button label="Cancel" secondary onPress={onClose} />
    </Panel>
  );
}
