import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, space, type } from '../theme';

type Props = {
  title?: string;
  label?: string; // a small label above the title, e.g. "Evidence"
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** A paper card with a thin border, an optional small label and a serif title. Most of the app is built from these. */
export function Card({ title, label, children, style }: Props) {
  return (
    <View style={[styles.card, style]}>
      {label || title ? (
        <View style={styles.header}>
          {label ? <Text style={type.label}>{label}</Text> : null}
          {title ? (
            <Text style={type.title} accessibilityRole="header">
              {title}
            </Text>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.paperRaised,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.rule,
    padding: space.xl,
    gap: space.lg,
  },
  header: { gap: space.xs },
});
