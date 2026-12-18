import { StyleSheet, View } from 'react-native';
import { radius, space, useTheme } from '../theme/theme';
import { Icon, type IconName } from './icon';
import { Text } from './text';

type Props = { tone: 'work' | 'pause' | 'alert'; icon: IconName; text: string };

export function Notice({ tone, icon, text }: Props) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="alert"
      style={[styles.notice, { backgroundColor: colors[`${tone}Soft`] }]}
    >
      <Icon name={icon} color={colors[tone]} size={20} />
      <Text variant="small" color={tone} style={styles.text}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
  },
  text: { flex: 1 },
});
