import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { analyzePhoto } from '../api/photoApi';
import { AnalyzingView } from '../components/AnalyzingView';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { ButtonRow } from '../components/ButtonRow';
import { Card } from '../components/Card';
import { Columns } from '../components/Columns';
import { FadeIn } from '../components/FadeIn';
import { Icon } from '../components/Icon';
import { Notice } from '../components/Notice';
import { PhotoPreview } from '../components/PhotoPreview';
import { ReportView } from '../components/report/ReportView';
import { Screen } from '../components/Screen';
import { Steps } from '../components/Steps';
import { canExportPdf, downloadReportPdf } from '../pdf/exportPdf';
import { usePdfDownload } from '../pdf/usePdfDownload';
import { colors, focusRing, glide, gradients, radius, shadow, space, type } from '../theme';
import type { PhotoReport } from '../types';
import { canUseCamera, pickFromLibrary, takePhoto, type PickedPhoto } from '../utils/pickPhoto';
import { reportToText, shareText } from '../utils/shareReport';
import { useHoverFocus } from '../utils/useHoverFocus';
import { useIsWide } from '../utils/useIsWide';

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

/** The name in the top bar. */
const SCREEN_TITLE = 'Rate one photo';

/** The seven things the report scores (the server decides their weights). */
const FACTORS = [
  'Face visibility',
  'Expression & eye contact',
  'Lighting',
  'Pose & framing',
  'Sharpness',
  'Background',
  'Authenticity',
];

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
      <Screen title={SCREEN_TITLE}>
        <Steps current={1} />
        <Columns
          leftShare={1.2}
          left={
            <>
              <Intro title="Choose one photo" text="Pick the photo you are thinking of using as your main profile photo." />
              <UploadZone onPress={() => choose('library')} />
              {canUseCamera ? <Button title="Take a photo" variant="secondary" onPress={() => choose('camera')} /> : null}
            </>
          }
          right={
            <>
              <Card title="For the most accurate result" icon="sparkle">
                <Tip text="Use the original photo, not a screenshot." />
                <Tip text="JPG, PNG or WEBP, up to 15 MB." />
                <Tip text="Rate one photo at a time. To pick between photos, use Compare." />
              </Card>
              <Card title="What we look at" icon="check">
                <View style={styles.factors}>
                  {FACTORS.map((factor) => (
                    <Badge key={factor} text={factor} tone="brand" />
                  ))}
                </View>
                <Text style={type.small}>Each one has a weight. Your report shows the score for every one of them.</Text>
              </Card>
            </>
          }
        />
      </Screen>
    );
  }

  // Step 3: the report.
  if (step.name === 'done') {
    return (
      <Screen title={SCREEN_TITLE}>
        <Steps current={3} />
        <ReportView report={step.report} photoUri={step.photo.uri} />
        <ReportButtons report={step.report} photo={step.photo} onAgain={() => setStep({ name: 'choose' })} />
      </Screen>
    );
  }

  // Step 2: a photo is chosen. It is being checked by you (ready), by the server (analyzing), or it failed (error).
  const { photo } = step;
  return (
    <Screen title={SCREEN_TITLE}>
      <Steps current={2} />
      <Columns
        center
        left={<PhotoPreview photo={photo} scanning={step.name === 'analyzing'} />}
        right={
          <>
            {step.name === 'ready' ? (
              <>
                <Intro title="Is this the right photo?" text="This is exactly what gets rated. Nothing is cropped." />
                <View style={styles.buttons}>
                  <Button title="Analyze this photo" arrow onPress={() => analyze(photo)} />
                  <Button title="Choose a different photo" variant="secondary" onPress={() => choose('library')} />
                </View>
                <View style={styles.privacy}>
                  <Icon name="shield" size={18} color={colors.inkFaint} />
                  <Text style={[type.small, styles.privacyText]}>
                    Our server never saves your photo. A smaller copy goes to the AI service so it can describe it.
                  </Text>
                </View>
              </>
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
          </>
        }
      />
    </Screen>
  );
}

/** The big title and one line of text at the top of a step. */
function Intro({ title, text }: { title: string; text: string }) {
  const wide = useIsWide();
  return (
    <FadeIn style={styles.intro}>
      <Text style={wide ? type.headlineWide : type.headline} accessibilityRole="header">
        {title}
      </Text>
      <Text style={type.lead}>{text}</Text>
    </FadeIn>
  );
}

type ReportButtonsProps = { report: PhotoReport; photo: PickedPhoto; onAgain: () => void };

/** The buttons under a report: save it as a PDF (website only), copy or share it as text, or start again. */
function ReportButtons({ report, photo, onAgain }: ReportButtonsProps) {
  const pdf = usePdfDownload();

  return (
    <>
      {pdf.error ? (
        <Notice tone="error" title="PDF not saved">
          {pdf.error}
        </Notice>
      ) : null}
      <ButtonRow>
        {canExportPdf ? (
          <Button
            title={pdf.busy ? 'Preparing PDF…' : 'Download PDF'}
            accessibilityLabel="Download PDF report"
            icon="download"
            disabled={pdf.busy}
            onPress={() => pdf.start(() => downloadReportPdf(report, photo.uri))}
          />
        ) : null}
        <Button
          title={Platform.OS === 'web' ? 'Copy report as text' : 'Share report'}
          variant="secondary"
          onPress={() => shareText(reportToText(report))}
        />
        {/* Only one filled button per row: where there is no PDF button (the phone app), it is this one. */}
        <Button title="Analyze another photo" variant={canExportPdf ? 'secondary' : 'primary'} onPress={onAgain} />
      </ButtonRow>
    </>
  );
}

/** The big dashed area you tap to choose a photo. */
function UploadZone({ onPress }: { onPress: () => void }) {
  const { hovered, focused, handlers } = useHoverFocus();
  const active = hovered || focused;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Choose from library"
      onPress={onPress}
      {...handlers}
      style={({ pressed }) => [styles.zone, glide, active && styles.zoneActive, pressed && styles.pressed, focused && focusRing]}
    >
      <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.zoneIcon}>
        <Icon name="photo" size={30} color={colors.onBrand} />
      </LinearGradient>
      <Text style={type.heading}>Choose from library</Text>
      <Text style={[type.small, styles.zoneHint]}>Portrait (4:5) works best · JPG, PNG or WEBP</Text>
    </Pressable>
  );
}

function Tip({ text }: { text: string }) {
  return (
    <View style={styles.tip}>
      <View style={styles.tipMark}>
        <Icon name="check" size={14} color={colors.good} />
      </View>
      <Text style={[type.body, styles.tipText]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { gap: space.sm, maxWidth: 720 }, // a line of text longer than this is hard to read
  buttons: { gap: space.md },

  // The upload area
  zone: {
    minHeight: 300,
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    padding: space.xl,
  },
  zoneActive: { backgroundColor: colors.tint, borderColor: colors.brand },
  pressed: { transform: [{ scale: 0.99 }] },
  zoneIcon: {
    width: 72,
    height: 72,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
    ...shadow.brand,
  },
  zoneHint: { textAlign: 'center' },

  // The cards next to it
  tip: { flexDirection: 'row', gap: space.md },
  tipMark: {
    width: 22,
    height: 22,
    borderRadius: radius.round,
    backgroundColor: colors.goodSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  tipText: { flex: 1 },
  factors: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },

  // The privacy line under the buttons
  privacy: { flexDirection: 'row', gap: space.sm },
  privacyText: { flex: 1, color: colors.inkFaint },
});
