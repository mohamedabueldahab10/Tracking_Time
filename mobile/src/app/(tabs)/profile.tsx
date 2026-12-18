import { useMutation } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { messageOf } from '../../api/errors';
import { Button } from '../../components/button';
import { Card } from '../../components/card';
import { Chip } from '../../components/chip';
import { Notice } from '../../components/notice';
import { Text } from '../../components/text';
import { signOut, useSession } from '../../features/auth/session';
import { Avatar } from '../../features/profile/avatar';
import { changeAvatar } from '../../features/profile/change-avatar';
import { clearReminders, setReminders, useRemindersOn } from '../../features/reminders/reminders';
import { useOnline } from '../../lib/use-online';
import { setThemePreference, space, useTheme, type ThemePreference } from '../../theme/theme';

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const ROLES = { employee: 'Employee', manager: 'Manager', admin: 'Admin' };

export default function ProfileScreen() {
  const { session } = useSession();
  const { colors, preference } = useTheme();
  const remindersOn = useRemindersOn();
  const online = useOnline();
  const [blocked, setBlocked] = useState(false);
  const picture = useMutation({ networkMode: 'always', mutationFn: changeAvatar });

  if (!session) return null;
  const { user } = session;

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.person}>
          <Avatar user={user} />
          <View style={styles.main}>
            <Text variant="heading" accessibilityRole="header">
              {user.name}
            </Text>
            <Text variant="small" color="muted">
              {user.email}
            </Text>
            <Text variant="small" color="muted">
              {`${ROLES[user.role]}, ${user.weekly_target_hours} h a week`}
            </Text>
          </View>
        </View>
        {picture.isError && (
          <Notice tone="alert" icon="warning" text={messageOf(picture.error)} />
        )}
        <Button
          variant="secondary"
          icon="camera"
          label={user.avatar_url ? 'Change picture' : 'Add a picture'}
          disabled={!online}
          loading={picture.isPending}
          onPress={() => picture.mutate()}
        />

        <Card>
          <View style={styles.row}>
            <View style={styles.main}>
              <Text variant="strong">Reminders</Text>
              <Text variant="small" color="muted">
                15 minutes before a shift, and before your break is due.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Reminders"
              value={remindersOn}
              onValueChange={(on) => void setReminders(on).then((ok) => setBlocked(!ok))}
              trackColor={{ true: colors.work, false: colors.border }}
              thumbColor={colors.surface}
            />
          </View>
          {blocked && (
            <Notice
              tone="pause"
              icon="warning"
              text="Notifications are off for this app. Allow them in the settings of your phone."
            />
          )}
        </Card>

        <Card>
          <Text variant="strong">Appearance</Text>
          <View style={styles.chips}>
            {THEMES.map(({ value, label }) => (
              <Chip
                key={value}
                label={label}
                selected={preference === value}
                onPress={() => setThemePreference(value)}
              />
            ))}
          </View>
        </Card>

        <Button
          variant="secondary"
          label="Sign out"
          onPress={() => {
            void clearReminders();
            void signOut();
          }}
        />
        <Text variant="small" color="muted" style={styles.version}>
          {`Version ${Constants.expoConfig?.version ?? '-'}`}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: space.lg, gap: space.lg },
  person: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  main: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  chips: { flexDirection: 'row', gap: space.sm },
  version: { textAlign: 'center' },
});
