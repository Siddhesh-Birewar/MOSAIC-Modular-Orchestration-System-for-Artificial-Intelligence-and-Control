import { MosaicApiError } from './errors';
import type { MosaicProvider, SearchMode, StreamChatInput, StreamChatOptions } from './provider';
import { createSseParser, parseStreamEvent } from './sse';
import { mockConversations, mockNotes, mockNotifications, mockResources, mockTasks } from './mock-data';
import type {
  WireConversation,
  WireConversationSummary,
  WireNote,
  WireNoteSearchResult,
  WireNotification,
  WireResourceStatus,
  WireStreamEvent,
  WireTask,
  WireTaskState,
} from './wire';

const CHUNK_CHARACTERS = 7;
const CHUNK_DELAY_MS = 40;
const MOCK_MODEL = 'mock-local';

/**
 * Preview transport. Responses are built as real SSE text, split at arbitrary byte boundaries,
 * and parsed by the same parser a live transport would use. No network request is made.
 */
export function createMockProvider(): MosaicProvider {
  const conversations = structuredClone(mockConversations);
  const tasks = structuredClone(mockTasks);
  const notes = structuredClone(mockNotes);
  const notifications = structuredClone(mockNotifications);
  let turnCounter = 0;

  function findConversation(id: string): WireConversation {
    const conversation = conversations.find((c) => c.id === id);
    if (!conversation) throw new MosaicApiError('not_found', 404);
    return conversation;
  }

  return {
    transport: 'mock',

    async streamChat(input: StreamChatInput, options: StreamChatOptions) {
      const conversationId = input.conversation_id ?? `conv-${Date.now().toString(36)}`;
      turnCounter += 1;
      const frames = buildTurnEvents(input.message, conversationId, `turn-${turnCounter}`);
      const sse = frames.map(toSseText).join('');
      let terminal: WireStreamEvent['event'] | null = null;
      const parser = createSseParser((frame) => {
        const event = parseStreamEvent(frame);
        if (!event) return;
        if (event.event === 'done' || event.event === 'error') terminal = event.event;
        options.onEvent(event);
      });

      for (let offset = 0; offset < sse.length; offset += CHUNK_CHARACTERS) {
        await delay(CHUNK_DELAY_MS, options.signal);
        parser.push(sse.slice(offset, offset + CHUNK_CHARACTERS));
      }
      const cutMidFrame = parser.finish();

      if (cutMidFrame || terminal === null) throw new MosaicApiError('stream_incomplete');
      if (terminal === 'done') recordTurn(conversations, conversationId, input.message, frames);
    },

    async listConversations(): Promise<WireConversationSummary[]> {
      return conversations.map(({ id, model, created_at }) => ({ id, model, created_at }));
    },

    async getConversation(id: string): Promise<WireConversation> {
      return structuredClone(findConversation(id));
    },

    async listNotes(): Promise<WireNote[]> {
      return structuredClone(notes);
    },

    async searchNotes(query: string, mode: SearchMode): Promise<WireNoteSearchResult> {
      const needle = query.trim().toLowerCase();
      if (mode === 'keyword') {
        return {
          mode: 'keyword',
          results: structuredClone(notes.filter((n) => n.title.toLowerCase().includes(needle) || n.content.toLowerCase().includes(needle))),
        };
      }
      return {
        mode,
        results: notes
          .filter((n) => n.semantic_state === 'ready' && n.content.toLowerCase().includes(needle))
          .map((n) => ({ note_id: n.id, note_revision: n.revision, text: n.content.slice(0, 120) })),
        unindexed_notes: notes.filter((n) => n.semantic_state !== 'ready').map((n) => n.id),
      };
    },

    async listTasks(state?: WireTaskState): Promise<WireTask[]> {
      return structuredClone(state ? tasks.filter((t) => t.state === state) : tasks);
    },

    async approveTask(id: string, revision: number): Promise<WireTask> {
      const task = tasks.find((t) => t.id === id);
      if (!task) throw new MosaicApiError('not_found', 404);
      if (task.revision !== revision) throw new MosaicApiError('stale_revision', 409);
      if (task.state !== 'proposed') throw new MosaicApiError('conflict', 409);
      task.state = 'open';
      task.revision += 1;
      task.approved_at = new Date().toISOString();
      task.updated_at = task.approved_at;
      return structuredClone(task);
    },

    async listNotifications(unreadOnly: boolean): Promise<WireNotification[]> {
      return structuredClone(unreadOnly ? notifications.filter((n) => !n.read) : notifications);
    },

    async markNotificationRead(id: string): Promise<void> {
      const record = notifications.find((n) => n.id === id);
      if (!record) throw new MosaicApiError('not_found', 404);
      record.read = true;
    },

    async decideApproval(): Promise<void> {
      // Approvals only exist inside a streamed turn in the preview; the decision is recorded by the reducer.
    },

    async getResources(): Promise<WireResourceStatus> {
      return structuredClone(mockResources);
    },
  };
}

function buildTurnEvents(message: string, conversationId: string, turnId: string): WireStreamEvent[] {
  const start: WireStreamEvent = { event: 'start', conversation_id: conversationId, model: MOCK_MODEL, turn_id: turnId };
  if (/\bfail\b/i.test(message)) {
    return [start, { event: 'error', detail: 'Simulated failure. No model was called.' }];
  }

  const reply = simulatedReplyFor(message);
  const tokens: WireStreamEvent[] = reply.split(/(?<=\s)/).map((text) => ({ event: 'token', text }));
  const events: WireStreamEvent[] = [start, ...tokens];

  if (/\bdelete\b/i.test(message)) {
    events.push({
      event: 'approval_required',
      approval_id: `approval-${turnId}`,
      tool_id: 'capture.delete_audio',
      arguments: { scope: 'approved sessions' },
      expires_in_seconds: 300,
    });
  }

  events.push({
    event: 'done',
    conversation_id: conversationId,
    model: MOCK_MODEL,
    metrics: { total_seconds: null, tokens: null },
    tool_count: 0,
  });
  return events;
}

function simulatedReplyFor(prompt: string): string {
  const lower = prompt.toLowerCase();
  if (/graph|bfs|breadth|search/.test(lower)) {
    return 'Breadth-first search explores nodes level by level with a queue and a visited set. It finds the shortest path in unweighted graphs.';
  }
  if (/task|remind|tomorrow|schedule/.test(lower)) {
    return 'I can draft a task proposal from this. It appears in Tasks as a proposal, and nothing is scheduled until you approve it.';
  }
  return 'This is a simulated reply. No model was called, so the text is canned for previewing streaming, stop and regenerate.';
}

function toSseText(event: WireStreamEvent): string {
  const { event: name, ...payload } = event;
  return `event: ${name}\ndata: ${JSON.stringify(payload)}\n\n`;
}

function recordTurn(
  conversations: WireConversation[],
  conversationId: string,
  message: string,
  frames: WireStreamEvent[],
): void {
  const reply = frames
    .filter((f): f is Extract<WireStreamEvent, { event: 'token' }> => f.event === 'token')
    .map((f) => f.text)
    .join('');
  const existing = conversations.find((c) => c.id === conversationId);
  const conversation: WireConversation = existing ?? {
    id: conversationId,
    model: MOCK_MODEL,
    created_at: new Date().toISOString(),
    messages: [],
  };
  conversation.messages.push({ role: 'user', content: message }, { role: 'assistant', content: reply });
  if (!existing) conversations.unshift(conversation);
}

function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    function onAbort() {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    }
    signal.addEventListener('abort', onAbort, { once: true });
  });
}
