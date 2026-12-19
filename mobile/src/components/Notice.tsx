import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, space, tones, type } from '../theme';
import { Icon } from './Icon';

type Props = {
  tone: 'error' | 'warning';
  title?: string;
  children: ReactNode;
};

/** A message box with an icon: red for errors and blocked photos, amber for warnings. */
export function Notice({ tone, title, children }: Props) {
  const { main, soft } = tones[tone === 'error' ? 'bad' : 'okay'];
  return (
    <View style={[styles.box, { backgroundColor: soft }]} accessibilityRole={tone === 'error' ? 'alert' : undefined}>
      <View style={[styles.icon, { backgroundColor: main }]}>
        <Icon name="alert" size={16} color={colors.onBrand} />
      </View>
      <View style={styles.texts}>
        {title ? <Text style={[type.bodyStrong, { color: main }]}>{title}</Text> : null}
        <Text style={[type.small, styles.text]}>{children}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', gap: space.md, borderRadius: radius.md, padding: space.lg },
  icon: { width: 24, height: 24, borderRadius: radius.round, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, gap: 2 },
  text: { color: colors.ink },
});
