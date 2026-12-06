/** I04 preparation: typed Capture projections, with no recording or HTTP transport. */
export type CaptureState = 'idle' | 'starting' | 'recording' | 'pausing' | 'paused' |
  'resuming' | 'stopping' | 'draining' | 'cancelling' | 'releasing' |
  'completed' | 'cancelled' | 'failed';

export interface CaptureSnapshot {
  version: 1;
  session_id: string;
  state: CaptureState;
  category: string | null;
  captured_frames: number;
  transcribed_through_frame: number;
  chunks: number;
  pending_chunks: number;
  last_event_sequence: number;
  audio_coverage_complete: boolean;
  linguistic_completeness: 'unverified';
  worker_reaped: boolean;
}

export interface CaptureEvent {
  version: 1;
  session_id: string;
  sequence: number;
  kind: 'state' | 'audio_progress' | 'transcript_checkpoint' | 'finished';
  elapsed_seconds: number;
  data: Record<string, unknown>;
}

export interface RawCheckpoint {
  source_id: string;
  record_sequence: number;
  start_frame: number;
  end_frame: number;
  text: string;
  display_text: string;
  warnings: string[];
  review_required: true;
}

export interface CaptureProjection {
  sessionId: string | null;
  state: CaptureState;
  elapsedSeconds: number;
  capturedFrames: number;
  coveredFrames: number;
  checkpointCount: number;
  lastSequence: number;
  sourceIds: string[];
  category: string | null;
}

export const EMPTY_CAPTURE: CaptureProjection = {
  sessionId:null,state:'idle',elapsedSeconds:0,capturedFrames:0,coveredFrames:0,
  checkpointCount:0,lastSequence:0,sourceIds:[],category:null,
};

const STATES = new Set<CaptureState>(['idle','starting','recording','pausing','paused',
  'resuming','stopping','draining','cancelling','releasing','completed','cancelled','failed']);
const TERMINAL = new Set<CaptureState>(['completed','cancelled','failed']);
const nonnegative = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

export function decodeCaptureSnapshot(value: unknown): CaptureSnapshot {
  if (!value || typeof value !== 'object') throw new Error('Invalid Capture snapshot');
  const v = value as Record<string, unknown>;
  if (v.version !== 1 || typeof v.session_id !== 'string' || !v.session_id ||
      !STATES.has(v.state as CaptureState) ||
      ![v.captured_frames,v.transcribed_through_frame,v.chunks,v.pending_chunks,v.last_event_sequence].every(nonnegative) ||
      v.linguistic_completeness !== 'unverified' || typeof v.audio_coverage_complete !== 'boolean' ||
      typeof v.worker_reaped !== 'boolean' || (v.category !== null && typeof v.category !== 'string'))
    throw new Error('Invalid Capture snapshot');
  return {version:1,session_id:v.session_id,state:v.state as CaptureState,
    category:v.category as string|null,captured_frames:v.captured_frames as number,
    transcribed_through_frame:v.transcribed_through_frame as number,chunks:v.chunks as number,
    pending_chunks:v.pending_chunks as number,last_event_sequence:v.last_event_sequence as number,
    audio_coverage_complete:v.audio_coverage_complete as boolean,
    linguistic_completeness:'unverified',worker_reaped:v.worker_reaped as boolean};
}

/** The backend emits checkpoint references, not transcript text, in live events. */
export function projectCaptureEvent(current: CaptureProjection, event: CaptureEvent): CaptureProjection {
  if (TERMINAL.has(current.state) || event.version !== 1 || !current.sessionId || event.session_id !== current.sessionId ||
      !nonnegative(event.sequence) || event.sequence <= current.lastSequence ||
      !nonnegative(event.elapsed_seconds)) return current;
  const next: CaptureProjection = {...current,lastSequence:event.sequence,
    elapsedSeconds:Math.max(current.elapsedSeconds,event.elapsed_seconds)};
  if (event.kind === 'state' || event.kind === 'finished') {
    const state=event.data.state;
    if (STATES.has(state as CaptureState)) next.state=state as CaptureState;
  } else if (event.kind === 'audio_progress' && nonnegative(event.data.captured_frames)) {
    next.capturedFrames=Math.max(next.capturedFrames,event.data.captured_frames);
  } else if (event.kind === 'transcript_checkpoint' && nonnegative(event.data.chunk) && nonnegative(event.data.covered_frames)) {
    const id=`C${String(event.data.chunk).padStart(4,'0')}`;
    next.coveredFrames=Math.max(next.coveredFrames,event.data.covered_frames);
    if (!next.sourceIds.includes(id)) next.sourceIds=[...next.sourceIds,id];
    next.checkpointCount=next.sourceIds.length;
  }
  return next;
}

export function projectCaptureSnapshot(current: CaptureProjection, sample: CaptureSnapshot): CaptureProjection {
  if (TERMINAL.has(current.state)) return current;
  if (current.sessionId && current.sessionId !== sample.session_id) return current;
  if (sample.last_event_sequence < current.lastSequence) return current;
  return {...current,sessionId:sample.session_id,state:sample.state,category:sample.category,
    capturedFrames:sample.captured_frames,coveredFrames:sample.transcribed_through_frame,
    checkpointCount:Math.max(current.checkpointCount,sample.chunks),lastSequence:sample.last_event_sequence};
}

/** A future native Capture bridge may implement this; no session-control HTTP routes exist. */
export interface CaptureSessionPort {
  start(): Promise<CaptureSnapshot>;
  pause(): Promise<CaptureSnapshot>;
  resume(): Promise<CaptureSnapshot>;
  stop(): Promise<CaptureSnapshot>;
  cancel(): Promise<CaptureSnapshot>;
  snapshot(): Promise<CaptureSnapshot>;
  eventsAfter(sequence: number): Promise<{version:1;events:CaptureEvent[];history_truncated:boolean}>;
  readRawCheckpoint(sourceId: string): Promise<RawCheckpoint>;
}

/** These are the implemented HTTP surfaces; route registration is not performed here. */
export const CAPTURE_HTTP_ROUTES = Object.freeze({
  format: '/capture/format',
  importNote: '/library/capture-imports',
  notes: '/library/notes',
  noteRevisions: (id: string) => `/library/notes/${encodeURIComponent(id)}/revisions`,
  noteExport: (id: string) => `/library/notes/${encodeURIComponent(id)}/export`,
});
