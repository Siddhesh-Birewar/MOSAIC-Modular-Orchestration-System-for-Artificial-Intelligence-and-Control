'use client';

import type { ReactNode } from 'react';
import { getHomeSummary } from '@/lib/simulation/home-summary';
import { useSimulation } from '@/lib/simulation/store';
import { Button } from '@/components/ui/button';
import { Pill } from '@/components/ui/primitives';

export function ContextPanel() {
  const { state, dispatch } = useSimulation();
  const { dueToday, approvals, recentConversations, learningMemories } = getHomeSummary(state);

  return (
    <aside
      aria-label="Today and approvals"
      className="glass flex w-full shrink-0 flex-col gap-7 overflow-y-auto rounded-3xl p-6 lg:w-[35%] lg:max-w-md"
    >
      <ContextSection title="Today" description="Open tasks due today or overdue">
        {dueToday.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing due today.</p>
        ) : (
          <ul className="divide-y divide-border">
            {dueToday.map((task) => (
              <li key={task.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="truncate text-foreground">{task.title}</span>
                <Pill tone={task.dueGroup === 'overdue' ? 'danger' : 'neutral'}>{task.due}</Pill>
              </li>
            ))}
          </ul>
        )}
      </ContextSection>

      <ContextSection title="Waiting for you" description="Nothing runs until you approve it">
        {approvals.length === 0 ? (
          <p className="text-sm text-muted-foreground">No approvals are waiting.</p>
        ) : (
          <ul className="divide-y divide-border">
            {approvals.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="truncate text-foreground">{item.label}</span>
                <Button size="sm" onClick={() => dispatch({ type: 'navigate', view: item.view })}>
                  Review
                </Button>
              </li>
            ))}
          </ul>
        )}
      </ContextSection>

      <ContextSection title="Continue learning">
        {learningMemories.length === 0 ? (
          <p className="text-sm text-muted-foreground">No learning items yet.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {learningMemories.map((memory) => (
              <li key={memory.id}>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'navigate', view: 'learning' })}
                  className="w-full rounded-lg px-2 py-1.5 text-left text-sm text-foreground transition-colors hover:bg-foreground/5"
                >
                  {memory.text}
                </button>
              </li>
            ))}
          </ul>
        )}
      </ContextSection>

      <ContextSection title="Recent conversations">
        {recentConversations.length === 0 ? (
          <p className="text-sm text-muted-foreground">No conversations yet.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {recentConversations.map((conversation) => (
              <li key={conversation.id}>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'selectConversation', id: conversation.id })}
                  className="w-full truncate rounded-lg px-2 py-1.5 text-left text-sm text-foreground transition-colors hover:bg-foreground/5"
                >
                  {conversation.title}
                </button>
              </li>
            ))}
          </ul>
        )}
      </ContextSection>
    </aside>
  );
}

function ContextSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <header>
        <h2 className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">{title}</h2>
        {description ? <p className="mt-1 text-xs text-muted-foreground">{description}</p> : null}
      </header>
      {children}
    </section>
  );
}
