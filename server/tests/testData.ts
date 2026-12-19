import type { Observation } from '../src/ai/observationSchema';
import type { PhotoMeasurements } from '../src/types';

/**
 * A great profile photo, as the AI would describe it.
 * Each test changes one or two things, so it's obvious what is being tested.
 */
export function goodObservation(changes: Partial<Observation> = {}): Observation {
  return {
    photoType: 'real_photo',
    peopleInPhoto: 'one',
    faceVisible: true,
    faceSize: 'good',
    faceObstruction: 'none',
    faceAngle: 'slight_angle',
    expression: 'big_smile_or_laugh',
    eyeContact: 'looking_at_camera',
    framing: 'head_and_shoulders',
    composition: 'well_placed',
    pose: 'natural_relaxed',
    selfieType: 'not_selfie',
    background: 'clean_simple',
    lighting: 'soft_natural',
    focus: 'sharp',
    editing: 'natural',
    overlays: 'none',
    safety: {
      nudityOrSexual: false,
      childPresent: false,
      weapon: false,
      drugs: false,
      violenceOrGore: false,
      hateSymbol: false,
      offensiveGesture: false,
      alcoholFocus: false,
      personalInfoVisible: false,
    },
    notes: {
      face: 'face centred and fully visible',
      expression: 'open, relaxed smile',
      lighting: 'soft window light from the left',
      framing: 'head and shoulders, centred',
      background: 'plain light wall',
      authenticity: 'no visible filters',
    },
    ...changes,
  };
}

/** Measurements of a sharp, well-exposed, portrait-shaped photo. */
export function goodMeasurements(changes: Partial<PhotoMeasurements> = {}): PhotoMeasurements {
  return {
    width: 1080,
    height: 1350,
    aspectRatio: 0.8,
    brightness: 128,
    darkPixelShare: 0.02,
    brightPixelShare: 0.02,
    shadowLevel: 30,
    highlightLevel: 220,
    contrast: 55,
    sharpness: 400,
    takenAt: null,
    ...changes,
  };
}
