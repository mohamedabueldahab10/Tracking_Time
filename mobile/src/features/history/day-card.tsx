import { StyleSheet, View } from 'react-native';
import type { EntryStatus, TimeEntry } from '../../api/types';
import { Card } from '../../components/card';
import { Pill } from '../../components/pill';
import { Text } from '../../components/text';
import { formatDate, formatMinutes, formatTime, formatWeekday } from '../../lib/time';
import { space } from '../../theme/theme';
import type { HistoryDay } from './group-weeks';

const STATUS: Record<EntryStatus, { tone: 'work' | 'pause' | 'alert'; label: string }> = {
  pending: { tone: 'pause', label: 'Pending' },
  approved: { tone: 'work', label: 'Approved' },
  corrected: { tone: 'alert', label: 'Corrected' },
};

function Entry({ entry }: { entry: TimeEntry }) {
  const details = [
    entry.break_minutes > 0 && `${formatMinutes(entry.break_minutes)} break`,
    entry.break_deduction_minutes > 0 &&
      `${formatMinutes(entry.break_deduction_minutes)} taken off, break too short`,
    entry.late_minutes > 0 && `${formatMinutes(entry.late_minutes)} late`,
  ].filter((part) => part !== false);

  return (
    <View style={styles.entry}>
      <View style={styles.row}>
        <Text variant="small">
          {`${formatTime(entry.clock_in)} – ${entry.clock_out ? formatTime(entry.clock_out) : 'now'}`}
        </Text>
        {entry.clock_out ? (
          <Pill {...STATUS[entry.status]} />
        ) : (
          <Pill tone="work" label="Running" />
        )}
      </View>
      {details.length > 0 && (
        <Text variant="small" color="muted">
          {details.join(', ')}
        </Text>
      )}
      {entry.correction_note && (
        <Text variant="small" color="muted">
          {`Manager's note: ${entry.correction_note}`}
        </Text>
      )}
    </View>
  );
}

export function DayCard({ day }: { day: HistoryDay }) {
  const worked = day.entries.reduce((sum, entry) => sum + entry.worked_minutes, 0);
  return (
    <Card>
      <View style={styles.row}>
        <Text variant="strong">{`${formatWeekday(`${day.day}T12:00:00Z`)}, ${formatDate(day.day)}`}</Text>
        <View style={styles.hours}>
          <Text variant="strong">{formatMinutes(worked)}</Text>
          {day.overtimeMinutes > 0 && (
            <Text variant="small" color="link">
              {`+${formatMinutes(day.overtimeMinutes)} overtime`}
            </Text>
          )}
        </View>
      </View>
      {day.entries.map((entry) => (
        <Entry key={entry.id} entry={entry} />
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hours: { alignItems: 'flex-end' },
  entry: { gap: 2, paddingTop: space.xs },
});
