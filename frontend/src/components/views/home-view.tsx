'use client';

import { Mic, MessageSquare } from 'lucide-react';
import { VOICE_STATE_LABELS } from '@/lib/assistant/voice-state';
import { createId, useSimulation } from '@/lib/simulation/store';
import { AssistantSlot } from '@/components/avatar/assistant-slot';
import { Button } from '@/components/ui/button';
import { EmptyState, PageHeader, Panel, Pill } from '@/components/ui/primitives';

export function HomeView() {
  const { state, dispatch } = useSimulation();
  const openTasks = state.tasks.filter((t) => t.status === 'open' && (t.dueGroup === 'today' || t.dueGroup === 'overdue'));
  const proposals = state.tasks.filter((t) => t.status === 'proposed');
  const pendingRuns = state.automations.flatMap((a) =>
    a.history.filter((r) => r.outcome === 'awaiting-approval').map((r) => ({ run: r, automation: a })),
  );
  const pendingCaptures = state.captureSessions.filter((s) => !s.approved);
  const recentConversations = state.conversations.filter((c) => !c.archived).slice(0, 4);

  return (
    <div className="flex flex-col">
      <PageHeader title="Home" description="Your assistant, today’s tasks and anything waiting for your approval." />

      <div className="grid gap-4 p-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Panel className="flex flex-col gap-4 p-0">
          <div className="h-80 overflow-hidden rounded-t-lg">
            <AssistantSlot className="h-full" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-4">
            <p className="text-sm text-foreground" aria-live="polite">
              {VOICE_STATE_LABELS[state.voiceState]}
            </p>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => dispatch({ type: 'navigate', view: 'capture' })}>
                <Mic size={14} aria-hidden="true" />
                Capture
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  dispatch({ type: 'createConversation', id: createId('conv') });
                }}
              >
                <MessageSquare size={14} aria-hidden="true" />
                New chat
              </Button>
            </div>
          </div>
        </Panel>

        <div className="flex flex-col gap-4">
          <Panel title="Due today" description="Open tasks due today or overdue">
            {openTasks.length === 0 ? (
              <EmptyState title="Nothing due" description="Tasks due today or overdue appear here." />
            ) : (
              <ul className="flex flex-col gap-2">
                {openTasks.map((task) => (
                  <li key={task.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="truncate text-foreground">{task.title}</span>
                    <Pill tone={task.dueGroup === 'overdue' ? 'danger' : 'neutral'}>{task.due}</Pill>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Waiting for you" description="Nothing runs until you approve it">
            <ul className="flex flex-col gap-2 text-sm">
              {proposals.map((task) => (
                <li key={task.id} className="flex items-center justify-between gap-3">
                  <span className="truncate text-foreground">Proposed task: {task.title}</span>
                  <Button size="sm" onClick={() => dispatch({ type: 'navigate', view: 'tasks' })}>
                    Review
                  </Button>
                </li>
              ))}
              {pendingRuns.map(({ run, automation }) => (
                <li key={run.id} className="flex items-center justify-between gap-3">
                  <span className="truncate text-foreground">Automation approval: {automation.name}</span>
                  <Button size="sm" onClick={() => dispatch({ type: 'navigate', view: 'automations' })}>
                    Review
                  </Button>
                </li>
              ))}
              {pendingCaptures.map((session) => (
                <li key={session.id} className="flex items-center justify-between gap-3">
                  <span className="truncate text-foreground">Capture to approve: {session.title}</span>
                  <Button size="sm" onClick={() => dispatch({ type: 'navigate', view: 'capture' })}>
                    Review
                  </Button>
                </li>
              ))}
              {proposals.length + pendingRuns.length + pendingCaptures.length === 0 ? (
                <li className="text-sm text-muted-foreground">No approvals are waiting.</li>
              ) : null}
            </ul>
          </Panel>

          <Panel title="Recent conversations">
            <ul className="flex flex-col gap-1">
              {recentConversations.map((conversation) => (
                <li key={conversation.id}>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'selectConversation', id: conversation.id })}
                    className="w-full truncate rounded-md px-2 py-1.5 text-left text-sm text-foreground hover:bg-elevated"
                  >
                    {conversation.title}
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
