import type { Observation } from '../ai/observationSchema.js';

/** The AI fields that are labels (enums) and need a sentence for each value. */
type LabelField =
  | 'faceSize'
  | 'faceObstruction'
  | 'faceAngle'
  | 'expression'
  | 'eyeContact'
  | 'framing'
  | 'composition'
  | 'pose'
  | 'selfieType'
  | 'background'
  | 'lighting'
  | 'focus'
  | 'editing'
  | 'overlays';

/**
 * A plain-English sentence for every label the AI can return.
 *
 * The report is written from these sentences, not from free AI text, so the
 * wording is consistent, easy to change, and never comments on anyone's looks.
 * TypeScript checks that every label has a sentence.
 */
export const PHRASES: { [F in LabelField]: Record<Observation[F], string> } = {
  faceSize: {
    good: 'Your face is clear and a good size in the frame',
    small: 'Your face is a bit small in the frame',
    too_small: 'Your face is too small to see on a phone screen',
    too_close: 'The shot is so close that your face is cropped',
    none: 'Your face is not visible',
  },
  faceObstruction: {
    none: 'Nothing covers your face',
    sunglasses: 'Sunglasses hide your eyes',
    mask: 'A mask covers part of your face',
    hand_or_object: 'A hand or object covers part of your face',
    hair: 'Hair covers part of your face',
    heavy_shadow: 'A heavy shadow hides part of your face',
  },
  faceAngle: {
    facing_camera: 'You are facing the camera',
    slight_angle: 'A slight, natural angle',
    side_profile: 'Side profile: only half of your face is visible',
    not_visible: 'Your face is not visible',
  },
  expression: {
    big_smile_or_laugh: 'A big, genuine smile (the most likeable expression)',
    soft_smile: 'A warm, relaxed smile',
    neutral_relaxed: 'A calm, neutral expression (friendly, but a smile feels warmer)',
    serious_or_tense: 'Your expression looks serious or tense',
    not_visible: 'Your expression cannot be seen',
  },
  eyeContact: {
    looking_at_camera: 'You make eye contact with the camera',
    looking_away_naturally: 'Looking away from the camera (eye contact feels warmer)',
    eyes_closed: 'Your eyes are closed',
    eyes_hidden: 'Your eyes are hidden',
    not_visible: 'Your eyes cannot be seen',
  },
  framing: {
    head_and_shoulders: 'Head-and-shoulders framing, ideal for a main photo',
    waist_up: 'Waist-up framing, ideal for a main photo',
    full_body: 'Full-body shot: nice as a second photo, but your face is small',
    face_only_closeup: 'A very tight close-up of only your face',
    too_far: 'You are too far away and small in the frame',
  },
  composition: {
    well_placed: 'Well composed, with your whole head in the frame',
    slightly_off: 'The composition is a little off-centre',
    awkward_or_cut_off: 'Awkward crop: part of your head or face is cut off',
  },
  pose: {
    natural_relaxed: 'A natural, relaxed pose',
    stiff: 'The pose looks a little stiff',
    awkward: 'The pose looks awkward',
  },
  selfieType: {
    not_selfie: 'Taken by someone else or on a timer',
    arm_length_selfie: 'An arm-length selfie',
    mirror_selfie: 'A mirror selfie',
  },
  background: {
    clean_simple: 'A clean, simple background that keeps the focus on you',
    pleasant_context: 'A pleasant background that adds context without distracting',
    busy_distracting: 'A busy background that pulls attention away from you',
    messy_or_unflattering: 'A messy or unflattering background',
  },
  lighting: {
    soft_natural: 'Soft, natural light',
    even_indoor: 'Even indoor light, but flatter than daylight',
    harsh_shadows: 'Harsh light with strong shadows on your face',
    backlit: 'Backlit: the light is behind you, so your face is darker',
    flash_glare: 'Direct flash causes glare and a flat look',
    too_dark: 'The photo is too dark',
    overexposed: 'The photo is too bright (overexposed)',
  },
  focus: {
    sharp: 'Your face is in sharp focus',
    slightly_soft: 'Your face is slightly soft, not fully sharp',
    blurry: 'The photo is blurry',
  },
  editing: {
    natural: 'Natural, unedited look',
    light_edit: 'Light, natural-looking edits',
    noticeable_filter: 'A noticeable filter changes how you look',
    heavy_filter_or_retouch: 'Heavy filters or retouching: you may not look like this in person',
  },
  overlays: {
    none: 'No stickers or text on the photo',
    text_or_stickers: 'Text, stickers or emojis cover the photo',
    watermark_or_logo: 'A watermark or logo is on the photo',
  },
};
