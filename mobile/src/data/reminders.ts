import * as Notifications from 'expo-notifications';
import { addDays } from '../domain/engine.ts';
import type { Budget } from '../domain/types.ts';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function syncReminders(budget: Budget, request = false) {
  const channelId = 'bills';
  await Notifications.setNotificationChannelAsync(channelId, {
    name: 'Bill reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
  const desired = new Map<string, { date: Date }>();
  const bills = new Map(budget.bills.map((rule) => [rule.id, rule]));
  for (const reserve of budget.reserves) {
    const days = reserve.ruleId
      ? bills.get(reserve.ruleId)?.reminderDays
      : undefined;
    if (reserve.balance <= 0 || days == null) continue;
    const date = new Date(addDays(reserve.due, -days) + 'T09:00:00+08:00');
    if (date.getTime() > Date.now())
      desired.set('clarity-' + reserve.id, { date });
  }
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted && request && desired.size)
    permission = await Notifications.requestPermissionsAsync();
  const retained = new Set<string>();
  for (const item of scheduled) {
    if (!item.identifier.startsWith('clarity-')) continue;
    const target = desired.get(item.identifier);
    if (
      permission.granted &&
      target &&
      item.content.data?.when === target.date.getTime()
    )
      retained.add(item.identifier);
    else await Notifications.cancelScheduledNotificationAsync(item.identifier);
  }
  if (!permission.granted) return desired.size === 0;
  for (const [identifier, target] of desired) {
    if (retained.has(identifier)) continue;
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: {
        title: 'Clarity bill reminder',
        body: 'A bill is coming up. Open Your plan to review it.',
        data: { when: target.date.getTime() },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: target.date,
        channelId,
      },
    });
  }
  return true;
}
