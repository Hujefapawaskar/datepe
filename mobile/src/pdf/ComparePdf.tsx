import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import { colors, tones, verdictTone } from '../theme';
import type { CompareReport, RankedPhoto } from '../types';
import { PdfFooter, PdfHeader, PdfIcon, Photo, Pill, Ring, SectionTitle } from './PdfParts';
import { pdf } from './pdfTheme';
import type { PdfPhoto } from './photoForPdf';
import { ReportBody } from './ReportPdf';

const ORDINAL = ['first', 'second', 'third'];

type Props = {
  result: CompareReport;
  photos: PdfPhoto[]; // in upload order: photos[0] is "Photo 1"
  date: Date;
};

/**
 * THE PDF FOR A COMPARISON (bonus).
 * Page 1: which photo to use, and the likeability order with the reason for each place.
 * Then the full report of every photo, in ranked order, each starting on a new page.
 */
export function ComparePdf({ result, photos, date }: Props) {
  const title = 'Photo comparison';
  return (
    <Document title="DatePe photo comparison" author="DatePe Profile Photo Analyzer" creationDate={date}>
      <Page size="A4" style={pdf.page}>
        <PdfHeader title={title} date={date} />
        <View style={styles.intro}>
          <Text style={pdf.headline}>Which photo should you use?</Text>
          <Text style={pdf.lead}>{result.summary}</Text>
        </View>

        <SectionTitle title="Likeability order" icon="heart" />
        <View style={styles.ranking}>
          {result.ranking.map((item, position) => (
            // A ranking entry says which upload it is about: photoIndex 0 is the first photo you added.
            <RankCard key={item.photoIndex} item={item} photo={photos[item.photoIndex]} featured={position === 0} />
          ))}
        </View>

        <View style={styles.note} wrap={false}>
          <PdfIcon name="shield" size={14} color={colors.brandDeep} />
          <Text style={[pdf.smallInk, styles.fill]}>{result.identityNote}</Text>
        </View>
        <PdfFooter />
      </Page>

      {/* One full report per photo, most likeable first. Each <Page> starts on a new sheet. */}
      {result.ranking.map((item) => (
        <Page key={item.photoIndex} size="A4" style={pdf.page}>
          <PdfHeader title={title} date={date} />
          <View style={styles.reportTitle}>
            <RankNumber rank={item.rank} featured={item.rank === 1} />
            <Text style={[pdf.headline, styles.fill]}>Photo {item.photoIndex + 1}</Text>
            <Text style={pdf.label}>Ranked {place(item.rank)} · full report</Text>
          </View>
          <ReportBody report={item.report} photo={photos[item.photoIndex]} />
          <PdfFooter />
        </Page>
      ))}
    </Document>
  );
}

/** "first", "second", "third" (or "number 4", which the app never sends). */
function place(rank: number): string {
  return ORDINAL[rank - 1] ?? `number ${rank}`;
}

type RankCardProps = { item: RankedPhoto; photo: PdfPhoto; featured: boolean };

/** One photo in the ranking: its place, photo, rating, verdict and the reason for its place. */
function RankCard({ item, photo, featured }: RankCardProps) {
  const tone = tones[verdictTone(item.report.verdict.level)];

  return (
    // The most likeable photo is "featured": a bigger photo and ring, and a magenta border.
    <View style={featured ? [styles.card, styles.cardFeatured] : styles.card} wrap={false}>
      <View style={featured ? styles.photoBoxFeatured : styles.photoBox}>
        <Photo photo={photo} maxWidth={featured ? 170 : 68} maxHeight={featured ? 200 : 84} />
      </View>

      <View style={styles.texts}>
        {featured ? (
          <View style={styles.badgeRow}>
            <Pill text="Most likeable" tone="brand" icon="heart" />
          </View>
        ) : null}
        <View style={styles.nameRow}>
          <RankNumber rank={item.rank} featured={featured} />
          <View>
            <Text style={pdf.label}>Ranked {place(item.rank)}</Text>
            <Text style={featured ? styles.nameFeatured : styles.name}>Photo {item.photoIndex + 1}</Text>
          </View>
        </View>
        <Text style={[pdf.strong, { color: tone.main }]}>{item.report.verdict.title}</Text>
        <Text style={pdf.body}>{item.reason}</Text>
      </View>

      <Ring rating={item.report.rating} color={tone.main} size={featured ? 96 : 64} />
    </View>
  );
}

/** The place as a number in a circle: 1, 2, 3. */
function RankNumber({ rank, featured }: { rank: number; featured: boolean }) {
  return (
    <View style={featured ? [styles.rankNumber, styles.rankNumberFeatured] : styles.rankNumber}>
      <Text style={[styles.rankNumberText, { color: featured ? colors.onBrand : colors.brandDeep }]}>{rank}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  intro: { gap: 8, marginBottom: 22 },

  // The ranking
  ranking: { gap: 12 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
  },
  cardFeatured: { borderWidth: 1.5, borderColor: colors.brand, padding: 14, gap: 20 },
  photoBox: { width: 76, alignItems: 'center' },
  photoBoxFeatured: { width: 170, alignItems: 'center' },
  texts: { flex: 1, gap: 5 },
  badgeRow: { flexDirection: 'row', marginBottom: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  name: { fontSize: 14, fontWeight: 800, lineHeight: 1.2, letterSpacing: -0.2 },
  nameFeatured: { fontSize: 20, fontWeight: 800, lineHeight: 1.2, letterSpacing: -0.4 },
  rankNumber: { width: 24, height: 24, borderRadius: 999, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  rankNumberFeatured: { backgroundColor: colors.brand },
  rankNumberText: { fontSize: 11, fontWeight: 800, lineHeight: 1.2 },

  // The "same person" note
  note: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.tint, borderRadius: 10, padding: 12, marginTop: 16 },

  // The title above each photo's full report
  reportTitle: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
});
