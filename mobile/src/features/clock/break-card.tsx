import { StyleSheet, View } from 'react-native';
import { Card } from '../../components/card';
import { Icon } from '../../components/icon';
import { Text } from '../../components/text';
import { formatMinutes } from '../../lib/time';
import { radius, space, useTheme } from '../../theme/theme';
import type { checkBreaks } from './math';

type Check = NonNullable<ReturnType<typeof checkBreaks>>;

export function BreakCard({ check, isWorking }: { check: Check; isWorking: boolean }) {
  const { colors } = useTheme();
  const { afterMinutes, required, taken, isDue, missing, minutesLeft } = check;
  const enough = taken >= required;
  const left = required - taken;

  const message = enough
    ? 'You have taken your full break.'
    : isDue
      ? `Take ${formatMinutes(left)} more. If you clock out now, ${formatMinutes(missing)} of work is not counted.`
      : isWorking
        ? `The break is due in ${formatMinutes(minutesLeft)} of work.`
        : `Needed after ${formatMinutes(afterMinutes)} of work.`;

  return (
    <Card style={isDue && { backgroundColor: colors.alertSoft }}>
      <View style={styles.row}>
        <Icon
          name={isDue ? 'warning' : enough ? 'check' : 'break'}
          color={isDue ? colors.alert : enough ? colors.work : colors.pause}
        />
        <Text variant="strong" color={isDue ? 'alert' : 'text'} style={styles.title}>
          {`${formatMinutes(required)} break after ${formatMinutes(afterMinutes)}`}
        </Text>
        <Text variant="small" color={isDue ? 'alert' : 'muted'}>
          {`${taken} of ${required} min`}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.sunken }]}>
        <View
          style={[
            styles.progress,
            {
              backgroundColor: enough ? colors.work : colors.pause,
              width: `${Math.min(1, taken / required) * 100}%`,
            },
          ]}
        />
      </View>
      <Text variant="small" color={isDue ? 'alert' : 'muted'}>
        {message}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  title: { flex: 1 },
  track: { height: 8, borderRadius: radius.full, overflow: 'hidden' },
  progress: { height: '100%', borderRadius: radius.full },
});
