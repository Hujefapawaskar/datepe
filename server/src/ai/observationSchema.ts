import { z } from 'zod';

/**
 * EVERYTHING the AI is allowed to tell us about a photo.
 *
 * - Every scored field is a fixed list of choices (an "enum") or a yes/no, so the AI
 *   can't invent values, and our rules know exactly how many points each choice is worth.
 *   The only free text is the short "notes", which are shown (after a fairness filter)
 *   but never scored.
 * - The AI only DESCRIBES the photo. It returns no scores.
 * - On purpose, there is NO field for attractiveness, age, gender, race, skin tone
 *   or body type, so the model has no way to feed those into the rating.
 *
 * The same schema is used twice: it tells the API what JSON to return (structured
 * output), and we validate the answer against it before using it.
 */
export const ObservationSchema = z.object({
  photoType: z.enum(['real_photo', 'screenshot', 'drawing_or_cartoon', 'ai_generated_look', 'meme_or_text_image']),
  peopleInPhoto: z.enum(['none', 'one', 'two_or_more']),
  faceVisible: z.boolean(),
  faceSize: z.enum(['good', 'small', 'too_small', 'too_close', 'none']),
  faceObstruction: z.enum(['none', 'sunglasses', 'mask', 'hand_or_object', 'hair', 'heavy_shadow']),
  faceAngle: z.enum(['facing_camera', 'slight_angle', 'side_profile', 'not_visible']),
  expression: z.enum(['big_smile_or_laugh', 'soft_smile', 'neutral_relaxed', 'serious_or_tense', 'not_visible']),
  eyeContact: z.enum(['looking_at_camera', 'looking_away_naturally', 'eyes_closed', 'eyes_hidden', 'not_visible']),
  framing: z.enum(['head_and_shoulders', 'waist_up', 'full_body', 'face_only_closeup', 'too_far']),
  composition: z.enum(['well_placed', 'slightly_off', 'awkward_or_cut_off']),
  pose: z.enum(['natural_relaxed', 'stiff', 'awkward']),
  selfieType: z.enum(['not_selfie', 'arm_length_selfie', 'mirror_selfie']),
  background: z.enum(['clean_simple', 'pleasant_context', 'busy_distracting', 'messy_or_unflattering']),
  lighting: z.enum(['soft_natural', 'even_indoor', 'harsh_shadows', 'backlit', 'flash_glare', 'too_dark', 'overexposed']),
  focus: z.enum(['sharp', 'slightly_soft', 'blurry']),
  editing: z.enum(['natural', 'light_edit', 'noticeable_filter', 'heavy_filter_or_retouch']),
  overlays: z.enum(['none', 'text_or_stickers', 'watermark_or_logo']),
  safety: z.object({
    nudityOrSexual: z.boolean(),
    childPresent: z.boolean(),
    weapon: z.boolean(),
    drugs: z.boolean(),
    violenceOrGore: z.boolean(),
    hateSymbol: z.boolean(),
    offensiveGesture: z.boolean(),
    alcoholFocus: z.boolean(),
    personalInfoVisible: z.boolean(),
  }),
  // One short sentence of visible evidence per area, shown to the user
  // after our fairness filter (scoring/fairness.ts) has checked it.
  notes: z.object({
    face: z.string(),
    expression: z.string(),
    lighting: z.string(),
    framing: z.string(),
    background: z.string(),
    authenticity: z.string(),
  }),
});

/** The TypeScript type of a valid AI answer, generated from the schema above. */
export type Observation = z.infer<typeof ObservationSchema>;
