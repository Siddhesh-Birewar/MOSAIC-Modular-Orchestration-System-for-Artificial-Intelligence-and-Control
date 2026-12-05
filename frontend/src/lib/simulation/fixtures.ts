import type {
  Automation,
  CaptureSession,
  DocumentItem,
  MemoryItem,
  Plugin,
  Project,
  Receipt,
  Settings,
  TranscriptSegment,
} from './types';

/**
 * Fixtures below are synthetic. Conversations, tasks, notes and notifications come from the
 * contract mock data (src/lib/contract) and are not defined here. Everything in this file is
 * simulated: no backend route exists for capture sessions, automation runs, plugins or memory
 * edits in this preview.
 */

export const CAPTURE_LIMIT_SECONDS = 30 * 60;
export const CHUNK_SECONDS = 30;

const sampleRaw: TranscriptSegment[] = [
  { id: 'r1', time: '00:00', text: 'Okay, today we cover breadth first search and why it finds the shortest path in unweighted graphs.', uncertainWords: [], flags: [] },
  { id: 'r2', time: '00:21', text: 'The frontier is a queue, so nodes at the same depth are visited before deeper nodes.', uncertainWords: ['frontier'], flags: [] },
  { id: 'r3', time: '00:21', text: 'The frontier is a queue, so nodes at the same depth are visited before deeper nodes.', uncertainWords: [], flags: ['possible-duplicate'] },
  { id: 'r4', time: '00:48', text: 'Compare that with depth first search, which uses a stack and can go deep before it backtracks.', uncertainWords: ['backtracks'], flags: [] },
  { id: 'r5', time: '01:14', text: '[inaudible] the visited set prevents the same node from entering the queue twice.', uncertainWords: ['inaudible'], flags: ['possible-gap'] },
];

const sampleCleaned: TranscriptSegment[] = [
  { id: 'c1', time: '00:00', text: 'Today we cover breadth-first search and why it finds the shortest path in unweighted graphs.', uncertainWords: [], flags: [] },
  { id: 'c2', time: '00:21', text: 'The frontier is a queue, so nodes at the same depth are visited before deeper nodes.', uncertainWords: [], flags: [] },
  { id: 'c3', time: '00:48', text: 'Depth-first search uses a stack and can go deep before it backtracks.', uncertainWords: [], flags: [] },
  { id: 'c4', time: '01:14', text: 'A visited set prevents the same node from entering the queue twice. [Gap: audio unclear here]', uncertainWords: [], flags: ['possible-gap'] },
];

const sampleNotesMarkdown = `## Breadth-first search

- Explores nodes level by level using a queue.
- Finds the shortest path in unweighted graphs.
- Uses a visited set to avoid re-enqueuing nodes.

## Compared with depth-first search

- Uses a stack (or recursion) and can go deep before backtracking.

## Open questions

- Confirm the gap around the visited-set explanation before approving.
`;

export const initialActiveConversationId = 'conv-atlas';

export const initialMemories: MemoryItem[] = [
  { id: 'mem-1', category: 'preference', text: 'Prefers short answers with a summary first.', source: 'Set in Settings (synthetic)', updated: 'Mon', status: 'saved', enabled: true },
  { id: 'mem-2', category: 'fact', text: 'Studies in 25-minute focus blocks.', source: 'Synthetic learning session 3', updated: 'Last week', status: 'saved', enabled: true },
  { id: 'mem-3', category: 'learning', text: 'Breadth-first search is due for weekly revision.', source: 'Learning schedule', updated: 'Today', status: 'saved', enabled: true },
  { id: 'mem-4', category: 'project', text: 'Atlas stores its local index in SQLite (example).', source: 'Atlas project notes', updated: 'Two days ago', status: 'saved', enabled: false },
  { id: 'mem-5', category: 'preference', text: 'Suggested: prefer the "Algorithms" folder for graph notes.', source: 'Suggested from note organization', updated: 'Today', status: 'suggested', enabled: false },
];

export const initialDocuments: DocumentItem[] = [
  { id: 'd-handout', name: 'Lab handout (synthetic scan).pdf', collection: 'Coursework', pages: 6, ocr: 'complete', extraction: 'Scanned page: OCR (simulated)', index: 'indexed', progress: 100 },
  { id: 'd-brief', name: 'Atlas design brief (synthetic).md', collection: 'Projects', pages: 3, extraction: 'Native text', ocr: 'not-needed', index: 'indexed', progress: 100 },
  { id: 'd-reading', name: 'Reading list (synthetic).docx', collection: 'Coursework', pages: 2, extraction: 'Native text', ocr: 'not-needed', index: 'indexing', progress: 60 },
  { id: 'd-corrupt', name: 'Damaged scan (synthetic).pdf', collection: 'Coursework', pages: 0, extraction: 'OCR failed', ocr: 'failed', index: 'failed', progress: 0 },
];

export const initialProjects: Project[] = [
  {
    id: 'atlas',
    name: 'Atlas',
    status: 'active',
    summary: 'Local search prototype over a synthetic sample repository.',
    goals: [
      { label: 'Local index runs without network access', done: true },
      { label: 'Ranked search over symbols and notes', done: false },
      { label: 'Review screen with file and line references', done: false },
    ],
    indexedFiles: 412,
    indexFreshness: 'stale',
    branch: 'feature/search',
    gitStatus: ['M  src/search/rank.ts', '?? notes/draft.md'],
    commits: [
      { hash: 'a1f3c2', message: 'Add ranked search results' },
      { hash: '9be0d4', message: 'Refactor index loader' },
    ],
    githubStatus: 'not-connected',
  },
  {
    id: 'garden',
    name: 'Garden planner',
    status: 'archived',
    summary: 'Archived example project used to test project isolation.',
    goals: [{ label: 'Seasonal planting calendar', done: true }],
    indexedFiles: 38,
    indexFreshness: 'fresh',
    branch: 'main',
    gitStatus: [],
    commits: [{ hash: '5c02ee', message: 'Initial calendar layout' }],
    githubStatus: 'not-connected',
  },
];

export const initialAutomations: Automation[] = [
  {
    id: 'auto-briefing',
    name: 'Morning briefing',
    trigger: 'Schedule: weekdays at 08:00',
    enabled: true,
    requiresApproval: false,
    steps: ['Read today’s tasks', 'Summarize the top three items', 'Show a briefing notification'],
    upcoming: 'Tomorrow 08:00',
    history: [{ id: 'run-1', at: 'Today 08:00', outcome: 'completed-simulated', detail: 'Simulated briefing shown.' }],
  },
  {
    id: 'auto-cleanup',
    name: 'Delete approved capture audio',
    trigger: 'Condition: session approved and retention is delete-after-transcription',
    enabled: false,
    requiresApproval: true,
    steps: ['List eligible sessions', 'Request approval', 'Delete the audio files'],
    upcoming: 'Not scheduled',
    history: [{ id: 'run-2', at: 'Yesterday 21:40', outcome: 'awaiting-approval', detail: 'Waiting for your approval. Nothing was deleted.' }],
  },
  {
    id: 'auto-index',
    name: 'Refresh project index',
    trigger: 'Schedule: daily at 02:00',
    enabled: true,
    requiresApproval: false,
    steps: ['Scan the approved project folder', 'Update the symbol index'],
    upcoming: 'Tonight 02:00',
    history: [],
  },
];

export const initialPlugins: Plugin[] = [
  {
    id: 'pl-launcher',
    name: 'Application launcher',
    kind: 'native',
    description: 'Opens applications on request. Each launch needs a fresh approval. Simulated here.',
    enabled: false,
    health: 'not-configured',
    capabilities: ['Launch an application after approval'],
    permissions: ['Open applications (per request)'],
    risk: 'high',
    approvalRequired: true,
  },
  {
    id: 'pl-files',
    name: 'Scoped file browser',
    kind: 'native',
    description: 'Lists and searches files inside folders you explicitly authorize. No roots are granted by default.',
    enabled: false,
    health: 'not-configured',
    capabilities: ['List files', 'Search file names'],
    permissions: ['Read authorized folders only'],
    risk: 'medium',
    approvalRequired: false,
  },
  {
    id: 'pl-sysinfo',
    name: 'System information',
    kind: 'native',
    description: 'Shows read-only summaries such as battery and storage. Simulated values only.',
    enabled: true,
    health: 'healthy',
    capabilities: ['Read summary values'],
    permissions: ['Read-only system summary'],
    risk: 'low',
    approvalRequired: false,
  },
  {
    id: 'pl-calc',
    name: 'Calculator',
    kind: 'native',
    description: 'Evaluates arithmetic expressions in a fixed grammar. No shell is used.',
    enabled: true,
    health: 'healthy',
    capabilities: ['Evaluate arithmetic'],
    permissions: ['None'],
    risk: 'low',
    approvalRequired: false,
  },
  {
    id: 'pl-music',
    name: 'Apple Music (simulated)',
    kind: 'native',
    description: 'Playback controls preview. No music library or account is accessed.',
    enabled: false,
    health: 'not-configured',
    capabilities: ['Play', 'Pause', 'Skip'],
    permissions: ['Control playback (per request)'],
    risk: 'medium',
    approvalRequired: true,
  },
  {
    id: 'pl-demo-mcp',
    name: 'Demo MCP server',
    kind: 'mcp',
    description: 'A synthetic MCP server that exposes two read-only example tools.',
    enabled: true,
    health: 'healthy',
    capabilities: ['search_notes (example)', 'list_tasks (example)'],
    permissions: ['Read synthetic data'],
    risk: 'low',
    approvalRequired: false,
  },
  {
    id: 'pl-reminders',
    name: 'Apple Reminders',
    kind: 'future',
    description: 'Future integration. Not connected. Configuration is simulated.',
    enabled: false,
    health: 'unavailable',
    capabilities: ['Create reminders (future)'],
    permissions: ['Future: reminder write access'],
    risk: 'medium',
    approvalRequired: true,
  },
  {
    id: 'pl-calendar',
    name: 'Google Calendar',
    kind: 'future',
    description: 'Future integration. Not connected. Configuration is simulated.',
    enabled: false,
    health: 'unavailable',
    capabilities: ['Read agenda (future)'],
    permissions: ['Future: calendar read access'],
    risk: 'medium',
    approvalRequired: true,
  },
];

export const initialReceipts: Receipt[] = [
  { id: 'rc-1', at: 'Today 08:00', tool: 'System information', outcome: 'simulated-success', detail: 'Returned three synthetic summary values.' },
  { id: 'rc-2', at: 'Yesterday 21:40', tool: 'Delete approved capture audio', outcome: 'rejected', detail: 'Rejected by the user. Nothing was deleted.' },
  { id: 'rc-3', at: 'Yesterday 12:10', tool: 'Scoped file browser', outcome: 'partial-failure', detail: 'Two of three simulated folders were not authorized.' },
];

export const initialCaptureSessions: CaptureSession[] = [
  {
    id: 'capture-graph',
    title: 'Graph search lecture',
    date: 'Yesterday',
    outcome: 'complete',
    elapsedSeconds: 1500,
    capturedSeconds: 1460,
    chunksTotal: 49,
    chunksTranscribed: 49,
    raw: sampleRaw,
    cleaned: sampleCleaned,
    notesMarkdown: sampleNotesMarkdown,
    checkpoints: [
      { time: '00:00', label: 'Session start' },
      { time: '00:21', label: 'Frontier explanation' },
      { time: '01:14', label: 'Visited-set gap flagged' },
    ],
    revisions: [
      { at: 'Yesterday 10:20', summary: 'Generated deterministic notes' },
      { at: 'Yesterday 10:31', summary: 'Edited the BFS heading' },
    ],
    grammarStatus: 'deferred',
    approved: false,
  },
];

export const initialSettings: Settings = {
  theme: 'dark',
  memoryEnabled: true,
  audioRetention: 'delete-after-transcription',
  showDeveloperPanel: false,
  responseDetail: 'quick',
};
