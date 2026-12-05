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

export interface StreamChatInput {
  message: string;
  conversation_id?: string;
  model?: string;
}

export interface StreamChatOptions {
  signal: AbortSignal;
  onEvent: (event: WireStreamEvent) => void;
}

export type SearchMode = 'keyword' | 'semantic' | 'hybrid';

/**
 * The only seam between the UI and data. The mock implements it today; a desktop transport
 * implements the same methods later. Methods throw MosaicApiError for every failure.
 */
export interface MosaicProvider {
  readonly transport: 'mock' | 'desktop';
  streamChat(input: StreamChatInput, options: StreamChatOptions): Promise<void>;
  listConversations(): Promise<WireConversationSummary[]>;
  getConversation(id: string): Promise<WireConversation>;
  listNotes(): Promise<WireNote[]>;
  searchNotes(query: string, mode: SearchMode): Promise<WireNoteSearchResult>;
  listTasks(state?: WireTaskState): Promise<WireTask[]>;
  approveTask(id: string, revision: number): Promise<WireTask>;
  listNotifications(unreadOnly: boolean): Promise<WireNotification[]>;
  markNotificationRead(id: string): Promise<void>;
  decideApproval(approvalId: string, approved: boolean): Promise<void>;
  getResources(): Promise<WireResourceStatus>;
}
