import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue } from 'react-native';

/** SF Symbols on iOS, Material Symbols on Android. */
const ICONS = {
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  shifts: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  history: { ios: 'list.bullet.rectangle', android: 'receipt_long', web: 'receipt_long' },
  profile: { ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' },
  in: { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' },
  out: { ios: 'stop.fill', android: 'stop', web: 'stop' },
  break: { ios: 'cup.and.saucer', android: 'coffee', web: 'coffee' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  warning: { ios: 'exclamationmark.triangle', android: 'warning', web: 'warning' },
  offline: { ios: 'wifi.slash', android: 'wifi_off', web: 'wifi_off' },
  place: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  camera: { ios: 'camera', android: 'photo_camera', web: 'photo_camera' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  edit: { ios: 'pencil', android: 'edit', web: 'edit' },
} satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof ICONS;

type Props = { name: IconName; color: ColorValue; size?: number };

export function Icon({ name, color, size = 22 }: Props) {
  return <SymbolView name={ICONS[name]} tintColor={color} size={size} />;
}
