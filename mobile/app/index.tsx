import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  AppState,
  BackHandler,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { randomUUID } from 'expo-crypto';
import { openRepository } from '../src/data/database.ts';
import { syncReminders } from '../src/data/reminders.ts';
import { replay, today } from '../src/domain/engine.ts';
import { allowance, previewPosting } from '../src/domain/journal.ts';
import type { Book, Command, Operation } from '../src/domain/types.ts';
import { Setup } from '../src/features/Setup.tsx';
import { Today } from '../src/features/Today.tsx';
import { Purchase } from '../src/features/Purchase.tsx';
import { Activity } from '../src/features/Activity.tsx';
import { Plan } from '../src/features/Plan.tsx';
import { Files } from '../src/features/Files.tsx';
import { Button, color, styles } from '../src/ui/controls.tsx';

const tabs = [
  ['today', 'Today'],
  ['activity', 'Activity'],
  ['plan', 'Your plan'],
  ['files', 'Backup'],
] as const;
type Tab = (typeof tabs)[number][0];
type Page = Tab | 'purchase' | 'check';

export default function Home() {
  const [repo, setRepo] =
    useState<Awaited<ReturnType<typeof openRepository>>>();
  const [book, setBook] = useState<Book | null>(null);
  const [date, setDate] = useState(today);
  const [page, setPage] = useState<Page>('today');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [motion, setMotion] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const lock = useRef(false);
  const reminderQueue = useRef<Promise<unknown>>(Promise.resolve());
  const opacity = useRef(new Animated.Value(1)).current;
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const budget = useMemo(
    () =>
      book
        ? replay(book, date < book.initial.start ? book.initial.start : date)
        : null,
    [book, date],
  );
  const purchase = page === 'purchase' || page === 'check';

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const repository = await openRepository();
        const saved = await repository.read();
        if (saved)
          replay(
            saved,
            date < saved.initial.start ? saved.initial.start : date,
          );
        if (!cancelled) {
          setBook(saved);
          setRepo(repository);
        }
      } catch (problem) {
        if (!cancelled) setError((problem as Error).message);
      }
    })();
    return () => {
      cancelled = true;
    };
    // Opening the repository is triggered by app mount and an explicit retry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refresh]);

  useEffect(() => {
    const cycleTimer = setInterval(() => setDate(today()), 30_000);
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') setDate(today());
    });
    const accessibility = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (reduced) => setMotion(!reduced),
    );
    void AccessibilityInfo.isReduceMotionEnabled().then((reduced) =>
      setMotion(!reduced),
    );
    return () => {
      clearInterval(cycleTimer);
      app.remove();
      accessibility.remove();
    };
  }, []);

  useEffect(() => {
    if (!budget) return;
    function queue() {
      reminderQueue.current = reminderQueue.current
        .catch(() => {})
        .then(() => syncReminders(budget!))
        .catch(() => {
          setMessage(
            'Bill reminders could not be scheduled. Check Android notification settings.',
          );
        });
    }
    queue();
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') queue();
    });
    return () => app.remove();
  }, [budget]);

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (lock.current) return true;
      if (page === 'today') return false;
      navigate('today');
      return true;
    });
    return () => back.remove();
  }, [page]);

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    opacity.stopAnimation();
    opacity.setValue(motion ? 0.78 : 1);
    if (!motion) return;
    const animation = Animated.timing(opacity, {
      toValue: 1,
      duration: purchase ? 220 : 150,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [page, motion, opacity, purchase]);

  useEffect(() => {
    if (error || message) scroll.current?.scrollTo({ y: 0, animated: false });
  }, [error, message]);

  function navigate(next: Page, confirmation = '') {
    if (next !== page) Keyboard.dismiss();
    setError('');
    setMessage(confirmation);
    setPage(next);
  }

  async function run(action: () => Promise<void>) {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await action();
      return true;
    } catch (problem) {
      setError((problem as Error).message);
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function replace(next: Book) {
    return run(async () => {
      if (!repo) return;
      await repo.replace(next);
      setBook(next);
      navigate(
        'today',
        book || page === 'files' ? 'Budget restored.' : 'Budget ready.',
      );
    });
  }

  function save(operation: Operation) {
    return run(async () => {
      if (!repo || !book || !budget) return;
      const { next, after } = previewPosting(book, budget, operation);
      await repo.save(book, next);
      setBook(next);
      const confirmation =
        operation.type === 'expense'
          ? `Payment saved. Available today ${allowance(after)}.`
          : 'Budget updated.';
      if (purchase) navigate('today', confirmation);
      else setMessage(confirmation);
    });
  }
  const saveCommand = (command: Command) =>
    save({
      ...command,
      id: randomUUID(),
      date,
      recordedAt: new Date().toISOString(),
    });

  function reminders() {
    if (!budget) return;
    void run(async () => {
      const result = reminderQueue.current
        .catch(() => {})
        .then(() => syncReminders(budget, true));
      reminderQueue.current = result;
      setMessage(
        (await result)
          ? 'Bill reminders updated.'
          : 'Allow notifications in Android settings to receive bill reminders.',
      );
    });
  }

  return (
    <SafeAreaView style={styles.screen}>
      {book && budget && (
        <View style={appStyles.top}>
          <Text style={appStyles.brand}>Clarity</Text>
          {purchase && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to Today"
              disabled={busy}
              onPress={() => navigate('today')}
              style={appStyles.tab}
            >
              <Text style={styles.label}>Back</Text>
            </Pressable>
          )}
        </View>
      )}
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        {!!error && (
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="assertive"
            style={styles.error}
          >
            {error}
          </Text>
        )}
        {!!message && (
          <Text accessibilityLiveRegion="polite" style={styles.label}>
            {message}
          </Text>
        )}
        {busy && (
          <Text accessibilityLiveRegion="polite" style={styles.note}>
            Working…
          </Text>
        )}
        {!repo ? (
          error ? (
            <Button
              label="Retry opening your budget"
              onPress={() => {
                setError('');
                setRefresh(refresh + 1);
              }}
            />
          ) : (
            <Text style={styles.title}>Opening Clarity…</Text>
          )
        ) : (
          <Animated.View style={[appStyles.flow, { opacity }]}>
            {!book && page !== 'files' && (
              <Setup
                date={date}
                onReady={(next) => void replace(next)}
                onRestore={() => navigate('files')}
              />
            )}
            {book && budget && page === 'today' && (
              <Today
                budget={budget}
                highlight={motion && message.startsWith('Payment saved.')}
                log={() => navigate('purchase')}
                check={() => navigate('check')}
                plan={() => navigate('plan')}
              />
            )}
            {book && budget && purchase && (
              <Purchase
                book={book}
                budget={budget}
                busy={busy}
                motion={motion}
                checking={page === 'check'}
                onSave={(operation) => void save(operation)}
              />
            )}
            {budget && page === 'activity' && (
              <Activity budget={budget} busy={busy} onSave={saveCommand}
                showForm={() => scroll.current?.scrollTo({ y: 0, animated: false })} />
            )}
            {budget && page === 'plan' && (
              <Plan
                budget={budget}
                busy={busy}
                onSave={saveCommand}
                reminders={reminders}
                showForm={() =>
                  scroll.current?.scrollTo({ y: 0, animated: false })
                }
              />
            )}
            {page === 'files' && (
              <Files
                book={book}
                budget={budget}
                busy={busy}
                replace={replace}
                run={run}
              />
            )}
            {!book && page === 'files' && (
              <Button
                label="Back to setup"
                secondary
                disabled={busy}
                onPress={() => navigate('today')}
              />
            )}
          </Animated.View>
        )}
      </ScrollView>
      {book && budget && !purchase && (
        <View style={appStyles.tabs}>
          {tabs.map(([key, label]) => (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: key === page }}
              disabled={busy}
              onPress={() => navigate(key)}
              style={({ pressed }) => [
                appStyles.tab,
                page === key && appStyles.active,
                pressed && styles.pressed,
              ]}
            >
              <Text style={appStyles.tabLabel}>{label}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </SafeAreaView>
  );
}

const appStyles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    minHeight: 53,
    backgroundColor: color.surface,
    borderBottomWidth: 1,
    borderColor: color.line,
  },
  brand: { color: color.green, fontSize: 21, fontWeight: '700' },
  flow: { gap: 13 },
  tabs: {
    flexDirection: 'row',
    padding: 5,
    columnGap: 3,
    backgroundColor: color.surface,
    borderTopWidth: 1,
    borderColor: color.line,
  },
  tab: {
    flex: 1,
    minHeight: 48,
    padding: 3,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  active: { backgroundColor: color.mint },
  tabLabel: {
    color: color.ink,
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 13,
  },
});
