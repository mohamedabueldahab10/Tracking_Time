import { StyleSheet, View } from 'react-native';
import type { Shift } from '../../api/types';
import { Card } from '../../components/card';
import { Icon } from '../../components/icon';
import { Pill } from '../../components/pill';
import { Text } from '../../components/text';
import {
  formatDayNumber,
  formatMinutes,
  formatMonth,
  formatTime,
  formatWeekday,
} from '../../lib/time';
import { radius, space, useTheme } from '../../theme/theme';

export function ShiftCard({ shift, isToday }: { shift: Shift; isToday: boolean }) {
  const { colors } = useTheme();
  const minutes = (Date.parse(shift.planned_end) - Date.parse(shift.planned_start)) / 60_000;

  return (
    <Card style={styles.card}>
      <View style={[styles.date, { backgroundColor: isToday ? colors.brand : colors.sunken }]}>
        <Text variant="heading" color={isToday ? 'onBrand' : 'text'}>
          {formatDayNumber(shift.planned_start)}
        </Text>
        <Text variant="small" color={isToday ? 'onBrand' : 'muted'}>
          {formatMonth(shift.planned_start)}
        </Text>
      </View>
      <View style={styles.main}>
        <View style={styles.row}>
          <Text variant="small" color="muted">
            {formatWeekday(shift.planned_start)}
          </Text>
          {isToday && <Pill tone="work" label="Today" />}
        </View>
        <Text variant="strong">
          {`${formatTime(shift.planned_start)} – ${formatTime(shift.planned_end)}`}
        </Text>
        <View style={styles.row}>
          <Icon name="place" color={colors.muted} size={16} />
          <Text variant="small" color="muted">
            {`${shift.location}, ${formatMinutes(minutes)}`}
          </Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', padding: space.md },
  date: {
    width: 60,
    height: 68,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  main: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
