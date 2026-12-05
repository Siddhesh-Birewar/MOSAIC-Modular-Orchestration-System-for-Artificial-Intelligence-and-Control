/**
 * Domain types for the simulation layer. Every record produced by this layer is synthetic.
 * The frontend never reads local files, calls a model or contacts a backend.
 */

export type ViewId =
  | 'home'
  | 'chat'
  | 'capture'
  | 'knowledge'
  | 'learning'
  | 'memory'
  | 'tasks'
  | 'calendar'
  | 'projects'
  | 'documents'
  | 'automations'
  | 'plugins'
  | 'models'
  | 'resources'
  | 'settings'
  | 'privacy';

export type PresentationMode = 'workspace' | 'immersive' | 'orb';
export type ThemePreference = 'dark' | 'light' | 'system';

export type VoiceState =
  | 'idle'
  | 'listening'
  | 'transcribing'
  | 'awaiting-confirmation'
  | 'thinking'
  | 'speaking'
  | 'awaiting-tool-approval'
  | 'paused'
  | 'cancelled'
  | 'resource-deferred'
  | 'error'
  | 'disconnected';

export interface Citation {
  id: string;
  documentId: string;
  title: string;
  page: number;
  excerpt: string;
}

export type MessageStatus = 'complete' | 'streaming' | 'cancelled' | 'deferred' | 'error';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  status: MessageStatus;
  citations: Citation[];
}

export interface Conversation {
  id: string;
  title: string;
  group: 'Today' | 'Yesterday' | 'Earlier';
  projectId: string | null;
  pinned: boolean;
  archived: boolean;
  messages: ChatMessage[];
}

export interface TranscriptSegment {
  id: string;
  time: string;
  text: string;
  uncertainWords: string[];
  flags: Array<'possible-duplicate' | 'possible-gap'>;
}

export type CaptureStatus = 'idle' | 'recording' | 'paused';

export interface LiveCapture {
  status: CaptureStatus;
  title: string;
  elapsedSeconds: number;
  capturedSeconds: number;
  limitSeconds: number;
}

export interface CaptureSession {
  id: string;
  title: string;
  date: string;
  outcome: 'complete' | 'cancelled';
  elapsedSeconds: number;
  capturedSeconds: number;
  chunksTotal: number;
  chunksTranscribed: number;
  raw: TranscriptSegment[];
  cleaned: TranscriptSegment[];
  notesMarkdown: string;
  checkpoints: Array<{ time: string; label: string }>;
  revisions: Array<{ at: string; summary: string }>;
  grammarStatus: 'complete' | 'deferred';
  approved: boolean;
}

export interface Task {
  id: string;
  title: string;
  kind: 'task' | 'reminder';
  priority: 'high' | 'medium' | 'low';
  due: string;
  dueGroup: 'overdue' | 'today' | 'upcoming' | 'none';
  status: 'open' | 'done' | 'proposed' | 'cancelled';
  project: string | null;
  tags: string[];
  recurrence: string;
  source: string;
}

export interface MemoryItem {
  id: string;
  category: 'preference' | 'fact' | 'learning' | 'project';
  text: string;
  source: string;
  updated: string;
  status: 'saved' | 'suggested';
  enabled: boolean;
}

export interface Note {
  id: string;
  title: string;
  notebook: string;
  folder: string;
  tags: string[];
  favorite: boolean;
  archived: boolean;
  body: string;
  updated: string;
  linkedCaptureId: string | null;
  indexStatus: 'indexed' | 'indexing' | 'stale';
}

export interface DocumentItem {
  id: string;
  name: string;
  collection: string;
  pages: number;
  ocr: 'not-needed' | 'complete' | 'running' | 'failed';
  extraction: string;
  index: 'indexed' | 'indexing' | 'stale' | 'failed';
  progress: number;
}

export interface Project {
  id: string;
  name: string;
  status: 'active' | 'archived';
  summary: string;
  goals: Array<{ label: string; done: boolean }>;
  indexedFiles: number;
  indexFreshness: 'fresh' | 'stale';
  branch: string;
  gitStatus: string[];
  commits: Array<{ hash: string; message: string }>;
  githubStatus: 'not-connected';
}

export interface AutomationRun {
  id: string;
  at: string;
  outcome: 'completed-simulated' | 'awaiting-approval' | 'cancelled';
  detail: string;
}

export interface Automation {
  id: string;
  name: string;
  trigger: string;
  enabled: boolean;
  requiresApproval: boolean;
  steps: string[];
  upcoming: string;
  history: AutomationRun[];
}

export interface Plugin {
  id: string;
  name: string;
  kind: 'native' | 'mcp' | 'future';
  description: string;
  enabled: boolean;
  health: 'healthy' | 'not-configured' | 'unavailable';
  capabilities: string[];
  permissions: string[];
  risk: 'low' | 'medium' | 'high';
  approvalRequired: boolean;
}

export interface Receipt {
  id: string;
  at: string;
  tool: string;
  outcome: 'simulated-success' | 'rejected' | 'partial-failure' | 'awaiting-approval' | 'failed' | 'submitted';
  detail: string;
}

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  tone: 'info' | 'success' | 'warning';
  read: boolean;
  time: string;
}

export interface Settings {
  theme: ThemePreference;
  memoryEnabled: boolean;
  audioRetention: 'delete-after-transcription' | 'keep-7-days' | 'keep-until-deleted';
  showDeveloperPanel: boolean;
  responseDetail: 'quick' | 'detailed';
}

export interface ActiveStream {
  turnId: string;
  conversationId: string;
  messageId: string;
  prompt: string;
}

export interface MosaicState {
  view: ViewId;
  presentation: PresentationMode;
  sidebarCollapsed: boolean;
  commandPaletteOpen: boolean;
  notificationsOpen: boolean;
  focusMode: boolean;
  voiceState: VoiceState;
  simulatedLevel: number;
  activeConversationId: string;
  conversations: Conversation[];
  stream: ActiveStream | null;
  capture: LiveCapture;
  captureSessions: CaptureSession[];
  tasks: Task[];
  memories: MemoryItem[];
  notes: Note[];
  documents: DocumentItem[];
  projects: Project[];
  automations: Automation[];
  plugins: Plugin[];
  receipts: Receipt[];
  notifications: AppNotification[];
  settings: Settings;
}
