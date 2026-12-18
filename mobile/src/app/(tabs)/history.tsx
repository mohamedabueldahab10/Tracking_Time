import { RefreshControl, SectionList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/button';
import { LoadState } from '../../components/load-state';
import { Message } from '../../components/message';
import { Text } from '../../components/text';
import { useSession } from '../../features/auth/session';
import { DayCard } from '../../features/history/day-card';
import type { HistoryWeek } from '../../features/history/group-weeks';
import { useHistory } from '../../features/history/use-history';
import { formatDate, formatMinutes } from '../../lib/time';
import { useOnline } from '../../lib/use-online';
import { useRefresh } from '../../lib/use-refresh';
import { radius, space, useTheme } from '../../theme/theme';

function WeekHeader({ week, targetHours }: { week: HistoryWeek; targetHours: number }) {
  const { colors } = useTheme();
  const share = targetHours > 0 ? Math.min(1, week.workedMinutes / (targetHours * 60)) : 1;
  return (
    <View style={styles.week}>
      <View style={styles.row}>
        <Text variant="heading">{`${formatDate(week.start)} – ${formatDate(week.end)}`}</Text>
        <Text variant="strong">{formatMinutes(week.workedMinutes)}</Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.sunken }]}>
        <View
          style={[styles.progress, { width: `${share * 100}%`, backgroundColor: colors.work }]}
        />
      </View>
      <View style={styles.row}>
        <Text variant="small" color="muted">
          {`Target ${targetHours} h`}
        </Text>
        {week.overtimeMinutes > 0 && (
          <Text variant="small" color="link">
            {`${formatMinutes(week.overtimeMinutes)} overtime`}
          </Text>
        )}
      </View>
    </View>
  );
}

export default function HistoryScreen() {
  const { colors } = useTheme();
  const target = useSession().session?.user.weekly_target_hours ?? 40;
  const { query, weeks, loadedFrom } = useHistory();
  const refresh = useRefresh(query.refetch);
  const online = useOnline();

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <SectionList
        sections={weeks ?? []}
        keyExtractor={(day) => day.day}
        renderItem={({ item }) => <DayCard day={item} />}
        renderSectionHeader={({ section }) => <WeekHeader week={section} targetHours={target} />}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl {...refresh} tintColor={colors.muted} />}
        ListHeaderComponent={
          <Text variant="title" accessibilityRole="header">
            History
          </Text>
        }
        ListEmptyComponent={
          weeks && loadedFrom ? (
            <Message
              icon="history"
              title="No entries yet"
              text={`Nothing was recorded since ${formatDate(loadedFrom)}.`}
            />
          ) : (
            <LoadState
              what="Your history"
              error={query.error}
              isFetching={query.isFetching}
              onRetry={() => void query.refetch()}
              skeletons={[70, 96, 96, 96, 96]}
            />
          )
        }
        ListFooterComponent={
          weeks && query.hasNextPage ? (
            <Button
              variant="plain"
              label="Show earlier weeks"
              disabled={!online}
              loading={query.isFetchingNextPage}
              onPress={() => void query.fetchNextPage()}
            />
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: space.lg, gap: space.md },
  week: { gap: space.sm, marginTop: space.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  track: { height: 8, borderRadius: radius.full, overflow: 'hidden' },
  progress: { height: '100%', borderRadius: radius.full },
});
