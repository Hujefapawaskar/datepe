import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import { colors, gradients, radius, shadow, space, tones, type, verdictTone } from '../../theme';
import type { PhotoReport } from '../../types';
import { useIsWide } from '../../utils/useIsWide';
import { Badge } from '../Badge';
import { Card } from '../Card';
import { Columns } from '../Columns';
import { FadeIn } from '../FadeIn';
import { Icon } from '../Icon';
import { Notice } from '../Notice';
import { PhotoFrame } from '../PhotoFrame';
import { AiChecks } from './AiChecks';
import { FactorBars } from './FactorBars';
import { ImprovementList } from './ImprovementList';
import { ReasonList } from './ReasonList';
import { ScoreRing } from './ScoreRing';
import { TechnicalDetails } from './TechnicalDetails';
import { VerdictBanner } from './VerdictBanner';

type Props = {
  report: PhotoReport;
  photoUri?: string; // shown next to the rating. The compare screen leaves it out: its cards already show the photo.
};

/**
 * The full report for one photo, in the order the assignment asks for:
 * 1. verdict  2. rating  3. why  4. how to improve  (+ the evidence behind it).
 *
 * This component only DISPLAYS what the server sent.
 * All scoring logic lives on the server (server/src/scoring).
 */
export function ReportView({ report, photoUri }: Props) {
  const wide = useIsWide();
  const tone = tones[verdictTone(report.verdict.level)];
  const usedAi = report.analysisMode === 'ai_and_rules';
  const showChecks = report.checks.length > 0;

  const technicalCard = (
    <Card title="Technical details" icon="photo" style={wide && styles.fill}>
      <TechnicalDetails measurements={report.measurements} />
    </Card>
  );

  return (
    <View style={styles.stack}>
      {/* 1 + 2. Should I use it? And the rating out of 10. */}
      <FadeIn>
        <View style={[styles.hero, wide && styles.heroWide]}>
          {/* The photo and the rating sit on a panel in the verdict's colour. */}
          <View style={[styles.heroScore, wide && styles.heroScoreWide, { backgroundColor: tone.soft }]}>
            {photoUri ? (
              <PhotoFrame uri={photoUri} label="The photo you chose" style={wide ? styles.photoWide : styles.photo} />
            ) : null}
            <ScoreRing rating={report.rating} color={tone.main} trackColor={colors.card} size={wide ? 184 : 148} />
          </View>

          <View style={[styles.heroText, wide && styles.heroTextWide]}>
            <VerdictBanner verdict={report.verdict} />

            <View style={styles.badges}>
              <Badge
                text={usedAi ? 'AI description + our rules' : 'Technical checks only'}
                tone={usedAi ? 'good' : 'okay'}
                icon={usedAi ? 'sparkle' : 'alert'}
              />
              <Badge text={`Exact score ${report.preciseScore.toFixed(1)}`} tone="neutral" />
              {report.potentialRating > report.rating ? (
                <Badge text={`Can reach ${report.potentialRating}/10`} tone="brand" icon="trendUp" />
              ) : null}
            </View>

            {/* Hard limits: rules that stop the rating from going higher. */}
            {report.caps.map((cap) => (
              <View
                key={cap.id}
                style={styles.cap}
                accessible
                accessibilityLabel={`Max ${cap.maxRating} out of 10 because ${cap.reason}.`}
              >
                <Badge text={`Max ${cap.maxRating}/10`} tone="bad" icon="lock" />
                <Text style={[type.small, styles.capText]}>because {cap.reason}.</Text>
              </View>
            ))}
          </View>
        </View>
      </FadeIn>

      {report.notices.map((notice) => (
        <Notice key={notice} tone="warning">
          {notice}
        </Notice>
      ))}

      {report.safetyFlags.map((flag) => (
        <Notice key={flag.id} tone={flag.severity === 'block' ? 'error' : 'warning'} title={flag.label}>
          {flag.advice}
        </Notice>
      ))}

      {/* 3. Why this rating, and 4. how to improve it: side by side on a wide screen. */}
      <FadeIn delay={90}>
        <Columns
          left={
            <Card title="Why this rating" icon="check" style={wide && styles.fill}>
              <Text style={type.body}>{report.summary}</Text>
              {report.strengths.length > 0 ? <ReasonList title="What works" items={report.strengths} tone="good" /> : null}
              {report.weaknesses.length > 0 ? (
                <ReasonList title="What holds it back" items={report.weaknesses} tone="bad" />
              ) : null}
            </Card>
          }
          right={
            <Card title="How to improve" icon="trendUp" style={wide && styles.fill}>
              <ImprovementList
                improvements={report.improvements}
                rating={report.rating}
                potentialRating={report.potentialRating}
              />
            </Card>
          }
        />
      </FadeIn>

      {/* The evidence */}
      <FadeIn delay={180}>
        <Card title="Score breakdown" icon="sparkle">
          <Text style={type.small}>
            Seven factors, weighted by how much they matter. Open one to see the evidence behind its score.
          </Text>
          <FactorBars factors={report.factors} />
        </Card>
      </FadeIn>

      {showChecks ? (
        <Columns
          left={
            <Card title="How we checked the AI" icon="shield" style={wide && styles.fill}>
              <Text style={type.small}>
                The AI only describes the photo. Where our own measurements or rules disagree with it, we decide.
              </Text>
              <AiChecks checks={report.checks} />
            </Card>
          }
          right={technicalCard}
        />
      ) : (
        technicalCard
      )}

      <LinearGradient colors={gradients.blush} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fairness}>
        <Icon name="shield" size={22} color={colors.brandDeep} />
        <Text style={[type.small, styles.fairnessText]}>{report.fairnessNote}</Text>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space.xl },
  fill: { flex: 1 }, // wide screens: two cards side by side grow to the same height

  // The verdict card
  hero: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
    ...shadow.card,
  },
  heroWide: { flexDirection: 'row' },
  heroScore: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.lg, padding: space.xl },
  heroScoreWide: { gap: space.xl, padding: space.xxl },
  photo: { width: 112, height: 140, borderRadius: radius.md },
  photoWide: { width: 176, height: 220 },
  heroText: { padding: space.xl, gap: space.lg },
  heroTextWide: { flex: 1, padding: space.xxl, justifyContent: 'center' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  cap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  capText: { flex: 1, minWidth: 180, color: colors.ink },

  // The fairness note
  fairness: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderRadius: radius.md, padding: space.lg },
  fairnessText: { flex: 1, color: colors.ink },
});
