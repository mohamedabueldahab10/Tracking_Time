import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import type { User } from '../../api/types';
import { Text } from '../../components/text';
import { radius, useTheme } from '../../theme/theme';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');

export function Avatar({ user }: { user: User }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.avatar, { backgroundColor: colors.brand }]}>
      <Text variant="title" color="onBrand">
        {initials(user.name)}
      </Text>
      {/* Over the initials, which show again when the link is too old. */}
      {user.avatar_url && (
        <Image
          source={{ uri: user.avatar_url }}
          accessibilityLabel="Your picture"
          style={StyleSheet.absoluteFill}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: 88,
    height: 88,
    borderRadius: radius.full,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
