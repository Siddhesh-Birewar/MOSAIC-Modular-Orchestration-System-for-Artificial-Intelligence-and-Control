import type { MosaicState } from './types';

export interface ApprovalItem {
  id: string;
  label: string;
  view: 'tasks' | 'automations' | 'capture';
}

/** Derives the home workspace's agenda, approvals and context from the simulated state. */
export function getHomeSummary(state: MosaicState) {
  const dueToday = state.tasks.filter(
    (task) => task.status === 'open' && (task.dueGroup === 'today' || task.dueGroup === 'overdue'),
  );

  const approvals: ApprovalItem[] = [
    ...state.tasks
      .filter((task) => task.status === 'proposed')
      .map((task) => ({ id: `task-${task.id}`, label: `Proposed task: ${task.title}`, view: 'tasks' as const })),
    ...state.automations.flatMap((automation) =>
      automation.history
        .filter((run) => run.outcome === 'awaiting-approval')
        .map((run) => ({ id: `run-${run.id}`, label: `Automation approval: ${automation.name}`, view: 'automations' as const })),
    ),
    ...state.captureSessions
      .filter((session) => !session.approved)
      .map((session) => ({ id: `capture-${session.id}`, label: `Capture to approve: ${session.title}`, view: 'capture' as const })),
  ];

  const recentConversations = state.conversations.filter((conversation) => !conversation.archived).slice(0, 4);
  const learningMemories = state.memories.filter((memory) => memory.category === 'learning').slice(0, 3);

  return { dueToday, approvals, recentConversations, learningMemories };
}
