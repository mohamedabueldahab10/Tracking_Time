import { Text as NativeText, StyleSheet, type TextProps } from 'react-native';
import { fonts, useTheme, type Colors } from '../theme/theme';

type Props = TextProps & { variant?: keyof typeof variants; color?: keyof Colors };

export function Text({ variant = 'body', color = 'text', style, ...props }: Props) {
  const { colors } = useTheme();
  return <NativeText style={[variants[variant], { color: colors[color] }, style]} {...props} />;
}

const variants = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5 },
  heading: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  strong: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23 },
  timer: {
    fontFamily: fonts.semibold,
    fontSize: 44,
    lineHeight: 52,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  small: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19 },
});
