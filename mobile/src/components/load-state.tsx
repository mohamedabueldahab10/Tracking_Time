import { StyleSheet, View } from 'react-native';
import { messageOf } from '../api/errors';
import { useOnline } from '../lib/use-online';
import { space } from '../theme/theme';
import { Message } from './message';
import { SkeletonList } from './skeleton';

type Props = {
  what: string;
  error: Error | null;
  isFetching: boolean;
  onRetry: () => void;
  skeletons: number[];
};

/** Shown while a screen has no data at all: loading, offline or failed. */
export function LoadState({ what, error, isFetching, onRetry, skeletons }: Props) {
  const online = useOnline();
  if (error) {
    return (
      <Message
        icon="warning"
        title={`${what} did not load`}
        text={messageOf(error)}
        action={{ label: 'Try again', loading: isFetching, onPress: onRetry }}
      />
    );
  }
  if (!online) {
    return (
      <Message
        icon="offline"
        title="You are offline"
        text={`${what} will load when you are connected again.`}
      />
    );
  }
  return (
    <View style={styles.list}>
      {skeletons.map((height, index) => (
        <SkeletonList key={index} count={1} height={height} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ list: { gap: space.md } });
