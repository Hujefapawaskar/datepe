import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '../theme';

type Props = {
  children?: ReactNode;
  color?: string; // colour of the corner marks
  inset?: number; // how far the marks sit from the edges
  style?: StyleProp<ViewStyle>;
};

const SIZE = 18; // length of each corner mark
const LINE = 1.5; // thickness of the marks

/** Four thin corner marks around its content, like a camera's viewfinder. Only decoration. */
export function Viewfinder({ children, color = colors.ink, inset = 0, style }: Props) {
  const mark = { borderColor: color, width: SIZE, height: SIZE };
  return (
    <View style={style}>
      {children}
      {/* pointerEvents: 'none' means the marks never catch taps meant for what's underneath */}
      <View style={[StyleSheet.absoluteFill, styles.passThrough]}>
        <View style={[styles.mark, mark, { top: inset, left: inset, borderTopWidth: LINE, borderLeftWidth: LINE }]} />
        <View style={[styles.mark, mark, { top: inset, right: inset, borderTopWidth: LINE, borderRightWidth: LINE }]} />
        <View style={[styles.mark, mark, { bottom: inset, left: inset, borderBottomWidth: LINE, borderLeftWidth: LINE }]} />
        <View style={[styles.mark, mark, { bottom: inset, right: inset, borderBottomWidth: LINE, borderRightWidth: LINE }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  passThrough: { pointerEvents: 'none' },
  mark: { position: 'absolute' },
});
