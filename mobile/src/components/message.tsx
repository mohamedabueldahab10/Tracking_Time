import { StyleSheet, View } from 'react-native';
import { radius, space, useTheme } from '../theme/theme';
import { Button } from './button';
import { Icon, type IconName } from './icon';
import { Text } from './text';

type Props = {
  icon: IconName;
  title: string;
  text: string;
  action?: { label: string; onPress: () => void; loading?: boolean };
};

/** Fills a screen that has nothing to list: empty, offline or failed. */
export function Message({ icon, title, text, action }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.message}>
      <View style={[styles.icon, { backgroundColor: colors.sunken }]}>
        <Icon name={icon} color={colors.muted} size={30} />
      </View>
      <Text variant="heading" style={styles.centered}>
        {title}
      </Text>
      <Text color="muted" style={styles.centered}>
        {text}
      </Text>
      {action && <Button variant="secondary" {...action} />}
    </View>
  );
}

const styles = StyleSheet.create({
  message: { alignItems: 'center', gap: space.md, padding: space.xxl },
  icon: {
    width: 64,
    height: 64,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: { textAlign: 'center' },
});
