import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, shadow, space, type } from '../theme';
import { Icon, type IconName } from './Icon';

type Props = {
  title?: string;
  icon?: IconName; // a small icon tile in front of the title
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** A white card with rounded corners and a soft shadow. Most of the app is built from these. */
export function Card({ title, icon, children, style }: Props) {
  return (
    <View style={[styles.card, style]}>
      {title ? (
        <View style={styles.header}>
          {icon ? (
            <View style={styles.iconTile}>
              <Icon name={icon} size={18} color={colors.brandDeep} />
            </View>
          ) : null}
          <Text style={[type.heading, styles.title]} accessibilityRole="header">
            {title}
          </Text>
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: space.xl,
    gap: space.lg,
    ...shadow.card,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.tint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1 },
});
