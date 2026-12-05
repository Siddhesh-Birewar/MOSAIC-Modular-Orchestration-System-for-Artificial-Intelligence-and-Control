import type {
  Automation,
  CaptureSession,
  Conversation,
  DocumentItem,
  MemoryItem,
  MosaicState,
  Note,
  Plugin,
  Project,
  Receipt,
  Settings,
  Task,
  TranscriptSegment,
} from './types';

/** All fixtures below are synthetic examples. None are read from the user's machine or accounts. */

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

export const initialConversations: Conversation[] = [
  {
    id: 'conv-atlas',
    title: 'Plan the Atlas prototype',
    group: 'Today',
    projectId: 'atlas',
    pinned: true,
    archived: false,
    messages: [
      { id: 'm-a1', role: 'user', content: 'Help me outline the Atlas prototype milestones.', status: 'complete', citations: [] },
      {
        id: 'm-a2',
        role: 'assistant',
        content:
          'Here is a three-part outline:\n\n1. **Local index** for the synthetic sample repository.\n2. **Ranked search** over code symbols and notes.\n3. **Review screen** that shows file and line references.\n\nI would start with the index, because the other two depend on it.',
        status: 'complete',
        citations: [],
      },
    ],
  },
  {
    id: 'conv-lecture',
    title: 'Summarize the graph search lecture',
    group: 'Yesterday',
    projectId: null,
    pinned: false,
    archived: false,
    messages: [
      { id: 'm-l1', role: 'user', content: 'Summarize the graph search notes from my last capture.', status: 'complete', citations: [] },
      {
        id: 'm-l2',
        role: 'assistant',
        content:
          'Breadth-first search explores level by level with a queue and finds shortest paths in unweighted graphs. Depth-first search uses a stack instead.',
        status: 'complete',
        citations: [
          {
            id: 'cit-1',
            documentId: 'd-handout',
            title: 'Lab handout (synthetic)',
            page: 2,
            excerpt: 'Breadth-first search visits nodes in order of their distance from the start.',
          },
        ],
      },
    ],
  },
  {
    id: 'conv-reply',
    title: 'Draft a reply about the demo schedule',
    group: 'Earlier',
    projectId: null,
    pinned: false,
    archived: false,
    messages: [],
  },
  {
    id: 'conv-brainstorm',
    title: 'Old brainstorm (archived)',
    group: 'Earlier',
    projectId: null,
    pinned: false,
    archived: true,
    messages: [],
  },
];

export const initialTasks: Task[] = [
  { id: 't-1', title: 'Review Atlas milestone 2', kind: 'task', priority: 'high', due: 'Today 17:00', dueGroup: 'today', status: 'open', project: 'atlas', tags: ['atlas'], recurrence: 'None', source: 'Manual' },
  { id: 't-2', title: 'Submit lab report draft', kind: 'task', priority: 'medium', due: 'Yesterday', dueGroup: 'overdue', status: 'open', project: null, tags: ['coursework'], recurrence: 'None', source: 'Manual' },
  { id: 't-3', title: 'Book a study room', kind: 'task', priority: 'low', due: 'Thu 10:00', dueGroup: 'upcoming', status: 'open', project: null, tags: [], recurrence: 'Weekly', source: 'Manual' },
  { id: 't-4', title: 'Revise the BFS section of the graph chapter', kind: 'task', priority: 'medium', due: 'Proposed: Fri', dueGroup: 'upcoming', status: 'proposed', project: null, tags: ['learning'], recurrence: 'None', source: 'Proposed from capture: graph search lecture' },
  { id: 't-5', title: 'Reminder: review lab handout before class', kind: 'reminder', priority: 'low', due: 'Proposed: Wed 19:00', dueGroup: 'upcoming', status: 'proposed', project: null, tags: [], recurrence: 'None', source: 'Proposed from capture: graph search lecture' },
  { id: 't-6', title: 'Set up the weekly review', kind: 'task', priority: 'low', due: 'Done', dueGroup: 'none', status: 'done', project: null, tags: ['personal'], recurrence: 'None', source: 'Manual' },
];

export const initialMemories: MemoryItem[] = [
  { id: 'mem-1', category: 'preference', text: 'Prefers short answers with a summary first.', source: 'Set in Settings (synthetic)', updated: 'Mon', status: 'saved', enabled: true },
  { id: 'mem-2', category: 'fact', text: 'Studies in 25-minute focus blocks.', source: 'Synthetic learning session 3', updated: 'Last week', status: 'saved', enabled: true },
  { id: 'mem-3', category: 'learning', text: 'Breadth-first search is due for weekly revision.', source: 'Learning schedule', updated: 'Today', status: 'saved', enabled: true },
  { id: 'mem-4', category: 'project', text: 'Atlas stores its local index in SQLite (example).', source: 'Atlas project notes', updated: 'Two days ago', status: 'saved', enabled: false },
  { id: 'mem-5', category: 'preference', text: 'Suggested: prefer the "Algorithms" folder for graph notes.', source: 'Suggested from note organization', updated: 'Today', status: 'suggested', enabled: false },
];

export const initialNotes: Note[] = [
  {
    id: 'note-graph',
    title: 'Graph search lecture notes',
    notebook: 'Learning',
    folder: 'Algorithms',
    tags: ['graphs', 'bfs'],
    favorite: true,
    archived: false,
    body: '# Graph search lecture notes\n\nBreadth-first search explores level by level. See [[Breadth-first search]].\n\nCompare with [[Depth-first search]] for path-finding trade-offs.',
    updated: 'Yesterday',
    linkedCaptureId: 'capture-graph',
    indexStatus: 'indexed',
  },
  {
    id: 'note-bfs',
    title: 'Breadth-first search',
    notebook: 'Learning',
    folder: 'Algorithms',
    tags: ['bfs'],
    favorite: false,
    archived: false,
    body: '# Breadth-first search\n\nUses a queue and a visited set.\n\nRelated: [[Graph search lecture notes]]',
    updated: 'Yesterday',
    linkedCaptureId: null,
    indexStatus: 'indexed',
  },
  {
    id: 'note-arch',
    title: 'Atlas architecture decisions',
    notebook: 'Projects',
    folder: 'Atlas',
    tags: ['architecture'],
    favorite: false,
    archived: false,
    body: '# Atlas architecture decisions\n\n- Local-first index.\n- Ranked search over symbols and notes.\n\nSee the milestone list in [[Atlas milestones]].',
    updated: 'Two days ago',
    linkedCaptureId: null,
    indexStatus: 'stale',
  },
  {
    id: 'note-review',
    title: 'Weekly review template',
    notebook: 'Personal',
    folder: 'Routines',
    tags: ['template'],
    favorite: false,
    archived: true,
    body: '# Weekly review\n\n- Wins\n- Open loops\n- Next week',
    updated: 'Last month',
    linkedCaptureId: null,
    indexStatus: 'indexed',
  },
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

export const initialNotifications: MosaicState['notifications'] = [
  { id: 'n-1', title: 'Briefing ready', detail: 'Simulated morning briefing is available.', tone: 'info', read: false, time: 'Today 08:00' },
  { id: 'n-2', title: 'Two proposals need review', detail: 'One task and one reminder were proposed from your last capture.', tone: 'warning', read: false, time: 'Yesterday 10:40' },
  { id: 'n-3', title: 'Grammar pass deferred', detail: 'Deterministic notes are available. The grammar pass waits for resources.', tone: 'info', read: true, time: 'Yesterday 10:31' },
];

export const initialActiveConversationId = 'conv-atlas';
