import { Platform, Share } from 'react-native';
import type { CompareReport, PhotoReport } from '../types';

/**
 * Turns reports into plain text, so you can share them
 * or paste them into the "sample report" you submit.
 */

export function reportToText(report: PhotoReport): string {
  return [
    'PROFILE PHOTO REPORT',
    `Rating: ${report.rating}/10 (exact ${report.preciseScore.toFixed(1)}): ${report.verdict.title}`,
    report.verdict.message,
    `Analysis: ${report.analysisMode === 'ai_and_rules' ? 'AI description + our rules' : 'technical checks only'}`,
    ...section('Why this rating', [report.summary]),
    ...section('What works', report.strengths),
    ...section('What holds it back', report.weaknesses),
    ...section(
      'Score breakdown',
      report.factors.map((f) => `${f.label} (${f.weight}%): ${f.score === null ? 'not checked' : `${f.score.toFixed(1)}/10`}. ${f.summary}`),
    ),
    ...section('Limits applied', report.caps.map((cap) => `Max ${cap.maxRating}/10 because ${cap.reason}.`)),
    ...section('Safety', report.safetyFlags.map((flag) => `${flag.label}: ${flag.advice}`)),
    ...section(
      `How to improve (could reach ${report.potentialRating}/10)`,
      report.improvements.map((tip, i) => `${i + 1}. ${tip.title}${tip.estimatedGain > 0 ? ` (+${tip.estimatedGain.toFixed(1)})` : ''}: ${tip.action}`),
    ),
    ...section('How we checked the AI', report.checks.map((c) => `${c.topic}: AI said "${c.aiSaid}"; we found "${c.weFound}". ${c.decision}`)),
    ...section('Notes', report.notices),
    '',
    report.fairnessNote,
  ].join('\n');
}

export function compareToText(result: CompareReport): string {
  return [
    'PHOTO COMPARISON',
    result.summary,
    result.identityNote,
    ...result.ranking.flatMap((item) => [
      '',
      `#${item.rank}: Photo ${item.photoIndex + 1} (${item.report.rating}/10, ${item.report.verdict.title})`,
      item.reason,
    ]),
  ].join('\n');
}

/** Opens the share sheet on phones. On the web, copies the text instead. */
export async function shareText(text: string): Promise<void> {
  if (Platform.OS === 'web') {
    await navigator.clipboard.writeText(text);
    window.alert('Report copied. Paste it wherever you like.');
    return;
  }
  await Share.share({ message: text });
}

/** A titled block of lines; empty sections are left out. */
function section(title: string, items: string[]): string[] {
  if (items.length === 0) return [];
  return ['', title.toUpperCase(), ...items.map((item) => (/^\d+\./.test(item) ? item : `- ${item}`))];
}
