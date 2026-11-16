import { useState } from 'react';
import { Text } from 'react-native';
import { addDays, cents, money, newBook, replay } from '../domain/engine.ts';
import { allowance, checkCalendar } from '../domain/journal.ts';
import type { Book } from '../domain/types.ts';
import { Button, Field, Panel, Row, styles } from '../ui/controls.tsx';

export function Setup({
  date,
  onReady,
  onRestore,
}: {
  date: string;
  onReady: (book: Book) => void;
  onRestore: () => void;
}) {
  const [step, setStep] = useState(0);
  const [start, setStart] = useState(date);
  const [end, setEnd] = useState(addDays(date, 14));
  const [cash, setCash] = useState('');
  const [bills, setBills] = useState('');
  const [essentials, setEssentials] = useState('');
  const [savings, setSavings] = useState('');
  const [cushion, setCushion] = useState('');
  const [draft, setDraft] = useState<Book>();
  const [error, setError] = useState('');
  function next() {
    setError('');
    try {
      if (step === 1) {
        checkCalendar(start, end, date);
        cents(cash);
      }
      if (step === 2) {
        const book = newBook({
          start: date,
          cycleStart: start,
          end,
          cash: cents(cash),
          bills: cents(bills || '0'),
          essentials: cents(essentials || '0'),
          savings: cents(savings || '0'),
          cushion: cents(cushion || '0'),
        });
        replay(book, date);
        setDraft(book);
      }
      setStep(step + 1);
    } catch (problem) {
      setError((problem as Error).message);
    }
  }
  const review = draft ? replay(draft, date) : null;
  return (
    <>
      <Text accessibilityRole="header" style={styles.title}>
        {
          [
            'Welcome to Clarity',
            'Money until payday',
            'Set money aside',
            'Review your budget',
          ][step]
        }
      </Text>
      {step === 0 && (
        <>
          <Text style={styles.body}>
            See what you can spend today and keep enough for bills, essentials,
            and savings.
          </Text>
          <Button label="Set up my budget" onPress={next} />
          <Button label="Restore a backup" secondary onPress={onRestore} />
        </>
      )}
      {step === 1 && (
        <>
          <Field
            label="Available balance now (₱)"
            value={cash}
            onChangeText={setCash}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />
          <Field
            label="Current cycle start (YYYY-MM-DD)"
            value={start}
            onChangeText={setStart}
            autoCorrect={false}
          />
          <Field
            label="Next payday (YYYY-MM-DD)"
            value={end}
            onChangeText={setEnd}
            autoCorrect={false}
          />
          <Text style={styles.note}>
            Use the balance you have now. Earlier payments already in this
            balance are accounted for. Budget dates use Philippine time.
          </Text>
        </>
      )}
      {step === 2 && (
        <>
          <Field
            label="Estimated unpaid bills before payday (₱)"
            value={bills}
            onChangeText={setBills}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />
          <Field
            label="Essentials to set aside (₱)"
            value={essentials}
            onChangeText={setEssentials}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />
          <Field
            label="Savings included in this balance (₱)"
            value={savings}
            onChangeText={setSavings}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />
          <Field
            label="Safety cushion (₱)"
            value={cushion}
            onChangeText={setCushion}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />
          <Text style={styles.note}>
            You can add named bills in Your plan after setup.
          </Text>
        </>
      )}
      {step === 3 && review && draft && (
        <>
          <Panel>
            <Row label="Recorded balance" value={money(review.cash)} />
            <Row
              label="Bills and essentials"
              value={money(
                review.reserves.reduce((sum, item) => sum + item.balance, 0),
              )}
            />
            <Row
              label="Savings and cushion"
              value={money(
                review.buckets.reduce(
                  (sum, item) => sum + item.balance,
                  review.cushion,
                ),
              )}
            />
            <Row label="Flexible money" value={money(review.pace.F)} />
            <Row label="Available today" value={allowance(review)} />
            {review.pace.shortfall > 0 && (
              <Text style={styles.error}>
                Budget shortfall of {money(review.pace.shortfall)}.
              </Text>
            )}
          </Panel>
          <Button label="Start my budget" onPress={() => onReady(draft)} />
        </>
      )}
      {error !== '' && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
      {step > 0 && step < 3 && (
        <Button
          label={step === 2 ? 'Review budget' : 'Continue'}
          onPress={next}
        />
      )}
      {step > 0 && (
        <Button
          label="Back"
          secondary
          onPress={() => {
            setError('');
            setStep(step - 1);
          }}
        />
      )}
    </>
  );
}
