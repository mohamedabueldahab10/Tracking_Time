import { StyleSheet, View } from 'react-native';
import { radius, space, useTheme } from '../theme/theme';
import { Icon, type IconName } from './icon';
import { Text } from './text';

type Tone = 'work' | 'pause' | 'alert';

export function Pill({ tone, label, icon }: { tone: Tone; label: string; icon?: IconName }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: colors[`${tone}Soft`] }]}>
      {icon && <Icon name={icon} color={colors[tone]} size={14} />}
      <Text variant="small" color={tone}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.xs,
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
});
