'use client';

import { useState } from 'react';
import { Archive, Star } from 'lucide-react';
import { useSimulation } from '@/lib/simulation/store';
import type { Note } from '@/lib/simulation/types';
import { Button } from '@/components/ui/button';
import { EmptyState, PageHeader, Panel, Pill } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';

const INDEX_TONE: Record<Note['indexStatus'], 'success' | 'accent' | 'warning'> = {
  indexed: 'success',
  indexing: 'accent',
  stale: 'warning',
};

export function KnowledgeView() {
  const { state, dispatch } = useSimulation();
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const matches = state.notes.filter((note) => {
    if (note.archived !== showArchived) return false;
    const haystack = `${note.title} ${note.notebook} ${note.tags.join(' ')} ${note.body}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });
  const selected = state.notes.find((note) => note.id === selectedId) ?? matches[0] ?? null;

  return (
    <div className="flex flex-col">
      <PageHeader title="Knowledge" description="Notes from your captures and writing. Search runs on this device." />
      <div className="grid min-h-0 gap-4 p-6 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <Panel className="flex flex-col gap-3">
          <label htmlFor="note-search" className="sr-only">
            Search notes
          </label>
          <input
            id="note-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search notes"
            className="h-9 rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground"
          />
          <div className="flex gap-2 text-xs">
            <Button size="sm" variant={showArchived ? 'ghost' : 'secondary'} aria-pressed={!showArchived} onClick={() => setShowArchived(false)}>
              Active
            </Button>
            <Button size="sm" variant={showArchived ? 'secondary' : 'ghost'} aria-pressed={showArchived} onClick={() => setShowArchived(true)}>
              Archived
            </Button>
          </div>
          {matches.length === 0 ? (
            <EmptyState title="No notes match" description="Try another search or switch between active and archived." />
          ) : (
            <ul className="flex flex-col gap-1">
              {matches.map((note) => (
                <li key={note.id}>
                  <button
                    type="button"
                    aria-current={selected?.id === note.id ? 'true' : undefined}
                    onClick={() => setSelectedId(note.id)}
                    className={cn(
                      'flex w-full flex-col gap-0.5 rounded-md px-2.5 py-2 text-left',
                      selected?.id === note.id ? 'bg-elevated' : 'hover:bg-elevated',
                    )}
                  >
                    <span className="flex items-center gap-2 text-sm text-foreground">
                      {note.favorite ? <Star size={12} aria-label="Favorite" className="text-accent" /> : null}
                      <span className="truncate">{note.title}</span>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {note.notebook} · {note.folder}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {selected ? <NoteEditor key={selected.id} note={selected} /> : <EmptyState title="Select a note" description="Pick a note to read or edit it." />}
      </div>
    </div>
  );
}

function NoteEditor({ note }: { note: Note }) {
  const { dispatch } = useSimulation();
  const [draft, setDraft] = useState(note.body);
  const dirty = draft !== note.body;

  return (
    <Panel
      title={note.title}
      description={`${note.notebook} · updated ${note.updated}${note.linkedCaptureId ? ' · from a capture' : ''}`}
      actions={
        <>
          <Pill tone={INDEX_TONE[note.indexStatus]}>{note.indexStatus}</Pill>
          <Button size="sm" variant="ghost" aria-pressed={note.favorite} onClick={() => dispatch({ type: 'toggleNoteFavorite', id: note.id })}>
            <Star size={14} aria-hidden="true" />
            {note.favorite ? 'Favorited' : 'Favorite'}
          </Button>
          <Button size="sm" onClick={() => dispatch({ type: 'setNoteArchived', id: note.id, archived: !note.archived })}>
            <Archive size={14} aria-hidden="true" />
            {note.archived ? 'Restore' : 'Archive'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <label htmlFor={`note-body-${note.id}`} className="sr-only">
          Note body
        </label>
        <textarea
          id={`note-body-${note.id}`}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          rows={14}
          className="resize-y rounded-md border border-border bg-background p-3 font-mono text-sm leading-relaxed text-foreground"
        />
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">{note.tags.map((tag) => `#${tag}`).join(' ')}</p>
          <Button size="sm" variant="primary" disabled={!dirty} onClick={() => dispatch({ type: 'updateNoteBody', id: note.id, body: draft })}>
            Save note
          </Button>
        </div>
      </div>
    </Panel>
  );
}

export function LearningView() {
  const { state } = useSimulation();
  const learningMemories = state.memories.filter((m) => m.category === 'learning');
  const learningNotes = state.notes.filter((n) => n.tags.includes('learning') && !n.archived);

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Learning"
        description="Study material gathered from your notes. Progress is not measured in this preview, and no quiz is generated."
      />
      <div className="grid gap-4 p-6 md:grid-cols-2">
        <Panel title="Study notes">
          {learningNotes.length === 0 ? (
            <EmptyState title="No study notes" description="Notes tagged learning appear here." />
          ) : (
            <ul className="flex flex-col gap-2 text-sm">
              {learningNotes.map((note) => (
                <li key={note.id} className="text-foreground">
                  {note.title}
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Learned facts in memory">
          {learningMemories.length === 0 ? (
            <EmptyState title="Nothing saved" description="Learning memories you accept appear here." />
          ) : (
            <ul className="flex flex-col gap-2 text-sm">
              {learningMemories.map((memory) => (
                <li key={memory.id} className="text-foreground">
                  {memory.text}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
