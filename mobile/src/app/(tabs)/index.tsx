import { Alert, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { messageOf } from '../../api/errors';
import { Button } from '../../components/button';
import { LoadState } from '../../components/load-state';
import { Notice } from '../../components/notice';
import { Text } from '../../components/text';
import { useSession } from '../../features/auth/session';
import { BreakCard } from '../../features/clock/break-card';
import { Dial } from '../../features/clock/dial';
import { checkBreaks, dialSegments, measure } from '../../features/clock/math';
import { PlanCard } from '../../features/clock/plan-card';
import { useClockAction, useToday } from '../../features/clock/use-today';
import { formatClock, formatLongDay, formatMinutes, formatTime } from '../../lib/time';
import { useOnline } from '../../lib/use-online';
import { useRefresh } from '../../lib/use-refresh';
import { space, useTheme } from '../../theme/theme';

export default function ClockScreen() {
  const { colors } = useTheme();
  const { session } = useSession();
  const { query, today, now } = useToday();
  const action = useClockAction();
  const refresh = useRefresh(query.refetch);
  const online = useOnline();

  if (!today) {
    return (
      <SafeAreaView edges={['top']} style={styles.screen}>
        <View style={styles.content}>
          <LoadState
            what="Your clock"
            error={query.error}
            isFetching={query.isFetching}
            onRetry={() => void query.refetch()}
            skeletons={[60, 290, 54, 110]}
          />
        </View>
      </SafeAreaView>
    );
  }

  const { open_entry: entry, entries, break_rules: rules } = today;
  const times = entries.map((item) => measure(item, now));
  const current = entry ? measure(entry, now) : null;
  const onBreak = current?.runningBreak ?? null;
  const totalMs = times.reduce((sum, item) => sum + item.workMs, 0);
  const deducted = entries.reduce((sum, item) => sum + item.break_deduction_minutes, 0);
  const workedMinutes = Math.max(0, Math.floor(totalMs / 60_000) - deducted);
  const shift = entry?.shift ?? entries.at(-1)?.shift ?? today.shifts[0] ?? null;
  const check = checkBreaks(rules, current?.workMs ?? 0, current?.breakMs ?? 0);
  const { segments, plannedEnd } = dialSegments(entries, shift, now);

  const state = onBreak
    ? { label: 'On a break', time: formatClock(current?.runningBreakMs ?? 0), color: 'pause' }
    : entry
      ? { label: 'Working', time: formatClock(current?.workMs ?? 0), color: 'work' }
      : {
          label: entries.length > 0 ? 'Done for now' : 'Not clocked in',
          // What counts: the missing breaks are already taken off.
          time: formatClock(Math.max(0, totalMs - deducted * 60_000)),
          color: 'muted',
        };
  const detail = onBreak
    ? `since ${formatTime(onBreak.start_at)}`
    : entry
      ? `since ${formatTime(entry.clock_in)}`
      : formatTime(now);

  const busy = (type: string) => action.isPending && action.variables.type === type;

  const confirmClockOut = () => {
    const warning = check && check.missing > 0;
    Alert.alert(
      'Clock out?',
      warning
        ? `Your break is too short. ${formatMinutes(check.missing)} of your working time will not be counted.`
        : onBreak
          ? 'This also ends your break.'
          : `You have worked ${formatMinutes(Math.floor((current?.workMs ?? 0) / 60_000))}.`,
      [
        { text: warning ? 'Keep working' : 'Cancel', style: 'cancel' },
        { text: 'Clock out', onPress: () => action.mutate({ type: 'clock-out' }) },
      ],
    );
  };

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl {...refresh} tintColor={colors.muted} />}
      >
        <View>
          <Text variant="small" color="muted">
            {formatLongDay(now)}
          </Text>
          <Text variant="title" accessibilityRole="header">
            {`Hello, ${session?.user.name.split(' ')[0] ?? ''}`}
          </Text>
        </View>

        {!online && (
          <Notice
            tone="pause"
            icon="offline"
            text={
              entry
                ? 'You are offline. Your clock keeps running; connect to change it.'
                : 'You are offline. Connect to clock in.'
            }
          />
        )}
        {action.isError && (
          <Notice tone="alert" icon="warning" text={messageOf(action.error)} />
        )}

        <Dial segments={segments} plannedEnd={plannedEnd} label={`${state.label}, ${state.time}`}>
          <Text variant="strong" color={state.color as 'work' | 'pause' | 'muted'}>
            {state.label}
          </Text>
          <Text variant="timer">{state.time}</Text>
          <Text variant="small" color="muted">
            {detail}
          </Text>
        </Dial>

        {!entry ? (
          <Button
            label={entries.length > 0 ? 'Clock in again' : 'Clock in'}
            icon="in"
            variant="work"
            disabled={!online}
            loading={busy('clock-in')}
            onPress={() => action.mutate({ type: 'clock-in' })}
          />
        ) : (
          <View style={styles.buttons}>
            <View style={styles.button}>
              {onBreak ? (
                <Button
                  label="End break"
                  icon="in"
                  variant="work"
                  disabled={!online || busy('clock-out')}
                  loading={busy('end-break')}
                  onPress={() => action.mutate({ type: 'end-break', breakId: onBreak.id })}
                />
              ) : (
                <Button
                  label="Start break"
                  icon="break"
                  variant="pause"
                  disabled={!online || busy('clock-out')}
                  loading={busy('start-break')}
                  onPress={() => action.mutate({ type: 'start-break', entryId: entry.id })}
                />
              )}
            </View>
            <View style={styles.button}>
              <Button
                label="Clock out"
                icon="out"
                variant="primary"
                disabled={!online || busy('start-break') || busy('end-break')}
                loading={busy('clock-out')}
                onPress={confirmClockOut}
              />
            </View>
          </View>
        )}

        <PlanCard shift={shift} entries={entries} workedMinutes={workedMinutes} />
        {check && (entry || entries.length === 0) && (
          <BreakCard check={check} isWorking={entry !== null} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: space.lg, gap: space.lg },
  buttons: { flexDirection: 'row', gap: space.md },
  button: { flex: 1 },
});
