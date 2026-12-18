import { StyleSheet, View } from 'react-native';
import type { Shift, TimeEntry } from '../../api/types';
import { Card } from '../../components/card';
import { Icon } from '../../components/icon';
import { Pill } from '../../components/pill';
import { Text } from '../../components/text';
import { formatMinutes, formatTime } from '../../lib/time';
import { space, useTheme } from '../../theme/theme';

type Props = { shift: Shift | null; entries: TimeEntry[]; workedMinutes: number };

/** Today's plan and what really happened, side by side. */
export function PlanCard({ shift, entries, workedMinutes }: Props) {
  const { colors } = useTheme();
  const first = entries[0];
  const last = entries.at(-1);
  const late = entries.find((entry) => entry.late_minutes > 0)?.late_minutes;

  return (
    <Card>
      <View style={styles.columns}>
        <View style={styles.column}>
          <Text variant="small" color="muted">
            Planned
          </Text>
          {shift ? (
            <>
              <Text variant="strong">
                {`${formatTime(shift.planned_start)} – ${formatTime(shift.planned_end)}`}
              </Text>
              <Text variant="small" color="muted">
                {formatMinutes(
                  (Date.parse(shift.planned_end) - Date.parse(shift.planned_start)) / 60_000,
                )}
              </Text>
            </>
          ) : (
            <Text variant="strong">No shift</Text>
          )}
        </View>
        <View style={[styles.rule, { backgroundColor: colors.border }]} />
        <View style={styles.column}>
          <Text variant="small" color="muted">
            Actual
          </Text>
          {first && last ? (
            <>
              <Text variant="strong">
                {`${formatTime(first.clock_in)} – ${last.clock_out ? formatTime(last.clock_out) : 'now'}`}
              </Text>
              <Text variant="small" color="muted">
                {`${formatMinutes(workedMinutes)} worked`}
              </Text>
            </>
          ) : (
            <Text variant="strong">Not started</Text>
          )}
        </View>
      </View>
      {(shift || late) && (
        <View style={styles.footer}>
          {shift && (
            <View style={styles.place}>
              <Icon name="place" color={colors.muted} size={16} />
              <Text variant="small" color="muted">
                {shift.location}
              </Text>
            </View>
          )}
          {late ? <Pill tone="alert" label={`${formatMinutes(late)} late`} /> : null}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', gap: space.lg },
  column: { flex: 1, gap: 2 },
  rule: { width: 1 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  place: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
