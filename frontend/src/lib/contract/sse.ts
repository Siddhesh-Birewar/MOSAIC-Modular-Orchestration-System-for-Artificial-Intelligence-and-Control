import type { WireStreamEvent } from './wire';

export interface SseFrame {
  event: string;
  data: string;
}

const KNOWN_EVENTS = new Set<WireStreamEvent['event']>([
  'start',
  'token',
  'approval_required',
  'tool_failure',
  'tool_outcome',
  'speech_segment',
  'voice_warning',
  'done',
  'error',
]);

/**
 * Incremental parser for `event: NAME\ndata: JSON\n\n` frames. Network chunks may split
 * frames anywhere, so bytes are buffered until a blank line closes each frame.
 */
export function createSseParser(onFrame: (frame: SseFrame) => void) {
  let buffer = '';

  return {
    push(chunk: string) {
      buffer += chunk;
      let boundary = buffer.indexOf('\n\n');
      while (boundary !== -1) {
        const raw = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        const frame = parseFrame(raw);
        if (frame) onFrame(frame);
        boundary = buffer.indexOf('\n\n');
      }
    },
    /** Returns true when an unterminated frame was left behind, which means the stream was cut. */
    finish(): boolean {
      const hasPartialFrame = buffer.trim().length > 0;
      buffer = '';
      return hasPartialFrame;
    },
  };
}

function parseFrame(raw: string): SseFrame | null {
  let event = 'message';
  const dataLines: string[] = [];
  for (const line of raw.split('\n')) {
    if (line.startsWith('event:')) event = line.slice(6).trim();
    else if (line.startsWith('data:')) dataLines.push(line.slice(5).replace(/^ /, ''));
  }
  if (dataLines.length === 0) return null;
  return { event, data: dataLines.join('\n') };
}

/** Returns null for unknown or malformed frames so the caller can ignore them safely. */
export function parseStreamEvent(frame: SseFrame): WireStreamEvent | null {
  if (!KNOWN_EVENTS.has(frame.event as WireStreamEvent['event'])) return null;
  let payload: unknown;
  try {
    payload = JSON.parse(frame.data);
  } catch {
    return null;
  }
  if (typeof payload !== 'object' || payload === null) return null;
  return { ...(payload as object), event: frame.event } as WireStreamEvent;
}
