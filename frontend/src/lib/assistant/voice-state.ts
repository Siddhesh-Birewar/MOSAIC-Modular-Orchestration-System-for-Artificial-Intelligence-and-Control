import type { VoiceState } from '@/lib/simulation/types';
import type { OrbVisualMode } from '@/lib/orb/orb-engine';

/**
 * The approved orb renders six visual modes. Twelve product voice states map onto them
 * conservatively, so no new animation is introduced for the additional states.
 */
export const VOICE_STATE_LABELS: Record<VoiceState, string> = {
  idle: 'Idle',
  listening: 'Listening',
  transcribing: 'Transcribing',
  'awaiting-confirmation': 'Awaiting confirmation',
  thinking: 'Thinking',
  speaking: 'Speaking',
  'awaiting-tool-approval': 'Awaiting tool approval',
  paused: 'Paused',
  cancelled: 'Cancelled',
  'resource-deferred': 'Resource deferred',
  error: 'Error',
  disconnected: 'Disconnected',
};

export const VOICE_STATE_TO_ORB_MODE: Record<VoiceState, OrbVisualMode> = {
  idle: 'idle',
  listening: 'listening',
  transcribing: 'transcribing',
  'awaiting-confirmation': 'listening',
  thinking: 'thinking',
  speaking: 'speaking',
  'awaiting-tool-approval': 'thinking',
  paused: 'idle',
  cancelled: 'idle',
  'resource-deferred': 'thinking',
  error: 'error',
  disconnected: 'idle',
};

export const VOICE_STATES = Object.keys(VOICE_STATE_LABELS) as VoiceState[];
