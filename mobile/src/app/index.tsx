import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getHealth } from '../api/photoApi';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Columns } from '../components/Columns';
import { FadeIn } from '../components/FadeIn';
import { HeroShowcase } from '../components/HeroShowcase';
import { Icon, type IconName } from '../components/Icon';
import { Notice } from '../components/Notice';
import { Screen } from '../components/Screen';
import { colors, focusRing, fonts, glide, gradients, radius, shadow, space, type } from '../theme';
import type { HealthInfo } from '../types';
import { useHoverFocus } from '../utils/useHoverFocus';
import { useIsWide } from '../utils/useIsWide';

/** What we know about the server. Exactly one of these at a time. */
type ServerState =
  | { status: 'checking' }
  | { status: 'online'; health: HealthInfo }
  | { status: 'offline'; message: string };

const STEPS = [
  { title: 'We measure the pixels', text: 'Light, sharpness, size and shape, straight from the photo. No AI involved.' },
  { title: 'An AI describes the photo', text: 'Framing, expression, background. It never rates your looks.' },
  { title: 'Clear rules decide the score', text: 'They double-check the AI, and find the fixes worth the most points.' },
];

const PROMISES = ['No face recognition', 'No rating of your looks', 'Photos are never saved on our server'];

/** HOME SCREEN: what the app does, the two ways to start, how it works, and the fairness promise. */
export default function HomeScreen() {
  const wide = useIsWide();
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
      {/* The top of the page: the headline and the two ways to start, next to the example picture. */}
      <Columns
        center
        leftShare={1.1}
        left={
          <>
            <FadeIn style={styles.intro}>
              <Badge text="Rates the photo, never your looks" tone="brand" icon="sparkle" />
              <Text style={wide ? type.heroWide : type.hero} accessibilityRole="header">
                Is this photo <Text style={styles.heroAccent}>the one?</Text>
              </Text>
              <Text style={[type.lead, wide && styles.leadWide]}>
                Get a clear verdict, a rating out of 10, the reasons behind it, and the fixes worth the most points.
              </Text>
            </FadeIn>

            <ServerStatus server={server} onCheckAgain={checkAgain} />

            <FadeIn delay={90} style={styles.entries}>
              <EntryCard
                primary
                icon="photo"
                title="Rate one photo"
                text="Verdict, rating out of 10, strengths and weaknesses, and how to improve it."
                href="/analyze"
              />
              <EntryCard
                icon="photos"
                title="Compare 2 or 3 photos"
                text="We rate each photo of you the same way, rank them, and explain the order."
                href="/compare"
                badge="Bonus"
              />
            </FadeIn>
          </>
        }
        right={
          <FadeIn delay={180}>
            <HeroShowcase big={wide} />
          </FadeIn>
        }
      />

      <FadeIn delay={270} style={styles.section}>
        <Text style={wide ? type.headlineWide : type.headline} accessibilityRole="header">
          How it works
        </Text>
        <View style={wide ? styles.stepsRow : styles.stepsStack}>
          {STEPS.map((step, index) => (
            <View key={step.title} style={[styles.step, wide && styles.stepWide]}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>{index + 1}</Text>
              </View>
              <View style={styles.stepTexts}>
                <Text style={type.title}>{step.title}</Text>
                <Text style={[type.body, styles.soft]}>{step.text}</Text>
              </View>
            </View>
          ))}
        </View>
      </FadeIn>

      {/* The fairness promise */}
      <LinearGradient
        colors={gradients.blush}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.promise, wide && styles.promiseWide]}
      >
        <View style={styles.promiseIcon}>
          <Icon name="shield" size={26} color={colors.brandDeep} />
        </View>
        <View style={styles.promiseTexts}>
          <Text style={type.heading} accessibilityRole="header">
            We rate the photo, not you.
          </Text>
          <Text style={[type.body, styles.soft]}>
            No face recognition, and no judging of looks, age, gender, skin tone or background. Our server keeps photos
            in memory only and never saves them; a smaller copy goes to the AI service so it can describe the photo.
          </Text>
          <View style={styles.promiseChips}>
            {PROMISES.map((promise) => (
              <View key={promise} style={styles.promiseChip}>
                <Icon name="check" size={16} color={colors.good} />
                <Text style={type.smallStrong}>{promise}</Text>
              </View>
            ))}
          </View>
        </View>
      </LinearGradient>
    </Screen>
  );
}

/**
 * A warning under the headline, shown only when something is wrong.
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

type EntryCardProps = {
  icon: IconName;
  title: string;
  text: string;
  href: Href;
  primary?: boolean; // the main choice is filled with magenta; the other one is white
  badge?: string;
};

/** One of the two big choices. It lifts when you point at it, and shows a ring when focused with the keyboard. */
function EntryCard({ icon, title, text, href, primary = false, badge }: EntryCardProps) {
  const router = useRouter();
  const { hovered, focused, handlers } = useHoverFocus();
  const textColor = primary ? colors.onBrand : colors.ink;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${text}`}
      onPress={() => router.push(href)}
      {...handlers}
      style={({ pressed }) => [
        styles.entry,
        glide,
        primary ? styles.entryPrimary : styles.entryPlain,
        hovered && styles.entryHover,
        hovered && primary && styles.entryPrimaryHover,
        pressed && styles.entryPressed,
        focused && focusRing,
      ]}
    >
      <View style={[styles.entryIcon, primary && styles.entryIconPrimary]}>
        <Icon name={icon} size={24} color={primary ? colors.brand : colors.brandDeep} />
      </View>
      <View style={styles.entryTexts}>
        <View style={styles.entryTitleRow}>
          <Text style={[type.title, { color: textColor }]}>{title}</Text>
          {badge ? <Badge text={badge} tone="brand" /> : null}
        </View>
        <Text style={[type.small, { color: primary ? colors.onBrand : colors.inkSoft }]}>{text}</Text>
      </View>
      <Icon name="arrowRight" size={22} color={textColor} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Headline
  intro: { gap: space.lg, alignItems: 'flex-start' },
  heroAccent: { color: colors.brand },
  leadWide: { fontSize: 19, lineHeight: 30, maxWidth: 520 },
  soft: { color: colors.inkSoft },

  // Server status
  statusBlock: { gap: space.md },

  // The two choices
  entries: { gap: space.md },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    borderRadius: radius.lg,
    padding: space.lg + 2,
    minHeight: 96,
  },
  entryPrimary: { backgroundColor: colors.brand, ...shadow.brand },
  entryPrimaryHover: { backgroundColor: colors.brandDeep },
  entryPlain: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, ...shadow.card },
  entryHover: { transform: [{ translateY: -2 }], ...shadow.lifted },
  entryPressed: { transform: [{ scale: 0.99 }] },
  entryIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.tint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  entryIconPrimary: { backgroundColor: colors.card },
  entryTexts: { flex: 1, gap: 2 },
  entryTitleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },

  // How it works
  section: { gap: space.xl, paddingTop: space.xl },
  stepsStack: { gap: space.md },
  stepsRow: { flexDirection: 'row', gap: space.xl },
  step: {
    flexDirection: 'row',
    gap: space.lg,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: space.xl,
    ...shadow.card,
  },
  stepWide: { flex: 1, flexDirection: 'column' },
  stepNumber: {
    width: 40,
    height: 40,
    borderRadius: radius.round,
    backgroundColor: colors.tint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: { fontFamily: fonts.extrabold, fontSize: 17, lineHeight: 22, color: colors.brandDeep },
  stepTexts: { flex: 1, gap: space.xs },

  // The fairness promise
  promise: { borderRadius: radius.xl, padding: space.xl, gap: space.lg },
  promiseWide: { flexDirection: 'row', padding: space.xxl + space.sm, gap: space.xl },
  promiseIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promiseTexts: { flex: 1, gap: space.md },
  promiseChips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs },
  promiseChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    backgroundColor: colors.card,
    borderRadius: radius.round,
    paddingHorizontal: space.md,
    paddingVertical: space.xs + 2,
  },
});
