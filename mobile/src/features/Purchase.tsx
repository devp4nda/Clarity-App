import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Text } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { cents, money, waitDate } from '../domain/engine.ts';
import { allowance, previewPosting } from '../domain/journal.ts';
import type { Book, Budget, Operation, Source } from '../domain/types.ts';
import { Button, Choices, Field, Panel, Row, styles } from '../ui/controls.tsx';

export function Purchase({
  book,
  budget,
  checking,
  busy,
  motion,
  onSave,
}: {
  book: Book;
  budget: Budget;
  checking: boolean;
  busy: boolean;
  motion: boolean;
  onSave: (operation: Operation) => void;
}) {
  const [id] = useState(randomUUID);
  const [simulating, setSimulating] = useState(checking);
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState<Source>('flexible');
  const [category, setCategory] = useState('Other');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(budget.date);
  const [share, setShare] = useState('');
  const [details, setDetails] = useState(false);
  const detailOpacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!details || !motion) {
      detailOpacity.setValue(1);
      return;
    }
    detailOpacity.setValue(0.65);
    const animation = Animated.timing(detailOpacity, {
      toValue: 1,
      duration: 170,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [details, detailOpacity, motion]);
  const calculated = useMemo(() => {
    if (!amount) return null;
    try {
      const operation: Operation = {
        id,
        recordedAt: new Date().toISOString(),
        type: 'expense',
        date: simulating ? budget.date : date,
        amount: cents(amount),
        source,
        note: note.trim(),
        category: category.trim() || 'Other',
      };
      if (share && !simulating) operation.share = cents(share);
      const { after, expense } = previewPosting(book, budget, operation);
      if (!expense) throw Error('This payment has already been saved.');
      const flexible =
        expense.lines.find((line) => line.type === 'flexible')?.amount ?? 0;
      const fitsToday = flexible <= (budget.pace.A ?? 0);
      const earliest =
        simulating && !fitsToday && after.cash >= 0
          ? waitDate(budget, flexible)
          : null;
      return { operation, after, expense, earliest, fitsToday };
    } catch (problem) {
      return { error: (problem as Error).message };
    }
  }, [
    id,
    amount,
    source,
    date,
    note,
    category,
    share,
    simulating,
    book,
    budget,
  ]);
  const sources: [Source, string][] = [
    ['flexible', 'Flexible'],
    ...budget.reserves.map((r): [Source, string] => [
      `reserve:${r.id}`,
      r.name,
    ]),
    ...budget.buckets.map((b): [Source, string] => [`bucket:${b.id}`, b.name]),
  ];
  return (
    <>
      <Text accessibilityRole="header" style={styles.title}>
        {simulating ? 'Can I buy this?' : 'Log a payment'}
      </Text>
      <Field
        label="Full payment (₱)"
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        maxLength={16}
        autoFocus
      />
      <Choices
        label="Pay from"
        value={source}
        items={sources}
        onChange={setSource}
      />
      {!simulating && (
        <>
          <Field
            label="What was it for? (optional)"
            value={note}
            onChangeText={setNote}
            maxLength={180}
          />
          <Button
            label={
              details
                ? 'Hide payment details'
                : 'Category, date, or shared payment'
            }
            secondary
            onPress={() => setDetails(!details)}
          />
          {details && (
            <Animated.View style={{ opacity: detailOpacity, gap: 13 }}>
              <Field
                label="Category"
                value={category}
                onChangeText={setCategory}
                maxLength={50}
              />
              <Field
                label="Payment date (YYYY-MM-DD)"
                value={date}
                onChangeText={setDate}
                maxLength={10}
              />
              <Field
                label="My share (₱, if shared)"
                value={share}
                onChangeText={setShare}
                keyboardType="decimal-pad"
                maxLength={16}
              />
            </Animated.View>
          )}
        </>
      )}
      {calculated?.error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {calculated.error}
        </Text>
      )}
      {calculated?.expense && (
        <Panel>
          <Text style={styles.heading}>
            {calculated.after.cash < 0
              ? 'Recorded cash would be short'
              : calculated.after.pace.shortfall > budget.pace.shortfall
                ? 'Protected money would be underfunded'
                : calculated.fitsToday
                  ? 'Fits today’s allowance'
                  : 'Uses money meant for later days'}
          </Text>
          {calculated.expense.lines.map((line) => (
            <Row
              key={line.id}
              label={
                sources.find(
                  ([key]) =>
                    key ===
                    (line.type === 'flexible'
                      ? 'flexible'
                      : `${line.type}:${line.id}`),
                )?.[1] ?? line.id
              }
              value={money(line.amount)}
            />
          ))}
          <Row
            label="Recorded balance after payment"
            value={money(calculated.after.cash)}
          />
          <Row
            label="Today’s allowance after payment"
            value={allowance(calculated.after)}
          />
          {!simulating && calculated.expense.owed > 0 && (
            <Row
              label="Expected reimbursement"
              value={money(calculated.expense.owed)}
            />
          )}
          {simulating && calculated.earliest && (
            <Text style={styles.note}>
              Estimated to fit on {calculated.earliest} if nothing else changes.
            </Text>
          )}
        </Panel>
      )}
      {simulating ? (
        <Button
          label="Log this payment"
          disabled={!calculated?.operation}
          onPress={() => setSimulating(false)}
        />
      ) : (
        <Button
          label="Save payment"
          disabled={busy || !calculated?.operation}
          onPress={() => {
            if (calculated?.operation) onSave(calculated.operation);
          }}
        />
      )}
    </>
  );
}
