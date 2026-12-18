import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LoadState } from '../../components/load-state';
import { Message } from '../../components/message';
import { Text } from '../../components/text';
import { ShiftCard } from '../../features/shifts/shift-card';
import { useShifts } from '../../features/shifts/use-shifts';
import { cairoDay, formatMinutes } from '../../lib/time';
import { useCairoDay } from '../../lib/use-cairo-day';
import { useRefresh } from '../../lib/use-refresh';
import { space, useTheme } from '../../theme/theme';

export default function ShiftsScreen() {
  const { colors } = useTheme();
  const { data, error, isFetching, refetch } = useShifts();
  const refresh = useRefresh(refetch);
  const today = useCairoDay();
  // A saved list can still hold shifts of earlier days.
  const shifts = data?.filter((shift) => cairoDay(shift.planned_start) >= today);
  const minutes = shifts?.reduce(
    (sum, shift) => sum + (Date.parse(shift.planned_end) - Date.parse(shift.planned_start)) / 60_000,
    0,
  );

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <FlatList
        data={shifts}
        keyExtractor={(shift) => shift.id}
        renderItem={({ item }) => (
          <ShiftCard shift={item} isToday={cairoDay(item.planned_start) === today} />
        )}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl {...refresh} tintColor={colors.muted} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text variant="title" accessibilityRole="header">
              Shifts
            </Text>
            {shifts && minutes ? (
              <Text color="muted">
                {`${shifts.length} in the next two weeks, ${formatMinutes(minutes)}`}
              </Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          shifts ? (
            <Message
              icon="shifts"
              title="No shifts planned"
              text="Your manager has not planned the next two weeks yet."
            />
          ) : (
            <LoadState
              what="Your shifts"
              error={error}
              isFetching={isFetching}
              onRetry={() => void refetch()}
              skeletons={[92, 92, 92, 92, 92]}
            />
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: space.lg, gap: space.md },
  header: { marginBottom: space.xs },
});
