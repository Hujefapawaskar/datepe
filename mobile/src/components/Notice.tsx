import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, space, tint, type } from '../theme';

type Props = {
  tone: 'error' | 'warning';
  title?: string;
  children: ReactNode;
};

/** A message box with a coloured edge: red for errors and blocked photos, ochre for warnings. */
export function Notice({ tone, title, children }: Props) {
  const color = tone === 'error' ? colors.bad : colors.okay;
  return (
    <View
      style={[styles.box, { backgroundColor: tint(color, '12'), borderLeftColor: color }]}
      accessibilityRole={tone === 'error' ? 'alert' : undefined}
    >
      {title ? <Text style={[type.smallStrong, { color }]}>{title}</Text> : null}
      <Text style={[type.small, styles.text]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderLeftWidth: 3,
    borderTopRightRadius: radius.md,
    borderBottomRightRadius: radius.md,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    gap: space.xs,
  },
  text: { color: colors.ink },
});
