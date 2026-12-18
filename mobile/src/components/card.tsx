import { StyleSheet, View, type ViewProps } from 'react-native';
import { radius, space, useTheme } from '../theme/theme';

export function Card({ style, ...props }: ViewProps) {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.card, { backgroundColor: colors.surface }, style]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: space.lg, gap: space.md },
});
