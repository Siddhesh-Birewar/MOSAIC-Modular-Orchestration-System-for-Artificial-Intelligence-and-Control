import {
  CAPTURE_LIMIT_SECONDS,
  initialActiveConversationId,
  initialAutomations,
  initialCaptureSessions,
  initialDocuments,
  initialMemories,
  initialPlugins,
  initialProjects,
  initialReceipts,
  initialSettings,
} from './fixtures';
import { createMockSnapshot } from './view-adapters';
import type { WireStreamEvent } from '../contract/wire';
import type {
  CaptureSession,
  ChatMessage,
  Conversation,
  MosaicState,
  PresentationMode,
  Receipt,
  Settings,
  Task,
  ViewId,
  VoiceState,
} from './types';

export type MosaicAction =
  | { type: 'navigate'; view: ViewId }
  | { type: 'setPresentation'; mode: PresentationMode }
  | { type: 'toggleSidebar' }
  | { type: 'toggleFocusMode' }
  | { type: 'setCommandPalette'; open: boolean }
  | { type: 'setNotificationsOpen'; open: boolean }
  | { type: 'setVoiceState'; state: VoiceState }
  | { type: 'setSimulatedLevel'; level: number }
  | { type: 'selectConversation'; id: string }
  | { type: 'createConversation'; id: string }
  | { type: 'renameConversation'; id: string; title: string }
  | { type: 'togglePinned'; id: string }
  | { type: 'toggleArchived'; id: string }
  | { type: 'deleteConversation'; id: string }
  | { type: 'sendMessage'; conversationId: string; userMessageId: string; assistantMessageId: string; text: string }
  | { type: 'regenerate'; conversationId: string; assistantMessageId: string }
  | { type: 'editUserMessage'; conversationId: string; messageId: string; text: string; assistantMessageId: string }
  | { type: 'stopGeneration' }
  | { type: 'streamEvent'; turnId: string; event: WireStreamEvent }
  | { type: 'streamFailed'; turnId: string; message: string }
  | { type: 'captureStart'; title: string }
  | { type: 'capturePause' }
  | { type: 'captureResume' }
  | { type: 'captureStop'; sessionId: string }
  | { type: 'captureCancel' }
  | { type: 'captureTick' }
  | { type: 'captureApprove'; sessionId: string }
  | { type: 'toggleTaskDone'; id: string }
  | { type: 'approveProposal'; id: string }
  | { type: 'dismissProposal'; id: string }
  | { type: 'addTask'; task: Task }
  | { type: 'toggleMemory'; id: string }
  | { type: 'acceptMemory'; id: string }
  | { type: 'dismissMemory'; id: string }
  | { type: 'deleteMemory'; id: string }
  | { type: 'editMemory'; id: string; text: string }
  | { type: 'updateNoteBody'; id: string; body: string }
  | { type: 'toggleNoteFavorite'; id: string }
  | { type: 'setNoteArchived'; id: string; archived: boolean }
  | { type: 'toggleAutomation'; id: string }
  | { type: 'runAutomation'; id: string; runId: string }
  | { type: 'resolveApproval'; automationId: string; runId: string; approve: boolean }
  | { type: 'togglePlugin'; id: string }
  | { type: 'markAllNotificationsRead' }
  | { type: 'updateSettings'; patch: Partial<Settings> };

export function createInitialState(): MosaicState {
  const snapshot = createMockSnapshot();
  return {
    view: 'home',
    presentation: 'workspace',
    sidebarCollapsed: false,
    commandPaletteOpen: false,
    notificationsOpen: false,
    focusMode: false,
    voiceState: 'listening',
    simulatedLevel: 0.5,
    activeConversationId: initialActiveConversationId,
    conversations: snapshot.conversations,
    stream: null,
    capture: { status: 'idle', title: '', elapsedSeconds: 0, capturedSeconds: 0, limitSeconds: CAPTURE_LIMIT_SECONDS },
    captureSessions: initialCaptureSessions,
    tasks: snapshot.tasks,
    memories: initialMemories,
    notes: snapshot.notes,
    documents: initialDocuments,
    projects: initialProjects,
    automations: initialAutomations,
    plugins: initialPlugins,
    receipts: initialReceipts,
    notifications: snapshot.notifications,
    settings: initialSettings,
  };
}

function mapConversation(
  conversations: Conversation[],
  id: string,
  update: (conversation: Conversation) => Conversation,
): Conversation[] {
  return conversations.map((conversation) => (conversation.id === id ? update(conversation) : conversation));
}

function mapMessage(messages: ChatMessage[], id: string, update: (message: ChatMessage) => ChatMessage): ChatMessage[] {
  return messages.map((message) => (message.id === id ? update(message) : message));
}

/** Turn identity is derived from the assistant message, so the reducer stays pure. */
export function turnIdFor(assistantMessageId: string): string {
  return `turn-${assistantMessageId}`;
}

/** Adds the placeholder assistant message and records a pending turn. The effect in the store performs the request. */
function beginTurn(state: MosaicState, conversationId: string, assistantMessageId: string, prompt: string): MosaicState {
  const assistant: ChatMessage = { id: assistantMessageId, role: 'assistant', content: '', status: 'streaming', citations: [] };
  return {
    ...state,
    conversations: mapConversation(state.conversations, conversationId, (c) => ({ ...c, messages: [...c.messages, assistant] })),
    stream: { turnId: turnIdFor(assistantMessageId), conversationId, messageId: assistantMessageId, prompt },
    voiceState: 'thinking',
  };
}

function receiptFor(state: MosaicState, turnId: string, tool: string, outcome: Receipt['outcome'], detail: string): Receipt {
  return {
    id: `${turnId}-rc-${state.receipts.length + 1}`,
    at: 'Just now',
    tool,
    outcome,
    detail,
  };
}

const TOOL_OUTCOME_DETAIL: Record<string, string> = {
  launch_requested: 'Launch request submitted. The window and playback are not verified.',
  apple_event_returned_success: 'Apple-event returned success. Audible playback is not verified.',
};

function applyStreamEvent(state: MosaicState, event: WireStreamEvent): MosaicState {
  const stream = state.stream;
  if (!stream) return state;
  const { conversationId, messageId, turnId } = stream;
  const updateAssistant = (update: (m: ChatMessage) => ChatMessage): Conversation[] =>
    mapConversation(state.conversations, conversationId, (c) => ({ ...c, messages: mapMessage(c.messages, messageId, update) }));

  switch (event.event) {
    case 'start':
      return { ...state, voiceState: 'thinking' };
    case 'token':
      return {
        ...state,
        voiceState: 'speaking',
        conversations: updateAssistant((m) => ({ ...m, content: m.content + event.text })),
      };
    case 'approval_required':
      return {
        ...state,
        voiceState: 'awaiting-tool-approval',
        receipts: [
          receiptFor(
            state,
            turnId,
            event.tool_id,
            'awaiting-approval',
            `Waiting for a fresh decision. Expires in ${event.expires_in_seconds} seconds. Nothing ran.`,
          ),
          ...state.receipts,
        ],
      };
    case 'tool_failure':
      return {
        ...state,
        receipts: [
          receiptFor(state, turnId, event.tool_id, 'failed', `Failed (${event.category}). Nothing is reported as successful.`),
          ...state.receipts,
        ],
      };
    case 'tool_outcome':
      return {
        ...state,
        receipts: [
          receiptFor(
            state,
            turnId,
            event.tool_id,
            'submitted',
            TOOL_OUTCOME_DETAIL[event.status] ?? `Status reported: ${event.status}.`,
          ),
          ...state.receipts,
        ],
      };
    case 'speech_segment':
    case 'voice_warning':
      return state;
    case 'done': {
      const proposal = event.automation_proposal;
      const proposedTask: Task[] = proposal
        ? [
            {
              id: `t-${turnId}`,
              title: proposal.text.slice(0, 80),
              kind: 'task',
              priority: 'medium',
              due: 'Proposed',
              dueGroup: 'none',
              status: 'proposed',
              project: null,
              tags: [],
              recurrence: 'None',
              source: 'AI proposal from chat (needs approval)',
            },
          ]
        : [];
      return {
        ...state,
        stream: null,
        voiceState: 'idle',
        conversations: updateAssistant((m) => ({ ...m, status: 'complete' })),
        tasks: [...proposedTask, ...state.tasks],
      };
    }
    case 'error':
      return {
        ...state,
        stream: null,
        voiceState: 'error',
        conversations: updateAssistant((m) => ({ ...m, status: 'error', content: m.content || event.detail })),
      };
    default:
      return state;
  }
}

function failStream(state: MosaicState, turnId: string, message: string): MosaicState {
  const stream = state.stream;
  if (!stream || stream.turnId !== turnId) return state;
  return {
    ...state,
    stream: null,
    voiceState: 'error',
    conversations: mapConversation(state.conversations, stream.conversationId, (c) => ({
      ...c,
      messages: mapMessage(c.messages, stream.messageId, (m) => ({ ...m, status: 'error', content: m.content || message })),
    })),
  };
}

function finalizeCapture(state: MosaicState, sessionId: string): MosaicState {
  const { capture } = state;
  if (capture.status === 'idle' || capture.capturedSeconds === 0) {
    return { ...state, capture: { ...capture, status: 'idle', elapsedSeconds: 0, capturedSeconds: 0, title: '' }, voiceState: 'idle' };
  }
  const template = initialCaptureSessions[0];
  const chunksTotal = Math.ceil(capture.capturedSeconds / 30);
  const session: CaptureSession = {
    ...template,
    id: sessionId,
    title: capture.title.trim() || 'Untitled capture',
    date: 'Today',
    outcome: 'complete',
    elapsedSeconds: capture.elapsedSeconds,
    capturedSeconds: capture.capturedSeconds,
    chunksTotal,
    chunksTranscribed: chunksTotal,
    checkpoints: [{ time: '00:00', label: 'Session start' }],
    revisions: [{ at: 'Today', summary: 'Generated deterministic notes' }],
    approved: false,
  };
  return {
    ...state,
    captureSessions: [session, ...state.captureSessions],
    capture: { status: 'idle', title: '', elapsedSeconds: 0, capturedSeconds: 0, limitSeconds: CAPTURE_LIMIT_SECONDS },
    voiceState: 'idle',
    notifications: [
      {
        id: `n-${sessionId}`,
        title: 'Capture saved',
        detail: 'Deterministic notes are ready. The grammar pass is deferred until resources are available.',
        tone: 'success',
        read: false,
        time: 'Today',
      },
      ...state.notifications,
    ],
  };
}

export function mosaicReducer(state: MosaicState, action: MosaicAction): MosaicState {
  switch (action.type) {
    case 'navigate':
      return { ...state, view: action.view, commandPaletteOpen: false };
    case 'setPresentation':
      return { ...state, presentation: action.mode };
    case 'toggleSidebar':
      return { ...state, sidebarCollapsed: !state.sidebarCollapsed };
    case 'toggleFocusMode':
      return { ...state, focusMode: !state.focusMode };
    case 'setCommandPalette':
      return { ...state, commandPaletteOpen: action.open };
    case 'setNotificationsOpen':
      return { ...state, notificationsOpen: action.open };
    case 'setVoiceState':
      return { ...state, voiceState: action.state };
    case 'setSimulatedLevel':
      return { ...state, simulatedLevel: action.level };

    case 'selectConversation':
      return { ...state, activeConversationId: action.id, view: 'chat' };
    case 'createConversation': {
      const conversation: Conversation = {
        id: action.id,
        title: 'New conversation',
        group: 'Today',
        projectId: null,
        pinned: false,
        archived: false,
        messages: [],
      };
      return { ...state, conversations: [conversation, ...state.conversations], activeConversationId: action.id, view: 'chat' };
    }
    case 'renameConversation': {
      const title = action.title.trim();
      if (!title) return state;
      return { ...state, conversations: mapConversation(state.conversations, action.id, (c) => ({ ...c, title })) };
    }
    case 'togglePinned':
      return { ...state, conversations: mapConversation(state.conversations, action.id, (c) => ({ ...c, pinned: !c.pinned })) };
    case 'toggleArchived':
      return { ...state, conversations: mapConversation(state.conversations, action.id, (c) => ({ ...c, archived: !c.archived })) };
    case 'deleteConversation': {
      const remaining = state.conversations.filter((c) => c.id !== action.id);
      const nextActive = state.activeConversationId === action.id ? (remaining[0]?.id ?? '') : state.activeConversationId;
      const stopping = state.stream?.conversationId === action.id;
      return { ...state, conversations: remaining, activeConversationId: nextActive, stream: stopping ? null : state.stream };
    }

    case 'sendMessage': {
      const text = action.text.trim();
      if (!text || state.stream) return state;
      const userMessage: ChatMessage = { id: action.userMessageId, role: 'user', content: text, status: 'complete', citations: [] };
      const withUser: MosaicState = {
        ...state,
        conversations: mapConversation(state.conversations, action.conversationId, (c) => ({
          ...c,
          title: c.messages.length === 0 ? text.slice(0, 48) : c.title,
          messages: [...c.messages, userMessage],
        })),
      };
      return beginTurn(withUser, action.conversationId, action.assistantMessageId, text);
    }
    case 'regenerate': {
      const conversation = state.conversations.find((c) => c.id === action.conversationId);
      if (!conversation || state.stream) return state;
      const index = conversation.messages.findIndex((m) => m.id === action.assistantMessageId);
      const previousUser = conversation.messages.slice(0, index).reverse().find((m) => m.role === 'user');
      if (index < 0 || !previousUser) return state;
      const trimmed: MosaicState = {
        ...state,
        conversations: mapConversation(state.conversations, action.conversationId, (c) => ({
          ...c,
          messages: c.messages.slice(0, index),
        })),
      };
      return beginTurn(trimmed, action.conversationId, action.assistantMessageId, previousUser.content);
    }
    case 'editUserMessage': {
      const text = action.text.trim();
      if (!text || state.stream) return state;
      const conversation = state.conversations.find((c) => c.id === action.conversationId);
      const index = conversation?.messages.findIndex((m) => m.id === action.messageId) ?? -1;
      if (index < 0) return state;
      const edited: MosaicState = {
        ...state,
        conversations: mapConversation(state.conversations, action.conversationId, (c) => ({
          ...c,
          messages: c.messages.slice(0, index).concat({ ...c.messages[index], content: text }),
        })),
      };
      return beginTurn(edited, action.conversationId, action.assistantMessageId, text);
    }
    case 'stopGeneration': {
      if (!state.stream) return state;
      const { conversationId, messageId } = state.stream;
      return {
        ...state,
        stream: null,
        voiceState: 'cancelled',
        conversations: mapConversation(state.conversations, conversationId, (c) => ({
          ...c,
          messages: mapMessage(c.messages, messageId, (m) => ({ ...m, status: 'cancelled' })),
        })),
      };
    }
    case 'streamEvent': {
      if (state.stream?.turnId !== action.turnId) return state;
      return applyStreamEvent(state, action.event);
    }
    case 'streamFailed':
      return failStream(state, action.turnId, action.message);

    case 'captureStart':
      if (state.capture.status !== 'idle') return state;
      return {
        ...state,
        capture: { ...state.capture, status: 'recording', title: action.title, elapsedSeconds: 0, capturedSeconds: 0 },
        voiceState: 'listening',
      };
    case 'capturePause':
      if (state.capture.status !== 'recording') return state;
      return { ...state, capture: { ...state.capture, status: 'paused' }, voiceState: 'paused' };
    case 'captureResume':
      if (state.capture.status !== 'paused') return state;
      return { ...state, capture: { ...state.capture, status: 'recording' }, voiceState: 'listening' };
    case 'captureStop':
      if (state.capture.status === 'idle') return state;
      return finalizeCapture(state, action.sessionId);
    case 'captureCancel':
      return {
        ...state,
        capture: { status: 'idle', title: '', elapsedSeconds: 0, capturedSeconds: 0, limitSeconds: CAPTURE_LIMIT_SECONDS },
        voiceState: 'cancelled',
      };
    case 'captureTick': {
      if (state.capture.status === 'idle') return state;
      const elapsedSeconds = state.capture.elapsedSeconds + 1;
      const capturedSeconds =
        state.capture.status === 'recording' ? state.capture.capturedSeconds + 1 : state.capture.capturedSeconds;
      const next: MosaicState = { ...state, capture: { ...state.capture, elapsedSeconds, capturedSeconds } };
      if (elapsedSeconds >= state.capture.limitSeconds) {
        return finalizeCapture(next, `capture-limit-${state.captureSessions.length + 1}`);
      }
      return next;
    }
    case 'captureApprove':
      return {
        ...state,
        captureSessions: state.captureSessions.map((s) => (s.id === action.sessionId ? { ...s, approved: true } : s)),
      };

    case 'toggleTaskDone':
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.id ? { ...t, status: t.status === 'done' ? 'open' : 'done' } : t,
        ),
      };
    case 'approveProposal':
      return { ...state, tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, status: 'open' } : t)) };
    case 'dismissProposal':
      return { ...state, tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, status: 'cancelled' } : t)) };
    case 'addTask':
      return { ...state, tasks: [action.task, ...state.tasks] };

    case 'toggleMemory':
      return { ...state, memories: state.memories.map((m) => (m.id === action.id ? { ...m, enabled: !m.enabled } : m)) };
    case 'acceptMemory':
      return {
        ...state,
        memories: state.memories.map((m) => (m.id === action.id ? { ...m, status: 'saved', enabled: true } : m)),
      };
    case 'dismissMemory':
    case 'deleteMemory':
      return { ...state, memories: state.memories.filter((m) => m.id !== action.id) };
    case 'editMemory': {
      const text = action.text.trim();
      if (!text) return state;
      return { ...state, memories: state.memories.map((m) => (m.id === action.id ? { ...m, text } : m)) };
    }

    case 'updateNoteBody':
      return { ...state, notes: state.notes.map((n) => (n.id === action.id ? { ...n, body: action.body, updated: 'Just now' } : n)) };
    case 'toggleNoteFavorite':
      return { ...state, notes: state.notes.map((n) => (n.id === action.id ? { ...n, favorite: !n.favorite } : n)) };
    case 'setNoteArchived':
      return { ...state, notes: state.notes.map((n) => (n.id === action.id ? { ...n, archived: action.archived } : n)) };

    case 'toggleAutomation':
      return { ...state, automations: state.automations.map((a) => (a.id === action.id ? { ...a, enabled: !a.enabled } : a)) };
    case 'runAutomation':
      return {
        ...state,
        automations: state.automations.map((a) => {
          if (a.id !== action.id) return a;
          const run = a.requiresApproval
            ? { id: action.runId, at: 'Just now', outcome: 'awaiting-approval' as const, detail: 'Waiting for your approval. Nothing has run.' }
            : { id: action.runId, at: 'Just now', outcome: 'completed-simulated' as const, detail: 'Simulated run finished. No real action was taken.' };
          return { ...a, history: [run, ...a.history] };
        }),
      };
    case 'resolveApproval': {
      const automation = state.automations.find((a) => a.id === action.automationId);
      const run = automation?.history.find((r) => r.id === action.runId);
      if (!automation || !run || run.outcome !== 'awaiting-approval') return state;
      const outcome = action.approve ? ('completed-simulated' as const) : ('cancelled' as const);
      const detail = action.approve
        ? 'Approved. Simulated completion only; no files were deleted.'
        : 'Rejected by you. Nothing ran.';
      return {
        ...state,
        automations: state.automations.map((a) =>
          a.id === action.automationId
            ? { ...a, history: a.history.map((r) => (r.id === action.runId ? { ...r, outcome, detail } : r)) }
            : a,
        ),
        receipts: [
          {
            id: `rc-${action.runId}`,
            at: 'Just now',
            tool: automation.name,
            outcome: action.approve ? 'simulated-success' : 'rejected',
            detail,
          },
          ...state.receipts,
        ],
      };
    }

    case 'togglePlugin':
      return { ...state, plugins: state.plugins.map((p) => (p.id === action.id ? { ...p, enabled: !p.enabled } : p)) };

    case 'markAllNotificationsRead':
      return { ...state, notifications: state.notifications.map((n) => ({ ...n, read: true })) };
    case 'updateSettings':
      return { ...state, settings: { ...state.settings, ...action.patch } };
    default:
      return state;
  }
}
