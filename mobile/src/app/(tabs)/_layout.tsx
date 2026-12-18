import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../../components/icon';
import { useToday } from '../../features/clock/use-today';
import { useReminders } from '../../features/reminders/reminders';
import { useShifts } from '../../features/shifts/use-shifts';
import { fonts, useTheme } from '../../theme/theme';

const tabIcon = (name: IconName) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <Icon name={name} color={color} size={26} />;
  };

/** Draws nothing. Kept apart, because the running clock would redraw the tabs every second. */
function Reminders() {
  const today = useToday().query.data;
  useReminders(useShifts().data, today?.open_entry, today?.break_rules);
  return null;
}

export default function TabsLayout() {
  const { colors } = useTheme();
  const { bottom } = useSafeAreaInsets();

  return (
    <>
      <Reminders />
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.background },
          tabBarActiveTintColor: colors.brand,
          tabBarInactiveTintColor: colors.muted,
          tabBarStyle: {
            height: 68 + bottom,
            paddingTop: 8,
            paddingBottom: 8 + bottom,
            backgroundColor: colors.surface,
            borderTopWidth: 0,
            elevation: 0,
          },
          tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 12 },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Clock', tabBarIcon: tabIcon('clock') }} />
        <Tabs.Screen name="shifts" options={{ title: 'Shifts', tabBarIcon: tabIcon('shifts') }} />
        <Tabs.Screen
          name="history"
          options={{ title: 'History', tabBarIcon: tabIcon('history') }}
        />
        <Tabs.Screen
          name="profile"
          options={{ title: 'Profile', tabBarIcon: tabIcon('profile') }}
        />
      </Tabs>
    </>
  );
}
