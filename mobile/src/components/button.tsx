import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { radius, space, useTheme } from '../theme/theme';
import { Icon, type IconName } from './icon';
import { Text } from './text';

type Props = {
  label: string;
  onPress: () => void;
  /** Work and pause match the state that the button starts. */
  variant?: 'primary' | 'work' | 'pause' | 'secondary' | 'plain';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
};

export function Button({ label, onPress, variant = 'primary', icon, loading, disabled }: Props) {
  const { colors } = useTheme();
  const look = {
    primary: { color: 'onBrand', background: colors.brand, border: colors.brand },
    work: { color: 'onWork', background: colors.work, border: colors.work },
    pause: { color: 'onPause', background: colors.pause, border: colors.pause },
    secondary: { color: 'text', background: colors.surface, border: colors.border },
    plain: { color: 'link', background: 'transparent', border: 'transparent' },
  } as const;
  const { color, background, border } = look[variant];
  const isOff = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isOff, busy: loading }}
      disabled={isOff}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: background, borderColor: border },
        { opacity: pressed ? 0.75 : disabled ? 0.45 : 1 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors[color]} />
      ) : (
        icon && <Icon name={icon} color={colors[color]} size={20} />
      )}
      <Text variant="strong" color={color}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 54,
    paddingHorizontal: space.lg,
    borderRadius: radius.full,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
});
