import { Pressable, StyleSheet } from 'react-native';
import { radius, useTheme } from '../theme/theme';
import { Icon, type IconName } from './icon';

type Props = { icon: IconName; label: string; onPress: () => void; color?: string; fill?: string };

export function IconButton({ icon, label, onPress, color, fill }: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: fill ?? colors.sunken, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Icon name={icon} color={color ?? colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
