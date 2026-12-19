import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, space, type, verdictColor } from '../../theme';
import type { PhotoReport } from '../../types';
import { Badge } from '../Badge';
import { Card } from '../Card';
import { FadeIn } from '../FadeIn';
import { Notice } from '../Notice';
import { AiChecks } from './AiChecks';
import { FactorBars } from './FactorBars';
import { ImprovementList } from './ImprovementList';
import { ReasonList } from './ReasonList';
import { ScoreRing } from './ScoreRing';
import { TechnicalDetails } from './TechnicalDetails';
import { VerdictBanner } from './VerdictBanner';

/**
 * The full report for one photo, in the order the assignment asks for:
 * 1. verdict  2. rating  3. why  4. how to improve  (+ the evidence behind it).
 *
 * This component only DISPLAYS what the server sent.
 * All scoring logic lives on the server (server/src/scoring).
 */
export function ReportView({ report }: { report: PhotoReport }) {
  const color = verdictColor(report.verdict.level);
  const usedAi = report.analysisMode === 'ai_and_rules';
  const showChecks = report.checks.length > 0;

  return (
    <View style={styles.stack}>
      {/* 1 + 2. Should I use it? And the rating out of 10. */}
      <FadeIn>
        <Card label="01 · The verdict">
          <View style={styles.hero}>
            <ScoreRing rating={report.rating} color={color} />
            <View style={styles.heroText}>
              <VerdictBanner verdict={report.verdict} />
            </View>
          </View>

          <View style={styles.meta}>
            <Badge
              text={usedAi ? 'AI description + our rules' : 'Technical checks only'}
              color={usedAi ? colors.good : colors.okay}
            />
            <Text style={type.label}>Exact score {report.preciseScore.toFixed(1)}</Text>
          </View>

          {report.caps.map((cap) => (
            <View key={cap.id} style={styles.cap} accessible accessibilityLabel={`Max ${cap.maxRating} out of 10 because ${cap.reason}.`}>
              <Text style={[type.label, styles.capLimit]}>Max {cap.maxRating}/10</Text>
              <Text style={[type.small, styles.capText]}>because {cap.reason}.</Text>
            </View>
          ))}
        </Card>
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

      {/* 3. Why this rating */}
      <FadeIn delay={90}>
        <Card label="02 · Reasons" title="Why this rating">
          <Text style={type.body}>{report.summary}</Text>
          {report.strengths.length > 0 ? (
            <View style={styles.group}>
              <Text style={type.label}>What works</Text>
              <ReasonList items={report.strengths} tone="good" />
            </View>
          ) : null}
          {report.weaknesses.length > 0 ? (
            <View style={styles.group}>
              <Text style={type.label}>What holds it back</Text>
              <ReasonList items={report.weaknesses} tone="bad" />
            </View>
          ) : null}
        </Card>
      </FadeIn>

      {/* 4. How to improve it */}
      <FadeIn delay={180}>
        <Card label="03 · Next steps" title="How to improve">
          <ImprovementList improvements={report.improvements} rating={report.rating} potentialRating={report.potentialRating} />
        </Card>
      </FadeIn>

      {/* The evidence */}
      <FadeIn delay={270}>
        <Card label="04 · Evidence" title="Score breakdown">
          <Text style={type.small}>Seven factors, weighted by how much they matter. Tap one to see the evidence.</Text>
          <FactorBars factors={report.factors} />
        </Card>
      </FadeIn>

      {showChecks ? (
        <Card label="05 · Verification" title="How we checked the AI">
          <Text style={type.small}>
            The AI only describes the photo. Where our own measurements or rules disagree with it, we decide.
          </Text>
          <AiChecks checks={report.checks} />
        </Card>
      ) : null}

      <Card label={`${showChecks ? '06' : '05'} · Raw data`} title="Technical details">
        <TechnicalDetails measurements={report.measurements} />
      </Card>

      <Text style={styles.fairness}>{report.fairnessNote}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space.xl },
  hero: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: space.xl },
  heroText: { flex: 1, minWidth: 240 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.md },
  cap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: space.sm },
  capLimit: { color: colors.bad },
  capText: { flex: 1, minWidth: 180, color: colors.ink },
  group: { gap: space.sm },
  fairness: {
    fontFamily: fonts.displayItalic,
    fontSize: 17,
    lineHeight: 24,
    color: colors.inkSoft,
    textAlign: 'center',
    paddingHorizontal: space.lg,
  },
});
