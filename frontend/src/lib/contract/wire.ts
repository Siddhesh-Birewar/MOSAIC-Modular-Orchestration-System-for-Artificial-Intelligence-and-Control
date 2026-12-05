/**
 * Wire shapes from docs/FRONTEND_BACKEND_CONTRACT.md (backend contract 1.0.0).
 * Names are the backend's snake_case. Fields the contract describes as dynamic or
 * optional are typed loosely on purpose; do not fabricate values for them.
 */

export type WireRole = 'user' | 'assistant';

export interface WireMessage {
  role: WireRole;
  content: string;
}

export interface WireConversationSummary {
  id: string;
  model: string;
  created_at: string;
}

export interface WireConversation extends WireConversationSummary {
  messages: WireMessage[];
}

export interface WireAutomationProposal {
  text: string;
}

/** Proposal text is never an active schedule. */
export interface WireChatResponse {
  conversation_id: string;
  model: string;
  response: string;
  metrics: Record<string, number | null>;
  citations: Record<string, unknown>[];
  retrieved_sources: unknown[];
  rag: Record<string, unknown> | null;
  automation_proposal: WireAutomationProposal | null;
}

export interface WireCheckpoint {
  source_id: string;
  record_sequence: number;
  start_frame: number;
  end_frame: number;
  text_sha256: string;
}

/** Owner-attested opaque references. Not clickable URLs and not proof of complete recognition. */
export interface WireCaptureSource {
  session_id: string;
  raw_reference: string | null;
  raw_sha256: string;
  notes_revision: number;
  cleaned_revision: number;
  notes_sha256: string;
  checkpoints: WireCheckpoint[];
  linguistic_completeness: 'unverified';
}

export type WireSemanticState = 'ready' | 'archived' | 'unindexed_or_stale';

export interface WireNote {
  id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
  category: string | null;
  subject_id: string | null;
  subject: string | null;
  tags: string[];
  archived: boolean;
  revision: number;
  capture: WireCaptureSource | null;
  semantic_document_id: string | null;
  semantic_state: WireSemanticState;
}

export interface WireNoteRevision {
  note_id: string;
  revision: number;
  title: string;
  content: string;
  category: string | null;
  subject_id: string | null;
  tags: string[];
  archived: boolean;
  capture: WireCaptureSource | null;
  created_at: string;
}

/** Semantic and hybrid results are chunks, never whole notes. */
export interface WireKnowledgeChunk {
  note_id: string;
  note_revision: number;
  [field: string]: unknown;
}

export type WireNoteSearchResult =
  | { mode: 'keyword'; results: WireNote[] }
  | { mode: 'semantic' | 'hybrid'; results: WireKnowledgeChunk[]; unindexed_notes: string[] };

export type WireTaskState = 'proposed' | 'open' | 'completed' | 'cancelled' | 'rejected';
export type WireTaskPriority = 'low' | 'normal' | 'high';
export type WireTaskOrigin = 'manual' | 'ai_proposal';
export type WireReminderState = 'scheduled' | 'notification_recorded' | 'needs_approval' | 'inactive';

export interface WireTask {
  id: string;
  title: string;
  description: string | null;
  origin: WireTaskOrigin;
  state: WireTaskState;
  priority: WireTaskPriority;
  revision: number;
  note_id: string | null;
  note_revision: number | null;
  automation_id: string | null;
  created_at: string;
  updated_at: string;
  due_at: string | null;
  remind_at: string | null;
  approved_at: string | null;
  reminder_enabled: boolean;
  reminder_next_run: string | null;
  reminder_state: WireReminderState;
}

/** Local inbox records. Not a native OS notification and not proof the owner read it. */
export interface WireNotification {
  id: string;
  automation_id: string;
  run_id: string | null;
  title: string;
  message: string;
  severity: string;
  created: string;
  read: boolean;
}

export type WireToolOutcomeStatus = 'launch_requested' | 'apple_event_returned_success' | (string & {});

/** SSE frames from POST /chat/stream. Field names follow the contract's event table. */
export type WireStreamEvent =
  | { event: 'start'; conversation_id: string; model: string; turn_id: string }
  | { event: 'token'; text: string }
  | {
      event: 'approval_required';
      approval_id: string;
      tool_id: string;
      arguments: Record<string, unknown>;
      expires_in_seconds: number;
    }
  | { event: 'tool_failure'; tool_id: string; category: string }
  | { event: 'tool_outcome'; tool_id: string; status: WireToolOutcomeStatus }
  | {
      event: 'speech_segment';
      sequence: number;
      segment_id: string;
      text: string;
      language: string;
      safety: 'tool_free' | 'completed_orchestration';
    }
  | { event: 'voice_warning'; category: 'response_language_mismatch'; recovery: 'one_tool_free_rewrite' }
  | {
      event: 'done';
      conversation_id: string;
      model: string;
      metrics: Record<string, number | null>;
      tool_count: number;
      source?: string;
      automation_proposal?: WireAutomationProposal | null;
    }
  | { event: 'error'; detail: string };

export type WireCaptureState =
  | 'idle'
  | 'starting'
  | 'recording'
  | 'pausing'
  | 'paused'
  | 'resuming'
  | 'stopping'
  | 'draining'
  | 'cancelling'
  | 'releasing'
  | 'completed'
  | 'cancelled'
  | 'failed';

/** Local CaptureSession events. There is no HTTP event stream for capture. */
export type WireCaptureEvent =
  | { version: 1; session_id: string; sequence: number; kind: 'state'; elapsed_seconds: number; data: { state: WireCaptureState } }
  | { version: 1; session_id: string; sequence: number; kind: 'audio_progress'; elapsed_seconds: number; data: Record<string, unknown> }
  | { version: 1; session_id: string; sequence: number; kind: 'transcript_checkpoint'; elapsed_seconds: number; data: Record<string, unknown> }
  | { version: 1; session_id: string; sequence: number; kind: 'finished'; elapsed_seconds: number; data: Record<string, unknown> };

export interface WireCaptureSnapshot {
  captured_frames: number;
  transcribed_through_frame: number;
  chunks: number;
  pending_chunks: number;
  last_event_sequence: number;
  audio_coverage_complete: boolean;
  linguistic_completeness: 'unverified';
  worker_reaped: boolean;
}

/** Null means unknown, never zero. */
export interface WireResourceStatus {
  host: Record<string, number | null>;
  policy: Record<string, unknown>;
  residency: Record<string, unknown>;
  active_model_requests: number;
  reserved_bytes: number | null;
  counters: Record<string, number>;
  last_reason: string | null;
}

export interface WireVoiceTranscription {
  text: string;
  language: string;
  requested_language: 'auto' | 'en' | 'hi';
  segments: { start: number; end: number; text: string }[];
  language_source: string;
  validation: { accepted: boolean; category: string | null; scripts: string[] };
  transcription_seconds: number;
}

/** Runtime errors are {detail: string}. Validation errors are {detail: [{loc, type}]} with no submitted values. */
export type WireErrorBody =
  | { detail: string }
  | { detail: { loc: ('body' | 'query' | 'path' | 'header')[]; type: string }[] };
