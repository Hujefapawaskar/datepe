/**
 * Fairness guardrails for anything the AI writes in its own words.
 *
 * The schema already stops the AI from SCORING looks (there is no field for it).
 * This filter stops it from WRITING about looks: any AI note that mentions
 * appearance, age, body, gender or ethnicity is thrown away, and the report
 * uses our own pre-written sentences instead.
 */

const PERSONAL_WORDS = [
  // looks
  'attractive', 'unattractive', 'beautiful', 'handsome', 'pretty', 'ugly', 'cute', 'hot',
  'sexy', 'gorgeous', 'stunning',
  // body
  'fat', 'overweight', 'obese', 'skinny', 'thin', 'slim', 'chubby', 'wrinkle', 'wrinkles',
  'bald', 'balding', 'acne',
  // age
  'old', 'older', 'elderly', 'young', 'younger', 'youthful', 'teen', 'teenage',
  // ethnicity
  'race', 'racial', 'ethnic', 'ethnicity', 'complexion',
  // gender
  'man', 'woman', 'men', 'women', 'male', 'female', 'guy', 'girl', 'boy', 'lady', 'gentleman',
  'he', 'she', 'his', 'her', 'him', 'hers',
];

const PERSONAL_PATTERN = new RegExp(
  `\\b(${PERSONAL_WORDS.join('|')})\\b|skin[\\s-]?(tone|colou?r)|\\w+-skinned`,
  'i',
);

/**
 * Returns a cleaned-up AI note, or null if it must not be shown
 * (empty, or it talks about the person instead of the photo).
 */
export function cleanAiNote(note: string): string | null {
  const text = note.trim().replace(/\s+/g, ' ').slice(0, 160);
  if (!text) return null;
  return PERSONAL_PATTERN.test(text) ? null : text;
}

/** Shown at the bottom of every report. */
export const FAIRNESS_NOTE =
  'This rating is about the photo (light, focus, framing, expression and background), never about your looks. ' +
  'We do not rate attractiveness, identify people, or estimate age, gender or ethnicity.';
