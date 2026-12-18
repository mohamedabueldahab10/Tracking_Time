import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import Storage from 'expo-sqlite/kv-store';
import { useEffect } from 'react';
import type { BreakRule, Shift, TimeEntry } from '../../api/types';
import { createStore } from '../../lib/store';
import { planReminders } from './plan-reminders';

const CHANNEL = 'reminders';
const KEY = 'reminders';

const enabled = createStore(Storage.getItemSync(KEY) === 'on');
export const useRemindersOn = enabled.useValue;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Returns false when the phone does not allow notifications. */
export async function setReminders(on: boolean): Promise<boolean> {
  if (on) {
    // Android only shows the permission question after a channel exists.
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Shifts and breaks',
      importance: AndroidImportance.HIGH,
    });
    const { granted } = await Notifications.requestPermissionsAsync();
    if (!granted) return false;
  } else {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }
  Storage.setItemSync(KEY, on ? 'on' : 'off');
  enabled.set(on);
  return true;
}

type Plan = [shifts: Shift[], entry: TimeEntry | null, rules: BreakRule[]];

let queue = Promise.resolve();

/** Replaces all planned reminders. One after another, so two updates never mix. */
function schedule(...plan: Plan): void {
  queue = queue
    .then(async () => {
      await Notifications.cancelAllScheduledNotificationsAsync();
      for (const { at, title, body } of planReminders(...plan, Date.now())) {
        await Notifications.scheduleNotificationAsync({
          content: { title, body },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: at,
            channelId: CHANNEL,
          },
        });
      }
    })
    // A reminder that cannot be planned must not stop the app.
    .catch(() => undefined);
}

export function useReminders(...[shifts, entry, rules]: Partial<Plan>): void {
  const on = useRemindersOn();
  useEffect(() => {
    if (on && shifts && entry !== undefined && rules) schedule(shifts, entry, rules);
  }, [on, shifts, entry, rules]);
}

/** On sign-out, so the next person does not get these reminders. */
export const clearReminders = () => Notifications.cancelAllScheduledNotificationsAsync();
