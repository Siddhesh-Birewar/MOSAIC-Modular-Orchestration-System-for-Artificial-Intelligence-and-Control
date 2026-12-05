/**
 * What each frontend feature can do today.
 * - backend: implemented in the backend contract and reachable through a documented route or interface.
 * - simulated: the preview shows it with mock data; no backend route or device path is wired.
 * - future: not implemented. Do not present it as working.
 */

export type FeatureStatus = 'backend' | 'simulated' | 'future';

export interface FeatureCapability {
  status: FeatureStatus;
  note: string;
}

export const capabilities = {
  chatStreaming: {
    status: 'backend',
    note: 'POST /chat/stream over authenticated SSE. No replay or auto-reconnect.',
  },
  conversations: {
    status: 'backend',
    note: 'Create, list, read, reset and patch. Reset keeps the conversation ID.',
  },
  toolApprovals: {
    status: 'backend',
    note: 'Tool calls need a fresh approval decision. Approvals are not replayed.',
  },
  notes: {
    status: 'backend',
    note: 'Library notes with revisions, keyword search and Markdown export.',
  },
  semanticSearch: {
    status: 'backend',
    note: 'Semantic and hybrid results are chunks, not whole notes.',
  },
  tasks: {
    status: 'backend',
    note: 'Full-replacement updates with revision checks. AI tasks stay proposals until approved.',
  },
  reminders: {
    status: 'backend',
    note: 'Reminders need explicit approval. Records a local notification, not an OS alert.',
  },
  notifications: {
    status: 'backend',
    note: 'Local inbox records. No stream and no native banner.',
  },
  resources: {
    status: 'backend',
    note: 'Read-only status. No controls to change budgets or unload models.',
  },
  knowledgeDocuments: {
    status: 'backend',
    note: 'Octet-stream upload with a 10 MB limit. Existing path ingestion stays permission-checked.',
  },
  voiceTranscription: {
    status: 'backend',
    note: 'WAV, mono 16 kHz PCM16, up to 30 seconds per request.',
  },
  voiceSynthesis: {
    status: 'backend',
    note: 'Returns complete WAV audio, not a stream. Limited to 1,000 characters.',
  },
  captureSession: {
    status: 'simulated',
    note: 'Capture is a local CLI controller with no HTTP routes. The preview only simulates its states.',
  },
  captureFormatting: {
    status: 'backend',
    note: 'Returns a review-required proposal. Does not save notes or create tasks.',
  },
  microphoneAndPlayback: {
    status: 'simulated',
    note: 'No device access in the preview. Playback timing is unverified.',
  },
  automationRuns: {
    status: 'backend',
    note: 'Run and approval status is shown as recorded. Nothing runs from the preview.',
  },
  memory: {
    status: 'simulated',
    note: 'Memory items are mock data in the preview.',
  },
  plugins: {
    status: 'simulated',
    note: 'Plugin state is mock data. Launches and playback need fresh approval in the backend.',
  },
  hostedBackendConnection: {
    status: 'future',
    note: 'The hosted v0 preview cannot reach the loopback backend. Needs a reviewed desktop bridge.',
  },
  nativeReminders: {
    status: 'future',
    note: 'No OS reminder bridge exists. Reminders are local records only.',
  },
  nativeNotifications: {
    status: 'future',
    note: 'No native notification or wake-from-sleep path exists.',
  },
  cloudAi: {
    status: 'future',
    note: 'Out of scope. Inference stays local.',
  },
} as const satisfies Record<string, FeatureCapability>;

export type FeatureKey = keyof typeof capabilities;

export function isAvailableWithoutSimulation(key: FeatureKey): boolean {
  return capabilities[key].status === 'backend';
}
