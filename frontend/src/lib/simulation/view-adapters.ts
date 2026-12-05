import { mockConversations, mockNotes, mockNotifications, mockTasks } from '../contract/mock-data';
import type { WireConversation, WireNote, WireNotification, WireTask } from '../contract/wire';
import type { AppNotification, ChatMessage, Conversation, Note, Task } from './types';

/** Fixed reference time so labels are identical on server and client. */
export const MOCK_NOW = Date.parse('2026-12-05T12:00:00Z');

const DAY_MS = 24 * 60 * 60 * 1000;
const TITLE_LENGTH = 48;

const TASK_STATUS: Record<WireTask['state'], Task['status']> = {
  open: 'open',
  completed: 'done',
  proposed: 'proposed',
  cancelled: 'cancelled',
  rejected: 'cancelled',
};

const TASK_PRIORITY: Record<WireTask['priority'], Task['priority']> = {
  high: 'high',
  normal: 'medium',
  low: 'low',
};

function startOfUtcDay(ms: number): number {
  return ms - (((ms % DAY_MS) + DAY_MS) % DAY_MS);
}

function dayLabel(iso: string, now: number): string {
  const days = Math.round((startOfUtcDay(now) - startOfUtcDay(Date.parse(iso))) / DAY_MS);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return iso.slice(0, 10);
}

function timeLabel(iso: string): string {
  return `${iso.slice(11, 16)} UTC`;
}

export function toViewConversation(conversation: WireConversation, now: number): Conversation {
  const messages: ChatMessage[] = conversation.messages.map((message, index) => ({
    id: `${conversation.id}-m${index}`,
    role: message.role,
    content: message.content,
    status: 'complete',
    citations: [],
  }));
  const firstUserMessage = conversation.messages.find((m) => m.role === 'user');
  const days = Math.round((startOfUtcDay(now) - startOfUtcDay(Date.parse(conversation.created_at))) / DAY_MS);
  return {
    id: conversation.id,
    title: firstUserMessage ? firstUserMessage.content.slice(0, TITLE_LENGTH) : 'New conversation',
    group: days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : 'Earlier',
    projectId: null,
    pinned: false,
    archived: false,
    messages,
  };
}

export function toViewTask(task: WireTask, now: number): Task {
  const status = TASK_STATUS[task.state];
  const dueMs = task.due_at ? Date.parse(task.due_at) : null;
  const startToday = startOfUtcDay(now);

  let dueGroup: Task['dueGroup'] = 'none';
  if (status === 'open' && dueMs !== null) {
    if (dueMs < startToday) dueGroup = 'overdue';
    else if (dueMs < startToday + DAY_MS) dueGroup = 'today';
    else dueGroup = 'upcoming';
  }

  let due = 'No due date';
  if (task.state === 'completed') due = 'Done';
  else if (task.state === 'proposed') due = 'Proposed';
  else if (task.due_at) due = `${dayLabel(task.due_at, now)} ${timeLabel(task.due_at)}`;

  return {
    id: task.id,
    title: task.title,
    kind: task.reminder_enabled || task.remind_at ? 'reminder' : 'task',
    priority: TASK_PRIORITY[task.priority],
    due,
    dueGroup,
    status,
    project: null,
    tags: [],
    recurrence: 'None',
    source: task.origin === 'ai_proposal' ? 'AI proposal (needs approval)' : 'Manual',
  };
}

export function toViewNote(note: WireNote, now: number): Note {
  return {
    id: note.id,
    title: note.title,
    notebook: note.subject ?? 'Unfiled',
    folder: note.category ?? 'General',
    tags: note.tags,
    favorite: false,
    archived: note.archived,
    body: note.content,
    updated: dayLabel(note.updated_at, now),
    linkedCaptureId: note.capture?.session_id ?? null,
    indexStatus: note.semantic_state === 'ready' || note.archived ? 'indexed' : 'stale',
  };
}

const SEVERITY_TONE: Record<string, AppNotification['tone']> = {
  warning: 'warning',
  success: 'success',
  info: 'info',
};

export function toViewNotification(notification: WireNotification, now: number): AppNotification {
  return {
    id: notification.id,
    title: notification.title,
    detail: notification.message,
    tone: SEVERITY_TONE[notification.severity] ?? 'info',
    read: notification.read,
    time: `${dayLabel(notification.created, now)} ${timeLabel(notification.created)}`,
  };
}

/** Mock snapshot produced through the same mapping a live transport would use. */
export function createMockSnapshot(now: number = MOCK_NOW) {
  return {
    conversations: mockConversations.map((c) => toViewConversation(c, now)),
    tasks: mockTasks.map((t) => toViewTask(t, now)),
    notes: mockNotes.map((n) => toViewNote(n, now)),
    notifications: mockNotifications.map((n) => toViewNotification(n, now)),
  };
}
