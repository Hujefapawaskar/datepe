import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { analyzePhoto } from '../api/photoApi';
import { AnalyzingView } from '../components/AnalyzingView';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { FadeIn } from '../components/FadeIn';
import { Notice } from '../components/Notice';
import { PhotoPreview } from '../components/PhotoPreview';
import { ReportView } from '../components/report/ReportView';
import { Screen } from '../components/Screen';
import { Viewfinder } from '../components/Viewfinder';
import { colors, fonts, radius, space, type } from '../theme';
import type { PhotoReport } from '../types';
import { canUseCamera, pickFromLibrary, takePhoto, type PickedPhoto } from '../utils/pickPhoto';
import { reportToText, shareText } from '../utils/shareReport';

/**
 * The screen is always in exactly ONE of these steps.
 * Writing it this way makes impossible mixes (e.g. "loading" AND "error") impossible.
 */
type Step =
  | { name: 'choose' } // no photo yet
  | { name: 'ready'; photo: PickedPhoto } // photo chosen, not sent yet
  | { name: 'analyzing'; photo: PickedPhoto } // waiting for the server
  | { name: 'done'; photo: PickedPhoto; report: PhotoReport } // report received
  | { name: 'error'; photo: PickedPhoto; message: string }; // something went wrong

/** RATE ONE PHOTO: choose → preview → analyze → report. */
export default function AnalyzeScreen() {
  const [step, setStep] = useState<Step>({ name: 'choose' });

  async function choose(source: 'library' | 'camera') {
    const photo = source === 'library' ? await pickFromLibrary() : await takePhoto();
    if (photo) setStep({ name: 'ready', photo }); // null = the user cancelled: stay where we are
  }

  async function analyze(photo: PickedPhoto) {
    setStep({ name: 'analyzing', photo });
    try {
      const report = await analyzePhoto(photo);
      setStep({ name: 'done', photo, report });
    } catch (error) {
      setStep({ name: 'error', photo, message: error instanceof Error ? error.message : String(error) });
    }
  }

  // Step 1: no photo yet.
  if (step.name === 'choose') {
    return (
      <Screen>
        <Intro
          label="Step 1 of 3 · Choose"
          title="Choose one photo"
          text="Pick the photo you are thinking of using as your main profile photo."
        />
        <DropZone onPress={() => choose('library')} />
        {canUseCamera ? <Button title="Take a photo" variant="secondary" onPress={() => choose('camera')} /> : null}
        <Card title="For the most accurate result">
          <Tip text="Use the original photo, not a screenshot." />
          <Tip text="JPG, PNG or WEBP, up to 15 MB." />
          <Tip text="Rate one photo at a time. To pick between photos, use Compare." />
        </Card>
      </Screen>
    );
  }

  // Steps 2-5: a photo is chosen.
  const { photo } = step;
  const done = step.name === 'done';
  return (
    <Screen>
      {step.name === 'ready' ? (
        <Intro label="Step 2 of 3 · Check" title="Is this the right photo?" text="This is exactly what gets rated. Nothing is cropped." />
      ) : null}
      {done ? <Text style={type.label}>Step 3 of 3 · Your report</Text> : null}

      <PhotoPreview photo={photo} scanning={step.name === 'analyzing'} size={done ? 'small' : 'large'} />

      {step.name === 'ready' ? (
        <View style={styles.buttons}>
          <Button title="Analyze this photo" arrow onPress={() => analyze(photo)} />
          <Button title="Choose a different photo" variant="secondary" onPress={() => choose('library')} />
        </View>
      ) : null}

      {step.name === 'analyzing' ? <AnalyzingView /> : null}

      {step.name === 'error' ? (
        <FadeIn style={styles.buttons}>
          <Notice tone="error" title="Something went wrong">
            {step.message}
          </Notice>
          <Button title="Try again" onPress={() => analyze(photo)} />
          <Button title="Choose a different photo" variant="secondary" onPress={() => choose('library')} />
        </FadeIn>
      ) : null}

      {step.name === 'done' ? (
        <>
          <ReportView report={step.report} />
          <View style={styles.buttons}>
            <Button
              title={Platform.OS === 'web' ? 'Copy report as text' : 'Share report'}
              variant="secondary"
              onPress={() => shareText(reportToText(step.report))}
            />
            <Button title="Analyze another photo" onPress={() => setStep({ name: 'choose' })} />
          </View>
        </>
      ) : null}
    </Screen>
  );
}

/** The small label, big title and one line of text at the top of a step. */
function Intro({ label, title, text }: { label: string; title: string; text: string }) {
  return (
    <FadeIn style={styles.intro}>
      <Text style={type.label}>{label}</Text>
      <Text style={type.headline} accessibilityRole="header">
        {title}
      </Text>
      <Text style={type.lead}>{text}</Text>
    </FadeIn>
  );
}

/** The big framed area you tap to choose a photo. */
function DropZone({ onPress }: { onPress: () => void }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const active = hovered || focused;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Choose from library"
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [pressed && styles.pressed, focused && styles.focused, styles.dropOuter]}
    >
      <Viewfinder inset={16} style={[styles.drop, active && styles.dropActive]}>
        <View style={[styles.plus, active && styles.plusActive]}>
          <Text style={[styles.plusText, active && styles.plusTextActive]}>+</Text>
        </View>
        <Text style={type.bodyStrong}>Choose from library</Text>
        <Text style={type.label}>Portrait (4:5) works best</Text>
      </Viewfinder>
    </Pressable>
  );
}

function Tip({ text }: { text: string }) {
  return (
    <View style={styles.tip}>
      <Text style={styles.tipMark}>—</Text>
      <Text style={[type.body, styles.tipText]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { gap: space.sm, paddingTop: space.md },
  buttons: { gap: space.md },
  dropOuter: { borderRadius: radius.lg },
  drop: {
    height: 280,
    borderRadius: radius.lg,
    backgroundColor: colors.paperRaised,
    borderWidth: 1,
    borderColor: colors.rule,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  dropActive: { backgroundColor: colors.paperSunken, borderColor: colors.ruleStrong },
  pressed: { transform: [{ scale: 0.99 }] },
  focused: { outlineColor: colors.accent, outlineStyle: 'solid', outlineWidth: 2, outlineOffset: 3 },
  plus: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  plusActive: { backgroundColor: colors.ink },
  plusText: { fontFamily: fonts.body, fontSize: 28, lineHeight: 32, color: colors.ink },
  plusTextActive: { color: colors.paperRaised },
  tip: { flexDirection: 'row', gap: space.md },
  tipMark: { fontFamily: fonts.mono, fontSize: 14, lineHeight: 24, color: colors.accent },
  tipText: { flex: 1 },
});
