import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { money } from '../domain/engine.ts';
import { allowance } from '../domain/journal.ts';
import type { Budget } from '../domain/types.ts';
import { Button, Panel, Row, color, styles } from '../ui/controls.tsx';

export function Today({
  budget,
  log,
  check,
  plan,
  highlight,
}: {
  budget: Budget;
  log: () => void;
  check: () => void;
  plan: () => void;
  highlight: boolean;
}) {
  const { pace } = budget;
  const tint = useRef(new Animated.Value(highlight ? 0 : 1)).current;
  useEffect(() => {
    tint.setValue(highlight ? 0 : 1);
    if (!highlight) return;
    const animation = Animated.timing(tint, {
      toValue: 1,
      duration: 420,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [highlight, tint]);
  const backgroundColor = tint.interpolate({
    inputRange: [0, 1],
    outputRange: [color.pale, color.mint],
  });
  return (
    <>
      <Text accessibilityRole="header" style={styles.title}>
        Today
      </Text>
      <Animated.View style={[primary.card, { backgroundColor }]}>
        <Text style={styles.label}>Available today</Text>
        <Text style={styles.large}>{allowance(budget)}</Text>
        <Text style={styles.body}>Next payday {budget.end}</Text>
        <Text style={styles.note}>
          {pace.paused
            ? 'Start a new cycle in Your plan to resume a daily allowance.'
            : 'Based on your recorded balance, money set aside, and days left until payday.'}
        </Text>
      </Animated.View>
      {pace.shortfall > 0 && (
        <Text accessibilityRole="alert" style={styles.error}>
          Your plan is short by {money(pace.shortfall)}. Review your balance and
          commitments.
        </Text>
      )}
      <Button label="Log expense" onPress={log} />
      <Button label="Check a purchase" secondary onPress={check} />
      <Panel>
        <Row label="Flexible money until payday" value={money(pace.F)} />
        <Row
          label="Bills and essentials"
          value={money(
            budget.reserves.reduce((sum, item) => sum + item.balance, 0),
          )}
        />
        <Row
          label="Savings and cushion"
          value={money(
            budget.buckets.reduce(
              (sum, item) => sum + item.balance,
              budget.cushion,
            ),
          )}
        />
        <Button label="Review your plan" secondary onPress={plan} />
      </Panel>
    </>
  );
}

const primary = StyleSheet.create({
  card: {
    backgroundColor: color.mint,
    borderColor: color.line,
    borderWidth: 1,
    borderRadius: 18,
    padding: 19,
    gap: 5,
  },
});
