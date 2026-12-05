'use client';

import { useState, type FormEvent } from 'react';
import { Check, Trash2, X } from 'lucide-react';
import { createId, useSimulation } from '@/lib/simulation/store';
import type { MemoryItem, Task } from '@/lib/simulation/types';
import { Button } from '@/components/ui/button';
import { EmptyState, PageHeader, Panel, Pill, PreviewNotice } from '@/components/ui/primitives';

const DUE_GROUP_LABELS: Record<Task['dueGroup'], string> = {
  overdue: 'Overdue',
  today: 'Today',
  upcoming: 'Upcoming',
  none: 'No date',
};

const CATEGORY_LABELS: Record<MemoryItem['category'], string> = {
  preference: 'Preference',
  fact: 'Fact',
  learning: 'Learning',
  project: 'Project',
};

export function MemoryView() {
  const { state, dispatch } = useSimulation();
  const [filter, setFilter] = useState<MemoryItem['category'] | 'all'>('all');
  const suggested = state.memories.filter((m) => m.status === 'suggested');
  const saved = state.memories.filter((m) => m.status === 'saved' && (filter === 'all' || m.category === filter));

  return (
    <div className="flex flex-col">
      <PageHeader title="Memory" description="Things MOSAIC may use in replies. You control every item." />
      <div className="flex flex-col gap-4 p-6">
        <Panel title="Memory use" actions={
          <Button size="sm" aria-pressed={state.settings.memoryEnabled} onClick={() => dispatch({ type: 'updateSettings', patch: { memoryEnabled: !state.settings.memoryEnabled } })}>
            {state.settings.memoryEnabled ? 'Memory on' : 'Memory off'}
          </Button>
        }>
          <p className="text-sm text-muted-foreground">
            {state.settings.memoryEnabled
              ? 'Enabled items can be used in replies. Suggested items are never used until you accept them.'
              : 'Memory is off. No saved item is used in replies.'}
          </p>
        </Panel>

        {suggested.length > 0 ? (
          <Panel title="Suggested for review" description="Accept to save, or dismiss">
            <ul className="flex flex-col gap-2">
              {suggested.map((memory) => (
                <li key={memory.id} className="flex flex-wrap items-center justify-between gap-3 text-sm">
                  <span className="text-foreground">{memory.text}</span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="primary" onClick={() => dispatch({ type: 'acceptMemory', id: memory.id })}>
                      <Check size={14} aria-hidden="true" />
                      Accept
                    </Button>
                    <Button size="sm" onClick={() => dispatch({ type: 'dismissMemory', id: memory.id })}>
                      <X size={14} aria-hidden="true" />
                      Dismiss
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        ) : null}

        <Panel title="Saved" actions={
          <div className="flex gap-1">
            {(['all', 'preference', 'fact', 'learning', 'project'] as const).map((category) => (
              <Button key={category} size="sm" variant={filter === category ? 'secondary' : 'ghost'} aria-pressed={filter === category} onClick={() => setFilter(category)}>
                {category === 'all' ? 'All' : CATEGORY_LABELS[category]}
              </Button>
            ))}
          </div>
        }>
          {saved.length === 0 ? (
            <EmptyState title="Nothing saved here" description="Accepted memories in this category appear here." />
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {saved.map((memory) => (
                <MemoryRow key={memory.id} memory={memory} />
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

function MemoryRow({ memory }: { memory: MemoryItem }) {
  const { dispatch } = useSimulation();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(memory.text);

  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Pill>{CATEGORY_LABELS[memory.category]}</Pill>
        <span>{memory.source}</span>
        <span>· {memory.updated}</span>
      </div>
      {editing ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            dispatch({ type: 'editMemory', id: memory.id, text });
            setEditing(false);
          }}
        >
          <label htmlFor={`memory-${memory.id}`} className="sr-only">
            Memory text
          </label>
          <textarea
            id={`memory-${memory.id}`}
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={2}
            className="rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
          />
          <div className="flex gap-2">
            <Button size="sm" type="submit" variant="primary" disabled={!text.trim()}>
              Save
            </Button>
            <Button size="sm" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <p className="text-sm text-foreground">{memory.text}</p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" aria-pressed={memory.enabled} onClick={() => dispatch({ type: 'toggleMemory', id: memory.id })}>
          {memory.enabled ? 'Enabled' : 'Disabled'}
        </Button>
        {editing ? null : (
          <Button size="sm" onClick={() => { setText(memory.text); setEditing(true); }}>
            Edit
          </Button>
        )}
        <Button size="sm" variant="danger" onClick={() => dispatch({ type: 'deleteMemory', id: memory.id })}>
          <Trash2 size={14} aria-hidden="true" />
          Delete
        </Button>
      </div>
    </li>
  );
}

export function TasksView() {
  const { state, dispatch } = useSimulation();
  const [title, setTitle] = useState('');
  const proposals = state.tasks.filter((t) => t.status === 'proposed');
  const open = state.tasks.filter((t) => t.status === 'open' || t.status === 'done');

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    dispatch({
      type: 'addTask',
      task: {
        id: createId('task'),
        title: trimmed,
        kind: 'task',
        priority: 'medium',
        due: 'No date',
        dueGroup: 'none',
        status: 'open',
        project: null,
        tags: [],
        recurrence: 'none',
        source: 'Manual entry',
      },
    });
    setTitle('');
  }

  return (
    <div className="flex flex-col">
      <PageHeader title="Tasks" description="Tasks and reminders. The assistant proposes; you approve." />
      <div className="grid gap-4 p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <Panel title="Proposed by MOSAIC" description="Nothing is saved until you approve">
            {proposals.length === 0 ? (
              <EmptyState title="No proposals" description="Suggested tasks appear here for approval." />
            ) : (
              <ul className="flex flex-col gap-2">
                {proposals.map((task) => (
                  <li key={task.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="text-foreground">{task.title}</span>
                    <div className="flex gap-2">
                      <Button size="sm" variant="primary" onClick={() => dispatch({ type: 'approveProposal', id: task.id })}>
                        Approve
                      </Button>
                      <Button size="sm" onClick={() => dispatch({ type: 'dismissProposal', id: task.id })}>
                        Dismiss
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Add a task">
            <form onSubmit={handleAdd} className="flex gap-2">
              <label htmlFor="new-task" className="sr-only">
                New task
              </label>
              <input
                id="new-task"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Task title"
                className="h-9 flex-1 rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground"
              />
              <Button type="submit" variant="primary" size="md" disabled={!title.trim()}>
                Add
              </Button>
            </form>
          </Panel>
        </div>

        <Panel title="Your tasks">
          <div className="flex flex-col gap-4">
            {(['overdue', 'today', 'upcoming', 'none'] as const).map((group) => {
              const items = open.filter((t) => t.dueGroup === group);
              if (items.length === 0) return null;
              return (
                <div key={group} className="flex flex-col gap-2">
                  <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{DUE_GROUP_LABELS[group]}</h3>
                  <ul className="flex flex-col gap-1.5">
                    {items.map((task) => (
                      <li key={task.id} className="flex items-center justify-between gap-3 text-sm">
                        <label className="flex min-w-0 items-center gap-2">
                          <input
                            type="checkbox"
                            checked={task.status === 'done'}
                            onChange={() => dispatch({ type: 'toggleTaskDone', id: task.id })}
                            className="size-4 accent-accent"
                          />
                          <span className={task.status === 'done' ? 'truncate text-muted-foreground line-through' : 'truncate text-foreground'}>
                            {task.title}
                          </span>
                        </label>
                        <Pill tone={task.priority === 'high' ? 'danger' : 'neutral'}>{task.due}</Pill>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>
    </div>
  );
}

export function CalendarView() {
  const { state } = useSimulation();
  const scheduled = state.tasks.filter((t) => t.status === 'open' && t.dueGroup !== 'none');

  return (
    <div className="flex flex-col">
      <PageHeader title="Calendar" description="A read-only agenda built from your tasks." />
      <div className="flex flex-col gap-4 p-6">
        <PreviewNotice>No calendar account is connected. Only local tasks with due dates appear here.</PreviewNotice>
        <Panel title="Agenda">
          {scheduled.length === 0 ? (
            <EmptyState title="Nothing scheduled" description="Tasks with due dates appear here." />
          ) : (
            <ol className="flex flex-col divide-y divide-border">
              {scheduled.map((task) => (
                <li key={task.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="text-foreground">{task.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {task.due} · {DUE_GROUP_LABELS[task.dueGroup]}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>
    </div>
  );
}
