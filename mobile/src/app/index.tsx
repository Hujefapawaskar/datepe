import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getHealth } from '../api/photoApi';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { FadeIn } from '../components/FadeIn';
import { Notice } from '../components/Notice';
import { Screen } from '../components/Screen';
import { colors, fonts, radius, shadow, space, type } from '../theme';
import type { HealthInfo } from '../types';

/** What we know about the server. Exactly one of these at a time. */
type ServerState =
  | { status: 'checking' }
  | { status: 'online'; health: HealthInfo }
  | { status: 'offline'; message: string };

/** HOME SCREEN: what the app does, whether the server is reachable, and the two ways to start. */
export default function HomeScreen() {
  const [server, setServer] = useState<ServerState>({ status: 'checking' });
  const [attempt, setAttempt] = useState(0); // increase it to check the server again

  // Runs when the screen opens, and again after each "Check again".
  useEffect(() => {
    let active = true; // ignore the answer if the screen closed in the meantime
    getHealth()
      .then((health) => active && setServer({ status: 'online', health }))
      .catch((error: Error) => active && setServer({ status: 'offline', message: error.message }));
    return () => {
      active = false;
    };
  }, [attempt]);

  function checkAgain() {
    setServer({ status: 'checking' });
    setAttempt((n) => n + 1);
  }

  return (
    <Screen>
      {/* The dark banner at the top, with an example report "printed" on the right. */}
      <FadeIn>
        <LinearGradient colors={[colors.nightRaised, colors.night]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <View style={styles.heroText}>
            <Text style={[type.label, styles.heroLabel]}>Profile photo review</Text>
            <Text style={styles.heroTitle} accessibilityRole="header">
              Is this photo <Text style={styles.heroTitleItalic}>the one?</Text>
            </Text>
            <Text style={styles.heroLead}>
              Get a clear verdict, a rating out of 10, the reasons behind it, and the fixes worth the most points.
            </Text>
          </View>
          <SamplePrint />
        </LinearGradient>
      </FadeIn>

      <ServerStatus server={server} onCheckAgain={checkAgain} />

      <FadeIn delay={90} style={styles.actions}>
        <ActionRow
          number="01"
          title="Rate one photo"
          text="Verdict, rating out of 10, strengths and weaknesses, and how to improve it."
          href="/analyze"
        />
        <ActionRow
          number="02"
          title="Compare 2 or 3 photos"
          text="We rate each photo of you the same way, rank them, and explain the order."
          href="/compare"
          badge="Bonus"
        />
      </FadeIn>

      <FadeIn delay={180}>
        <Card title="How it works">
          <Step number={1} text="We measure the pixels: light, sharpness, size and shape." />
          <Step number={2} text="An AI describes what is in the photo (framing, expression, background). It never rates your looks." />
          <Step number={3} text="Clear rules turn that into a score, double-check the AI, and find the fixes worth the most points." />
        </Card>
      </FadeIn>

      <FadeIn delay={270}>
        <View style={styles.promise}>
          <Text style={styles.promiseTitle} accessibilityRole="header">
            We rate the photo, not you.
          </Text>
          <Text style={type.small}>
            No face recognition, and no judging of looks, age, gender, skin tone or background. Our server keeps photos
            in memory only and never saves them; a smaller copy goes to the AI service so it can describe the photo.
          </Text>
        </View>
      </FadeIn>
    </Screen>
  );
}

/** A small example report, tilted like a printed photo lying on a table. Only an illustration. */
function SamplePrint() {
  return (
    <View
      style={styles.print}
      accessible
      accessibilityLabel="Example report: 6 out of 10, usable but improve it first. Top tip: take off your sunglasses, worth 2.6 points."
    >
      <Text style={type.label}>Example report</Text>
      <View style={styles.printScore}>
        <Text style={[styles.printNumber, { color: colors.okay }]}>6</Text>
        <Text style={type.label}>/ 10</Text>
      </View>
      <Text style={[type.smallStrong, { color: colors.okay }]}>! Usable, but improve it first</Text>
      <View style={styles.printRule} />
      <Badge text="+2.6 points" color={colors.accent} />
      <Text style={[type.small, { color: colors.ink }]}>Take off your sunglasses</Text>
    </View>
  );
}

/**
 * A warning under the banner, shown only when something is wrong.
 * While checking, and when everything works, it shows nothing.
 */
function ServerStatus({ server, onCheckAgain }: { server: ServerState; onCheckAgain: () => void }) {
  if (server.status === 'checking') return null;

  if (server.status === 'offline') {
    return (
      <View style={styles.statusBlock}>
        <Notice tone="error" title="Can't reach the server">
          {server.message}
        </Notice>
        <Button title="Check again" variant="secondary" onPress={onCheckAgain} />
      </View>
    );
  }

  const { health } = server;
  if (health.ai === 'ready') return null;
  return (
    <Notice tone="warning" title="Server online, but the AI is not in use">
      {`${health.aiMessage} Reports will use the technical checks only (light, sharpness, size and shape).`}
    </Notice>
  );
}

type ActionRowProps = { number: string; title: string; text: string; href: Href; badge?: string };

/** One of the two big choices. The arrow circle fills in when you point at it or focus it with the keyboard. */
function ActionRow({ number, title, text, href, badge }: ActionRowProps) {
  const router = useRouter();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const active = hovered || focused;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${text}`}
      onPress={() => router.push(href)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.action,
        active && styles.actionActive,
        pressed && styles.actionPressed,
        focused && styles.focused,
      ]}
    >
      <Text style={styles.actionNumber}>{number}</Text>
      <View style={styles.actionText}>
        <View style={styles.actionTitleRow}>
          <Text style={type.title}>{title}</Text>
          {badge ? <Badge text={badge} color={colors.accent} /> : null}
        </View>
        <Text style={type.small}>{text}</Text>
      </View>
      <View style={[styles.arrow, active && styles.arrowActive]}>
        <Text style={[styles.arrowText, active && styles.arrowTextActive]}>→</Text>
      </View>
    </Pressable>
  );
}

/** One numbered line in "How it works". */
function Step({ number, text }: { number: number; text: string }) {
  return (
    <View style={styles.step}>
      <Text style={styles.stepNumber}>{String(number).padStart(2, '0')}</Text>
      <Text style={[type.body, styles.stepText]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // Banner
  hero: {
    borderRadius: radius.xl,
    padding: space.xl,
    paddingVertical: space.xxl,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center', // centres the example report when it wraps below the text
    gap: space.xl,
    overflow: 'hidden',
  },
  heroText: { flex: 1, minWidth: 260, gap: space.md },
  heroLabel: { color: colors.nightSoft },
  heroTitle: { fontFamily: fonts.display, fontSize: 48, lineHeight: 52, letterSpacing: -0.5, color: colors.nightText },
  heroTitleItalic: { fontFamily: fonts.displayItalic, color: colors.accentOnNight },
  heroLead: { fontFamily: fonts.body, fontSize: 17, lineHeight: 26, color: colors.nightSoft },

  // The example report
  print: {
    width: 216,
    backgroundColor: colors.paperRaised,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.sm,
    transform: [{ rotate: '-2.5deg' }],
    ...shadow,
  },
  printScore: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs },
  printNumber: { fontFamily: fonts.display, fontSize: 64, lineHeight: 68 },
  printRule: { height: 1, backgroundColor: colors.rule, marginVertical: space.xs },

  // Server status
  statusBlock: { gap: space.md },

  // The two choices
  actions: { gap: space.md },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    backgroundColor: colors.paperRaised,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.rule,
    padding: space.xl,
  },
  actionActive: { borderColor: colors.ink },
  actionPressed: { transform: [{ scale: 0.99 }] },
  focused: { outlineColor: colors.accent, outlineStyle: 'solid', outlineWidth: 2, outlineOffset: 3 },
  actionNumber: { fontFamily: fonts.mono, fontSize: 13, letterSpacing: 1, color: colors.accent, alignSelf: 'flex-start', paddingTop: 7 },
  actionText: { flex: 1, gap: space.xs },
  actionTitleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  arrow: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowActive: { backgroundColor: colors.ink },
  arrowText: { fontFamily: fonts.medium, fontSize: 18, color: colors.ink },
  arrowTextActive: { color: colors.paperRaised },

  // How it works
  step: { flexDirection: 'row', gap: space.lg },
  stepNumber: { fontFamily: fonts.mono, fontSize: 13, lineHeight: 24, letterSpacing: 1, color: colors.accent },
  stepText: { flex: 1 },

  // The fairness promise
  promise: { borderLeftWidth: 2, borderLeftColor: colors.accent, paddingLeft: space.lg, gap: space.sm },
  promiseTitle: { fontFamily: fonts.displayItalic, fontSize: 26, lineHeight: 32, color: colors.ink },
});
