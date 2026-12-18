import { Image } from 'expo-image';
import { router } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconButton } from '../../components/icon-button';
import { Text } from '../../components/text';
import { radius, space, useTheme } from '../../theme/theme';

type Props = PropsWithChildren<{ title: string; text: string; canGoBack?: boolean }>;

export function AuthScreen({ title, text, canGoBack, children }: Props) {
  const { colors } = useTheme();
  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {canGoBack ? (
            <IconButton icon="back" label="Back" onPress={() => router.back()} />
          ) : (
            <Image source={require('../../../assets/images/icon.png')} style={styles.logo} />
          )}
          <View style={styles.intro}>
            <Text variant="title" accessibilityRole="header">
              {title}
            </Text>
            <Text color="muted">{text}</Text>
          </View>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, padding: space.xl, paddingTop: space.xxl, gap: space.lg },
  logo: { width: 64, height: 64, borderRadius: radius.lg },
  intro: { gap: space.xs, marginBottom: space.sm },
});
