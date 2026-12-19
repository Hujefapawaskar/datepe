import { useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { comparePhotos } from '../api/photoApi';
import { AnalyzingView } from '../components/AnalyzingView';
import { Button } from '../components/Button';
import { FadeIn } from '../components/FadeIn';
import { Notice } from '../components/Notice';
import { ReportView } from '../components/report/ReportView';
import { Screen } from '../components/Screen';
import { colors, fonts, radius, space, type, verdictColor } from '../theme';
import type { CompareReport, RankedPhoto } from '../types';
import { pickFromLibrary, type PickedPhoto } from '../utils/pickPhoto';
import { compareToText, shareText } from '../utils/shareReport';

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
      <Screen>
        <Intro label="Bonus · Result" title="Which photo should you use?" text={result.summary} />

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

        <Text style={type.small}>{result.identityNote}</Text>

        <View style={styles.buttons}>
          <Button
            title={Platform.OS === 'web' ? 'Copy result as text' : 'Share result'}
            variant="secondary"
            onPress={() => shareText(compareToText(result))}
          />
          <Button title="Compare other photos" onPress={startOver} />
        </View>
      </Screen>
    );
  }

  // Choosing photos (also shown while comparing, and after an error so you can retry)
  const comparing = step.name === 'comparing';
  return (
    <Screen>
      <Intro
        label="Bonus · Compare"
        title="Which photo should lead your profile?"
        text="Add 2 or 3 photos of yourself. We rate each one with the same rules, rank them from most to least likeable, and explain why. We do not compare faces or check identity."
      />

      {/* The photos sit on a dark strip, like frames on a roll of film. */}
      <View style={styles.strip}>
        <View style={styles.slots}>
          {[0, 1, 2].map((index) => {
            const photo = photos[index];
            const isNext = index === photos.length && !comparing; // only the next empty slot can be tapped
            return (
              <View key={index} style={styles.frame}>
                {photo ? (
                  <PhotoTile
                    photo={photo}
                    label={`Photo ${index + 1}`}
                    onRemove={comparing ? undefined : () => removePhoto(index)}
                  />
                ) : (
                  <EmptySlot index={index} enabled={isNext} onPress={addPhoto} />
                )}
                <Text style={styles.frameLabel}>
                  {String(index + 1).padStart(2, '0')}
                  {index === 2 ? ' · optional' : ''}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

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
    </Screen>
  );
}

/** The small label, big title and one line of text at the top of the screen. */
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

/** An empty frame. Only the next one can be tapped, so photos fill up in order. */
function EmptySlot({ index, enabled, onPress }: { index: number; enabled: boolean; onPress: () => void }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      onPress={onPress}
      disabled={!enabled}
      accessibilityRole="button"
      accessibilityLabel={`Add photo ${index + 1}`}
      accessibilityState={{ disabled: !enabled }}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[
        styles.slot,
        styles.emptySlot,
        enabled ? styles.emptyEnabled : styles.emptyDisabled,
        enabled && (hovered || focused) && styles.emptyActive,
        focused && styles.focused,
      ]}
    >
      <Text style={styles.plus}>+</Text>
      <Text style={styles.addText}>{enabled ? 'Add photo' : ' '}</Text>
    </Pressable>
  );
}

/** One chosen photo, with a remove (✕) button. */
function PhotoTile({ photo, label, onRemove }: { photo: PickedPhoto; label: string; onRemove?: () => void }) {
  return (
    <View style={styles.slot}>
      <Image source={{ uri: photo.uri }} style={styles.slotImage} accessibilityLabel={label} />
      {onRemove ? (
        <Pressable
          onPress={onRemove}
          hitSlop={8}
          style={styles.remove}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${label}`}
        >
          <Text style={styles.removeText}>✕</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

type RankCardProps = {
  item: RankedPhoto;
  photo: PickedPhoto;
  featured: boolean; // the winner gets a big photo
  open: boolean;
  onToggle: () => void;
};

/** One photo in the ranking: its place, rating, verdict and the reason for its place. */
function RankCard({ item, photo, featured, open, onToggle }: RankCardProps) {
  const color = verdictColor(item.report.verdict.level);
  const place = ORDINAL[item.rank - 1] ?? `number ${item.rank}`;

  return (
    <View style={[styles.rankCard, featured && styles.rankFeatured]}>
      <View style={featured ? styles.rankBodyFeatured : styles.rankBody}>
        <Image
          source={{ uri: photo.uri }}
          style={featured ? styles.rankImageLarge : styles.rankImage}
          resizeMode={featured ? 'contain' : 'cover'}
          accessibilityLabel={`Photo ${item.photoIndex + 1}`}
        />
        <View style={styles.rankTexts}>
          <Text style={[type.label, featured && { color: colors.accent }]}>Ranked {place}</Text>
          <Text style={featured ? type.headline : type.title} accessibilityRole="header">
            Photo {item.photoIndex + 1}
          </Text>
          <View accessible accessibilityLabel={`${item.report.rating} out of 10. ${item.report.verdict.title}.`}>
            <View style={styles.rankScore}>
              <Text style={[styles.rankNumber, { color }]}>{item.report.rating}</Text>
              <Text style={type.label}>/10</Text>
            </View>
            <Text style={[type.smallStrong, { color }]}>{item.report.verdict.title}</Text>
          </View>
        </View>
      </View>
      <Text style={type.body}>{item.reason}</Text>
      <Button title={open ? 'Hide full report' : 'See full report'} variant="secondary" onPress={onToggle} />
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { gap: space.sm, paddingTop: space.md },
  buttons: { gap: space.md },

  // Film strip
  strip: { backgroundColor: colors.night, borderRadius: radius.lg, padding: space.lg, paddingBottom: space.md },
  slots: { flexDirection: 'row', gap: space.md },
  frame: { flex: 1, gap: space.sm },
  frameLabel: { fontFamily: fonts.mono, fontSize: 12, letterSpacing: 1, color: colors.nightSoft, textAlign: 'center' },
  slot: { aspectRatio: 0.8, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: colors.nightRaised },
  emptySlot: { borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: space.xs },
  emptyEnabled: { borderColor: colors.nightSoft },
  emptyDisabled: { borderColor: '#4A433C', opacity: 0.6 },
  emptyActive: { backgroundColor: '#2E2924', borderColor: colors.nightText },
  focused: { outlineColor: colors.accentOnNight, outlineStyle: 'solid', outlineWidth: 2, outlineOffset: 3 },
  plus: { fontFamily: fonts.body, fontSize: 30, lineHeight: 34, color: colors.nightText },
  addText: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', color: colors.nightSoft },
  slotImage: { flex: 1 },
  remove: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(21, 18, 15, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.nightText },

  // Ranking
  rankBlock: { gap: space.md },
  rankCard: {
    backgroundColor: colors.paperRaised,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.rule,
    padding: space.xl,
    gap: space.lg,
  },
  rankFeatured: { borderColor: colors.ink },
  rankBody: { flexDirection: 'row', gap: space.lg, alignItems: 'center' },
  rankBodyFeatured: { gap: space.lg },
  rankImage: { width: 88, height: 110, borderRadius: radius.sm, backgroundColor: colors.paperSunken },
  rankImageLarge: { width: '100%', height: 320, borderRadius: radius.md, backgroundColor: colors.paperSunken },
  rankTexts: { flex: 1, gap: space.xs },
  rankScore: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs },
  rankNumber: { fontFamily: fonts.display, fontSize: 40, lineHeight: 44 },
});
