import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import { colors, statusTone, tones, verdictTone, type Tone } from '../theme';
import type { FactorResult, PhotoReport } from '../types';
import { measurementRows } from '../utils/measurementRows';
import { PdfFooter, PdfHeader, PdfIcon, Photo, Pill, Ring, SectionTitle } from './PdfParts';
import { pdf } from './pdfTheme';
import type { PdfPhoto } from './photoForPdf';

// The status in words, so it is clear without colour (the same words as on the report screen).
const STATUS_WORD: Record<FactorResult['status'], string> = {
  strong: 'Strong',
  okay: 'Okay',
  weak: 'Weak',
  not_checked: 'Not checked',
};

type Props = { report: PhotoReport; photo: PdfPhoto; date: Date };

/** THE PDF FOR ONE PHOTO: an A4 document with the same report the screen shows. */
export function ReportPdf({ report, photo, date }: Props) {
  return (
    <Document title="DatePe profile photo report" author="DatePe Profile Photo Analyzer" creationDate={date}>
      {/* One <Page> is enough: react-pdf starts a new sheet by itself when this one is full. */}
      <Page size="A4" style={pdf.page}>
        <PdfHeader title="Profile photo report" date={date} />
        <ReportBody report={report} photo={photo} />
        <PdfFooter />
      </Page>
    </Document>
  );
}

/**
 * Everything the report says about one photo, in the order the assignment asks for:
 * 1. verdict  2. rating  3. why  4. how to improve  (+ the evidence behind it).
 *
 * It only DISPLAYS the report object the server sent: every sentence comes from it.
 * The comparison PDF uses it too, once per photo.
 *
 * About page breaks: a <View wrap={false}> is never split over two pages. If it does not fit at the
 * bottom of a page, it moves to the next page as a whole. Each section puts its title and its first
 * row in one, so a title never sits alone at the bottom of a page.
 */
export function ReportBody({ report, photo }: { report: PhotoReport; photo: PdfPhoto }) {
  return (
    <View style={styles.sections}>
      <Hero report={report} photo={photo} />
      <Warnings report={report} />
      <WhyThisRating report={report} />
      <HowToImprove report={report} />
      <ScoreBreakdown report={report} />
      {report.checks.length > 0 ? <AiChecks report={report} /> : null}
      <TechnicalDetails report={report} />
      <FairnessNote text={report.fairnessNote} />
    </View>
  );
}

/**
 * Joins the last two words with a space that never breaks (U+00A0), so a short word like "first"
 * is never left alone on the last line of a big title.
 */
function keepLastTwoWordsTogether(text: string): string {
  return text.replace(/ (\S+)$/, '\u00A0$1');
}

/** 1 + 2. Should I use it? And the rating out of 10. The photo sits on a panel in the verdict's colour. */
function Hero({ report, photo }: { report: PhotoReport; photo: PdfPhoto }) {
  const tone = tones[verdictTone(report.verdict.level)];
  const usedAi = report.analysisMode === 'ai_and_rules';

  return (
    <View style={styles.hero} wrap={false}>
      <View style={[styles.heroPhoto, { backgroundColor: tone.soft }]}>
        <Photo photo={photo} maxWidth={140} maxHeight={158} />
      </View>

      <View style={styles.heroText}>
        <View style={styles.heroTop}>
          <Ring rating={report.rating} color={tone.main} size={92} />
          <View style={styles.verdict}>
            <Text style={pdf.label}>Should you use it?</Text>
            <Text style={[styles.verdictTitle, { color: tone.main }]}>{keepLastTwoWordsTogether(report.verdict.title)}</Text>
            <Text style={pdf.body}>{report.verdict.message}</Text>
          </View>
        </View>

        <View style={styles.pills}>
          <Pill
            text={usedAi ? 'AI description + our rules' : 'Technical checks only'}
            tone={usedAi ? 'good' : 'okay'}
            icon={usedAi ? 'sparkle' : 'alert'}
          />
          <Pill text={`Exact score ${report.preciseScore.toFixed(1)}`} tone="neutral" />
          {report.potentialRating > report.rating ? (
            <Pill text={`Can reach ${report.potentialRating}/10`} tone="brand" icon="trendUp" />
          ) : null}
        </View>

        {/* Hard limits: rules that stop the rating from going higher. */}
        {report.caps.map((cap) => (
          <View key={cap.id} style={styles.cap}>
            <Pill text={`Max ${cap.maxRating}/10`} tone="bad" icon="lock" />
            <Text style={[pdf.smallInk, styles.fill]}>because {cap.reason}.</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Notices (e.g. "the AI was unavailable") and safety flags, if the report has any. */
function Warnings({ report }: { report: PhotoReport }) {
  if (report.notices.length === 0 && report.safetyFlags.length === 0) return null;
  return (
    <View style={styles.warnings}>
      {report.notices.map((notice) => (
        <Warning key={notice} tone="okay" text={notice} />
      ))}
      {report.safetyFlags.map((flag) => (
        <Warning key={flag.id} tone={flag.severity === 'block' ? 'bad' : 'okay'} title={flag.label} text={flag.advice} />
      ))}
    </View>
  );
}

/** One tinted message box: amber for a warning, red for a blocked photo. */
function Warning({ tone, title, text }: { tone: Tone; title?: string; text: string }) {
  const { main, soft } = tones[tone];
  return (
    <View style={[styles.warning, { backgroundColor: soft }]} wrap={false}>
      <View style={[styles.mark, { backgroundColor: main }]}>
        <PdfIcon name="alert" size={8} color={colors.onBrand} />
      </View>
      <View style={styles.fill}>
        {title ? <Text style={[pdf.strong, { color: main }]}>{title}</Text> : null}
        <Text style={pdf.smallInk}>{text}</Text>
      </View>
    </View>
  );
}

/** 3. Why this rating: the summary, then what works and what holds it back, side by side. */
function WhyThisRating({ report }: { report: PhotoReport }) {
  return (
    <View wrap={false}>
      <SectionTitle title="Why this rating" icon="check" />
      <Text style={pdf.body}>{report.summary}</Text>
      <View style={styles.reasons}>
        {report.strengths.length > 0 ? <ReasonList title="What works" items={report.strengths} tone="good" /> : null}
        {report.weaknesses.length > 0 ? (
          <ReasonList title="What holds it back" items={report.weaknesses} tone="bad" />
        ) : null}
      </View>
    </View>
  );
}

/** A tinted panel with a list: strengths (green, ticks) or weaknesses (red, minus signs). */
function ReasonList({ title, items, tone }: { title: string; items: string[]; tone: 'good' | 'bad' }) {
  const { main, soft } = tones[tone];
  return (
    <View style={[styles.reasonPanel, { backgroundColor: soft }]}>
      <Text style={[pdf.strong, { color: main }]}>{title}</Text>
      {items.map((item) => (
        <View key={item} style={styles.reasonRow}>
          <View style={[styles.mark, { backgroundColor: main }]}>
            <PdfIcon name={tone === 'good' ? 'check' : 'minus'} size={8} color={colors.onBrand} />
          </View>
          <Text style={[styles.reasonText, styles.fill]}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

/** 4. How to improve: the goal ("from 6/10 to about 10/10"), then the tips, biggest gain first. */
function HowToImprove({ report }: { report: PhotoReport }) {
  const { improvements, rating, potentialRating } = report;

  const tips = improvements.map((tip, index) => (
    <View key={tip.id} style={index > 0 ? [styles.tip, styles.divided] : styles.tip} wrap={false}>
      <View style={styles.tipNumber}>
        <Text style={styles.tipNumberText}>{index + 1}</Text>
      </View>
      <View style={styles.fill}>
        <View style={styles.tipHead}>
          <Text style={[pdf.strong, styles.fill]}>{tip.title}</Text>
          {tip.estimatedGain > 0 ? (
            <Pill text={`+${tip.estimatedGain.toFixed(1)} points`} tone="good" icon="trendUp" />
          ) : null}
          {tip.effort === 'quick_fix' ? <Pill text="Quick fix" tone="brand" /> : <Pill text="Retake" tone="neutral" />}
        </View>
        <Text style={pdf.bodySoft}>{tip.action}</Text>
      </View>
    </View>
  ));

  return (
    <View>
      {/* The title, the goal and the first tip stay on one page. */}
      <View wrap={false}>
        <SectionTitle title="How to improve" icon="trendUp" />
        {tips.length === 0 ? <Text style={pdf.body}>Nothing important to fix. This photo is doing its job.</Text> : null}
        {tips.length > 0 && potentialRating > rating ? (
          <View style={styles.goal}>
            <Text style={styles.goalWord}>From</Text>
            <Score value={rating} color={colors.ink} />
            <View style={styles.goalLine} />
            <PdfIcon name="arrowRight" size={13} color={colors.brandDeep} />
            <Text style={styles.goalWord}>to about</Text>
            <Score value={potentialRating} color={colors.good} />
          </View>
        ) : null}
        {tips.slice(0, 1)}
      </View>
      {tips.slice(1)}
    </View>
  );
}

/** A big number with a small "/10". */
function Score({ value, color }: { value: number; color: string }) {
  return (
    <Text style={[styles.goalScore, { color }]}>
      {value}
      <Text style={styles.outOf}>/10</Text>
    </Text>
  );
}

/** The evidence: a table with one row per factor: its weight, its score (a number and a bar), and what we found. */
function ScoreBreakdown({ report }: { report: PhotoReport }) {
  const rows = report.factors.map((factor) => <FactorRow key={factor.key} factor={factor} />);
  return (
    <View>
      {/* The title, the column names and the first row stay on one page. */}
      <View wrap={false}>
        <SectionTitle title="Score breakdown" icon="sparkle" hint="Each factor is scored out of 10 and weighted by how much it matters." />
        <View style={styles.tableHead}>
          <Text style={[pdf.label, styles.colFactor]}>Factor</Text>
          <Text style={[pdf.label, styles.colWeight]}>Weight</Text>
          <Text style={[pdf.label, styles.colScore]}>Score</Text>
          <Text style={[pdf.label, styles.fill]}>What we found</Text>
        </View>
        {rows.slice(0, 1)}
      </View>
      {rows.slice(1)}
    </View>
  );
}

/** One row of the score table. wrap={false}: a row is never cut in half by the end of a page. */
function FactorRow({ factor }: { factor: FactorResult }) {
  const color = tones[statusTone(factor.status)].main;
  const checked = factor.score !== null; // null = it could not be checked (the AI was off)

  return (
    <View style={styles.tableRow} wrap={false}>
      <View style={styles.colFactor}>
        <Text style={pdf.strong}>{factor.label}</Text>
        <Text style={[styles.status, { color }]}>{STATUS_WORD[factor.status]}</Text>
      </View>

      <Text style={[pdf.body, styles.colWeight]}>{factor.weight}%</Text>

      <View style={styles.colScore}>
        <Text style={[styles.factorScore, { color }]}>{checked ? factor.score?.toFixed(1) : 'n/a'}</Text>
        {/* The bar: a grey track with a coloured part as wide as the score. */}
        <View style={styles.track}>
          <View style={[styles.bar, { width: `${checked ? (factor.score ?? 0) * 10 : 0}%`, backgroundColor: color }]} />
        </View>
      </View>

      <View style={styles.fill}>
        <Text style={styles.factorSummary}>{factor.summary}</Text>
        {factor.details.map((detail) => (
          <View key={detail} style={styles.detail}>
            <View style={styles.dot} />
            <Text style={[pdf.small, styles.fill]}>{detail}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** "How we checked the AI": where the AI's description met our own measurements and rules. */
function AiChecks({ report }: { report: PhotoReport }) {
  const rows = report.checks.map((check, index) => (
    <View key={`${check.topic}-${index}`} style={styles.tableRow} wrap={false}>
      <Text style={[styles.factorSummary, styles.colTopic]}>{check.topic}</Text>
      <Text style={[pdf.small, styles.colSaid]}>{check.aiSaid}</Text>
      <Text style={[pdf.small, styles.colSaid]}>{check.weFound}</Text>
      {/* The decision is darker: it is what counted. */}
      <Text style={[pdf.smallInk, styles.fill]}>{check.decision}</Text>
    </View>
  ));

  return (
    <View>
      <View wrap={false}>
        <SectionTitle
          title="How we checked the AI"
          icon="shield"
          hint="The AI only describes. Where our measurements or rules disagree, we decide."
        />
        <View style={styles.tableHead}>
          <Text style={[pdf.label, styles.colTopic]}>Topic</Text>
          <Text style={[pdf.label, styles.colSaid]}>AI said</Text>
          <Text style={[pdf.label, styles.colSaid]}>We found</Text>
          <Text style={[pdf.label, styles.fill]}>Decision</Text>
        </View>
        {rows.slice(0, 1)}
      </View>
      {rows.slice(1)}
    </View>
  );
}

/** The raw numbers the server measured from the pixels (no AI involved), in two columns. */
function TechnicalDetails({ report }: { report: PhotoReport }) {
  return (
    <View wrap={false}>
      <SectionTitle title="Technical details" icon="photo" hint="Measured from the pixels. No AI involved." />
      <View style={styles.techGrid}>
        {measurementRows(report.measurements).map(([label, value]) => (
          <View key={label} style={styles.techCell}>
            <Text style={[pdf.label, styles.techLabel]}>{label}</Text>
            <Text style={[pdf.smallInk, styles.fill]}>{value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function FairnessNote({ text }: { text: string }) {
  return (
    <View style={styles.fairness} wrap={false}>
      <PdfIcon name="shield" size={14} color={colors.brandDeep} />
      <Text style={[pdf.smallInk, styles.fill]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sections: { gap: 18 }, // the space between the sections of the report
  fill: { flex: 1 }, // takes the room that is left in a row

  // The verdict card: the photo on a tinted panel on the left, the rating and verdict on the right
  hero: { flexDirection: 'row', borderRadius: 16, borderWidth: 1, borderColor: colors.line },
  heroPhoto: {
    width: 166,
    padding: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopLeftRadius: 15,
    borderBottomLeftRadius: 15,
  },
  heroText: { flex: 1, justifyContent: 'center', gap: 10, paddingVertical: 14, paddingHorizontal: 18 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  verdict: { flex: 1, gap: 3 },
  verdictTitle: { fontSize: 18, fontWeight: 800, lineHeight: 1.2, letterSpacing: -0.4 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cap: { flexDirection: 'row', alignItems: 'center', gap: 6 },

  // Notices and safety flags
  warnings: { gap: 8 },
  warning: { flexDirection: 'row', gap: 8, borderRadius: 10, padding: 10 },
  mark: { width: 12, height: 12, borderRadius: 999, alignItems: 'center', justifyContent: 'center', marginTop: 0.5 },

  // Why this rating
  reasons: { flexDirection: 'row', gap: 12, marginTop: 8 },
  reasonPanel: { flex: 1, borderRadius: 10, paddingVertical: 9, paddingHorizontal: 10, gap: 4 },
  reasonRow: { flexDirection: 'row', gap: 7 },
  reasonText: { fontSize: 9, lineHeight: 1.4 },

  // How to improve
  goal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.tint,
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 14,
    marginBottom: 2,
  },
  goalWord: { fontSize: 8.5, fontWeight: 700, lineHeight: 1.3, color: colors.inkSoft },
  goalScore: { fontSize: 18, fontWeight: 800, lineHeight: 1.2, letterSpacing: -0.5 },
  outOf: { fontSize: 8.5, fontWeight: 700, letterSpacing: 0, color: colors.inkFaint },
  goalLine: { flex: 1, height: 2, borderRadius: 999, backgroundColor: colors.brand, marginRight: -11 },
  tip: { flexDirection: 'row', gap: 10, paddingVertical: 7 },
  divided: { borderTopWidth: 1, borderTopColor: colors.line },
  tipNumber: { width: 17, height: 17, borderRadius: 999, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  tipNumberText: { fontSize: 8, fontWeight: 800, lineHeight: 1.2, color: colors.brandDeep },
  tipHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginBottom: 1 },

  // The two tables (score breakdown, AI checks)
  tableHead: { flexDirection: 'row', gap: 12, paddingBottom: 4, borderBottomWidth: 1, borderBottomColor: colors.lineStrong },
  tableRow: { flexDirection: 'row', gap: 12, paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: colors.line },
  colFactor: { width: 118 },
  colWeight: { width: 36 },
  colScore: { width: 66 },
  status: { fontSize: 7.5, fontWeight: 700, lineHeight: 1.4 },
  factorScore: { fontSize: 11.5, fontWeight: 800, lineHeight: 1.2 },
  factorSummary: { fontSize: 9, fontWeight: 700, lineHeight: 1.4 },
  track: { height: 4, borderRadius: 999, backgroundColor: colors.line, marginTop: 3 },
  bar: { height: 4, borderRadius: 999 },
  detail: { flexDirection: 'row', gap: 5 },
  dot: { width: 2.5, height: 2.5, borderRadius: 999, backgroundColor: colors.inkFaint, marginTop: 4.5 },
  colTopic: { width: 72 },
  colSaid: { width: 118 },

  // Technical details
  techGrid: { flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1, borderTopColor: colors.line },
  techCell: { width: '50%', flexDirection: 'row', gap: 8, paddingVertical: 4, paddingRight: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  techLabel: { width: 52 },

  // The fairness note
  fairness: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.tint, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10 },
});
