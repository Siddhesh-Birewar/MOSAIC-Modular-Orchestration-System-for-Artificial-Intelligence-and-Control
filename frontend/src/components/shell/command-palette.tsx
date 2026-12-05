'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import { ALL_NAV_ITEMS } from '@/lib/nav';
import { useSimulation } from '@/lib/simulation/store';
import type { PresentationMode } from '@/lib/simulation/types';
import { cn } from '@/lib/cn';

interface Command {
  id: string;
  label: string;
  run: () => void;
}

export function CommandPalette() {
  const { dispatch } = useSimulation();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const titleId = useId();

  const commands = useMemo<Command[]>(() => {
    const close = () => dispatch({ type: 'setCommandPalette', open: false });
    const setPresentation = (mode: PresentationMode) => () => {
      dispatch({ type: 'setPresentation', mode });
      close();
    };
    const navigationCommands = ALL_NAV_ITEMS.map((item) => ({
      id: `nav-${item.id}`,
      label: `Go to ${item.label}`,
      run: () => dispatch({ type: 'navigate', view: item.id }),
    }));
    return [
      ...navigationCommands,
      { id: 'new-conversation', label: 'New conversation', run: () => dispatch({ type: 'createConversation', id: `conv-${Date.now().toString(36)}` }) },
      { id: 'start-immersive', label: 'Open immersive avatar', run: setPresentation('immersive') },
      { id: 'minimize-orb', label: 'Minimize avatar to orb', run: setPresentation('orb') },
      { id: 'toggle-focus', label: 'Toggle focus mode', run: () => { dispatch({ type: 'toggleFocusMode' }); close(); } },
    ];
  }, [dispatch]);

  const results = useMemo(
    () => commands.filter((command) => command.label.toLowerCase().includes(query.trim().toLowerCase())),
    [commands, query],
  );

  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dispatch({ type: 'setCommandPalette', open: false });
    };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, [dispatch]);

  function runCommand(command: Command | undefined) {
    if (!command) return;
    command.run();
    if (command.id.startsWith('nav-')) dispatch({ type: 'setCommandPalette', open: false });
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, Math.max(results.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter' && !event.nativeEvent.isComposing && event.keyCode !== 229) {
      event.preventDefault();
      runCommand(results[activeIndex]);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-background/70 px-4 pt-[15vh] backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="w-full max-w-lg rounded-xl border border-border bg-surface shadow-2xl">
        <h2 id={titleId} className="sr-only">
          Search and commands
        </h2>
        <input
          autoFocus
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls="command-results"
          aria-activedescendant={results[activeIndex] ? `command-${results[activeIndex].id}` : undefined}
          aria-label="Search pages and commands"
          placeholder="Type a page or command"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
          className="w-full rounded-t-xl border-b border-border bg-transparent px-4 py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
        <ul id="command-results" role="listbox" aria-label="Results" className="max-h-80 overflow-y-auto p-2">
          {results.length === 0 ? (
            <li className="px-3 py-6 text-center text-xs text-muted-foreground">No matching pages or commands.</li>
          ) : (
            results.map((command, index) => (
              <li
                key={command.id}
                id={`command-${command.id}`}
                role="option"
                aria-selected={index === activeIndex}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => runCommand(command)}
                className={cn(
                  'cursor-pointer rounded-md px-3 py-2 text-sm text-foreground',
                  index === activeIndex && 'bg-elevated',
                )}
              >
                {command.label}
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
