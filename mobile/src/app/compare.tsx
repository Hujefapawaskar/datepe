import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { comparePhotos } from '../api/photoApi';
import { AnalyzingView } from '../components/AnalyzingView';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { ButtonRow } from '../components/ButtonRow';
import { Columns } from '../components/Columns';
import { FadeIn } from '../components/FadeIn';
import { Icon } from '../components/Icon';
import { Notice } from '../components/Notice';
import { PhotoFrame } from '../components/PhotoFrame';
import { ReportView } from '../components/report/ReportView';
import { ScoreRing } from '../components/report/ScoreRing';
import { Screen } from '../components/Screen';
import { canExportPdf, downloadComparePdf } from '../pdf/exportPdf';
import { usePdfDownload } from '../pdf/usePdfDownload';
import { colors, focusRing, glide, gradients, radius, shadow, space, tones, type, verdictTone } from '../theme';
import type { CompareReport, RankedPhoto } from '../types';
import { pickFromLibrary, type PickedPhoto } from '../utils/pickPhoto';
import { compareToText, shareText } from '../utils/shareReport';
import { useHoverFocus } from '../utils/useHoverFocus';
import { useIsWide } from '../utils/useIsWide';

const SCREEN_TITLE = 'Compare photos'; // the name in the top bar
const MAX_PHOTOS = 3;
const MIN_PHOTOS = 2;
const ORDINAL = ['first', 'second', 'third'];

type Step =
  | { name: 'choose' }
  | { name: 'comparing' }
  | { name: 'done'; result: CompareReport; sent: PickedPhoto[] } // `sent` = the photos, in upload order
  | { name: 'error'; message: string };

/**
 * BONUS: COMPARE 2-3 PHOTOS of the same person.
 * Each photo is rated with exactly the same rules, then ranked. No face matching.
 */
export default function CompareScreen() {
  const wide = useIsWide();
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [step, setStep] = useState<Step>({ name: 'choose' });
  const [openReport, setOpenReport] = useState<number | null>(null); // which photo's full report is open

  async function addPhoto() {
    const photo = await pickFromLibrary();
    if (photo) setPhotos((current) => [...current, photo].slice(0, MAX_PHOTOS));
  }

  function removePhoto(index: number) {
    setPhotos((current) => current.filter((_, i) => i !== index));
  }

  async function compare() {
    setStep({ name: 'comparing' });
    try {
      const result = await comparePhotos(photos);
      setStep({ name: 'done', result, sent: photos });
    } catch (error) {
      setStep({ name: 'error', message: error instanceof Error ? error.message : String(error) });
    }
  }

  function startOver() {
    setPhotos([]);
    setOpenReport(null);
    setStep({ name: 'choose' });
  }

  // Results
  if (step.name === 'done') {
    const { result, sent } = step;
    return (
      <Screen title={SCREEN_TITLE}>
        <Intro title="Which photo should you use?" text={result.summary} />

        {result.ranking.map((item, position) => {
          const open = openReport === item.photoIndex;
          return (
            <FadeIn key={item.photoIndex} delay={position * 90} style={styles.rankBlock}>
              <RankCard
                item={item}
                photo={sent[item.photoIndex]}
                featured={position === 0}
                open={open}
                onToggle={() => setOpenReport(open ? null : item.photoIndex)}
              />
              {open ? <ReportView report={item.report} /> : null}
            </FadeIn>
          );
        })}

        <LinearGradient colors={gradients.blush} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.note}>
          <Icon name="shield" size={22} color={colors.brandDeep} />
          <Text style={[type.small, styles.noteText]}>{result.identityNote}</Text>
        </LinearGradient>

        <ResultButtons result={result} sent={sent} onAgain={startOver} />
      </Screen>
    );
  }

  // Choosing photos (also shown while comparing, and after an error so you can retry)
  const comparing = step.name === 'comparing';

  // The error message and the main button. On a phone they come after the photos; on a wide screen, under the text.
  const actions = (
    <>
      {step.name === 'error' ? (
        <Notice tone="error" title="Something went wrong">
          {step.message}
        </Notice>
      ) : null}

      {comparing ? (
        <AnalyzingView title={`Analyzing ${photos.length} photos…`} />
      ) : (
        <Button
          title={photos.length < MIN_PHOTOS ? `Add at least ${MIN_PHOTOS} photos` : `Compare ${photos.length} photos`}
          onPress={compare}
          disabled={photos.length < MIN_PHOTOS}
          arrow={photos.length >= MIN_PHOTOS}
        />
      )}
    </>
  );

  return (
    <Screen title={SCREEN_TITLE}>
      <Columns
        center
        left={
          <>
            <Intro
              title="Which photo should lead your profile?"
              text="Add 2 or 3 photos of yourself. We rate each one with the same rules, rank them from most to least likeable, and explain why. We do not compare faces or check identity."
            />
            {wide ? actions : null}
          </>
        }
        right={
          <View style={styles.tray}>
            <View style={styles.slots}>
              {[0, 1, 2].map((index) => {
                const photo = photos[index];
                const isNext = index === photos.length && !comparing; // only the next empty slot can be tapped
                return (
                  <View key={index} style={styles.slotColumn}>
                    {photo ? (
                      <PhotoTile
                        photo={photo}
                        label={`Photo ${index + 1}`}
                        busy={comparing}
                        onRemove={comparing ? undefined : () => removePhoto(index)}
                      />
                    ) : (
                      <EmptySlot index={index} enabled={isNext} onPress={addPhoto} />
                    )}
                    {/* The third photo is optional: its empty slot says so. */}
                    <Text style={[type.label, styles.slotLabel]}>{index === 2 && !photo ? 'Optional' : `Photo ${index + 1}`}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        }
      />
      {wide ? null : actions}
    </Screen>
  );
}

/** The big title and one line of text at the top of the screen. */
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

type ResultButtonsProps = { result: CompareReport; sent: PickedPhoto[]; onAgain: () => void };

/** The buttons under a result: save it as a PDF (website only), copy or share it as text, or start again. */
function ResultButtons({ result, sent, onAgain }: ResultButtonsProps) {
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
            accessibilityLabel="Download comparison PDF"
            icon="download"
            disabled={pdf.busy}
            // The photos go in upload order: the PDF finds each ranked photo by its photoIndex.
            onPress={() => pdf.start(() => downloadComparePdf(result, sent.map((photo) => photo.uri)))}
          />
        ) : null}
        <Button
          title={Platform.OS === 'web' ? 'Copy result as text' : 'Share result'}
          variant="secondary"
          onPress={() => shareText(compareToText(result))}
        />
        {/* Only one filled button per row: where there is no PDF button (the phone app), it is this one. */}
        <Button title="Compare other photos" variant={canExportPdf ? 'secondary' : 'primary'} onPress={onAgain} />
      </ButtonRow>
    </>
  );
}

/** An empty photo slot. Only the next one can be tapped, so photos fill up in order. */
function EmptySlot({ index, enabled, onPress }: { index: number; enabled: boolean; onPress: () => void }) {
  const { hovered, focused, handlers } = useHoverFocus();

  return (
    <Pressable
      onPress={onPress}
      disabled={!enabled}
      accessibilityRole="button"
      accessibilityLabel={`Add photo ${index + 1}`}
      accessibilityState={{ disabled: !enabled }}
      {...handlers}
      style={[
        styles.slot,
        styles.emptySlot,
        glide,
        enabled ? styles.emptyEnabled : styles.emptyDisabled,
        enabled && (hovered || focused) && styles.emptyActive,
        focused && focusRing,
      ]}
    >
      <View style={[styles.plus, enabled && styles.plusEnabled]}>
        <Icon name="plus" size={22} color={enabled ? colors.onBrand : colors.inkFaint} />
      </View>
      {enabled ? <Text style={type.smallStrong}>Add photo</Text> : null}
    </Pressable>
  );
}

type PhotoTileProps = { photo: PickedPhoto; label: string; busy: boolean; onRemove?: () => void };

/** One chosen photo, with a remove (✕) button. While comparing, it dims and shows a spinner. */
function PhotoTile({ photo, label, busy, onRemove }: PhotoTileProps) {
  const { focused, handlers } = useHoverFocus();
  return (
    <View style={styles.slot}>
      <PhotoFrame uri={photo.uri} label={label} style={styles.slotPhoto} />
      {busy ? (
        <View style={styles.busy}>
          <ActivityIndicator color={colors.onBrand} />
        </View>
      ) : null}
      {onRemove ? (
        // The button is 44 px so it is easy to tap; the circle drawn inside it is smaller.
        <Pressable
          onPress={onRemove}
          style={[styles.remove, focused && focusRing]}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${label}`}
          {...handlers}
        >
          <View style={styles.removeCircle}>
            <Icon name="close" size={16} color={colors.ink} />
          </View>
        </Pressable>
      ) : null}
    </View>
  );
}

type RankCardProps = {
  item: RankedPhoto;
  photo: PickedPhoto;
  featured: boolean; // the winner gets a big photo and a magenta border
  open: boolean;
  onToggle: () => void;
};

/** One photo in the ranking: its place, rating, verdict and the reason for its place. */
function RankCard({ item, photo, featured, open, onToggle }: RankCardProps) {
  const wide = useIsWide();
  const tone = tones[verdictTone(item.report.verdict.level)];
  const place = ORDINAL[item.rank - 1] ?? `number ${item.rank}`;
  const label = `Photo ${item.photoIndex + 1}`;

  // The top line: place and name on the left, the rating on the right. (The others also show a small photo here.)
  const head = (
    <View style={styles.rankHead}>
      {featured ? null : <PhotoFrame uri={photo.uri} label={label} style={styles.rankPhotoSmall} />}
      <View style={styles.rankTexts}>
        {featured ? <Badge text="Most likeable" tone="brand" icon="heart" /> : null}
        <Text style={type.label}>Ranked {place}</Text>
        <Text style={featured ? type.headline : type.heading} accessibilityRole="header">
          {label}
        </Text>
      </View>
      <ScoreRing rating={item.report.rating} color={tone.main} size={featured ? 104 : 80} />
    </View>
  );

  const rest = (
    <>
      <Text style={[type.bodyStrong, { color: tone.main }]}>{item.report.verdict.title}</Text>
      <Text style={type.body}>{item.reason}</Text>
      <Button
        title={open ? 'Hide full report' : 'See full report'}
        variant="secondary"
        onPress={onToggle}
        style={wide && styles.rankButton}
      />
    </>
  );

  if (!featured) {
    return (
      <View style={styles.rankCard}>
        {head}
        {rest}
      </View>
    );
  }

  // The winner: its photo is big. Above the text on a phone, next to it on a wide screen.
  return (
    <View style={[styles.rankCard, styles.rankFeatured, wide && styles.rankRow]}>
      <PhotoFrame uri={photo.uri} label={label} style={wide ? styles.rankPhotoWide : styles.rankPhotoTop} />
      <View style={[styles.rankBody, wide && styles.rankBodyWide]}>
        {head}
        {rest}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { gap: space.sm, maxWidth: 720 }, // a line of text longer than this is hard to read

  // The tray with the three photo slots
  tray: { backgroundColor: colors.card, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.line, padding: space.lg, ...shadow.card },
  slots: { flexDirection: 'row', gap: space.md },
  slotColumn: { flex: 1, gap: space.sm },
  slotLabel: { textAlign: 'center' },
  slot: { aspectRatio: 0.8, borderRadius: radius.md },
  slotPhoto: { flex: 1, borderRadius: radius.md },
  emptySlot: { borderWidth: 2, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  emptyEnabled: { borderColor: colors.brand, backgroundColor: colors.tint },
  emptyDisabled: { borderColor: colors.lineStrong, backgroundColor: colors.page },
  emptyActive: { backgroundColor: colors.card, transform: [{ translateY: -2 }] },
  plus: {
    width: 44,
    height: 44,
    borderRadius: radius.round,
    backgroundColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusEnabled: { backgroundColor: colors.brand },
  busy: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.md,
    backgroundColor: colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  remove: { position: 'absolute', top: 0, right: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.round },
  removeCircle: {
    width: 30,
    height: 30,
    borderRadius: radius.round,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },

  // Ranking
  rankBlock: { gap: space.xl },
  rankCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.line,
    padding: space.xl,
    gap: space.md,
    ...shadow.card,
  },
  rankFeatured: { borderWidth: 2, borderColor: colors.brand, ...shadow.lifted },
  rankRow: { flexDirection: 'row', gap: space.xxl, alignItems: 'center' },
  rankBody: { gap: space.md },
  rankBodyWide: { flex: 1 },
  rankHead: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  rankTexts: { flex: 1, gap: space.xs },
  rankPhotoSmall: { width: 72, height: 90, borderRadius: radius.md },
  rankPhotoTop: { height: 300 },
  rankPhotoWide: { width: 300, height: 375 },
  rankButton: { alignSelf: 'flex-start' },

  // The "same person" note
  note: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderRadius: radius.md, padding: space.lg },
  noteText: { flex: 1, color: colors.ink },
});
