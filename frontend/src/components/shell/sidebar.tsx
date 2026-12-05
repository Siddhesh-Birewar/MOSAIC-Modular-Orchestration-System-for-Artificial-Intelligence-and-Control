'use client';

import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { VOICE_STATE_LABELS } from '@/lib/assistant/voice-state';
import { NAV_GROUPS } from '@/lib/nav';
import { useSimulation } from '@/lib/simulation/store';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

const BRAND_TILES = ['bg-accent', 'bg-accent-highlight', 'bg-accent/50', 'bg-accent-vivid'] as const;

export function Sidebar() {
  const { state, dispatch } = useSimulation();
  const collapsed = state.sidebarCollapsed;

  return (
    <aside
      aria-label="Sidebar"
      className={cn(
        'glass-strong m-3 mr-0 flex h-[calc(100dvh-1.5rem)] shrink-0 flex-col rounded-3xl transition-[width] duration-300 ease-out',
        collapsed ? 'w-16' : 'w-60',
      )}
    >
      <div className={cn('flex items-center gap-2 px-3 pt-4 pb-3', collapsed ? 'justify-center' : 'justify-between')}>
        {collapsed ? null : (
          <div className="flex min-w-0 items-center gap-2.5 px-1">
            <span aria-hidden="true" className="grid size-7 shrink-0 grid-cols-2 gap-[3px] rounded-lg bg-elevated p-[5px] ring-1 ring-accent/30">
              {BRAND_TILES.map((tone) => (
                <span key={tone} className={cn('rounded-[3px]', tone)} />
              ))}
            </span>
            <span className="truncate text-sm font-semibold tracking-[0.22em] text-foreground">MOSAIC</span>
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          onClick={() => dispatch({ type: 'toggleSidebar' })}
        >
          {collapsed ? <PanelLeftOpen size={16} aria-hidden="true" /> : <PanelLeftClose size={16} aria-hidden="true" />}
        </Button>
      </div>

      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-2 pb-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="mb-4">
            {collapsed ? null : (
              <p className="px-2.5 pb-1.5 text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                {group.label}
              </p>
            )}
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = state.view === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      title={collapsed ? item.label : undefined}
                      aria-label={collapsed ? item.label : undefined}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => dispatch({ type: 'navigate', view: item.id })}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-sm transition-colors duration-200',
                        active
                          ? 'bg-accent/15 text-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]'
                          : 'text-muted-foreground hover:bg-foreground/5 hover:text-foreground',
                        collapsed && 'justify-center',
                      )}
                    >
                      <Icon size={16} aria-hidden="true" className={cn('shrink-0', active && 'text-accent-highlight')} />
                      {collapsed ? null : <span className="truncate">{item.label}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className={cn('flex items-center gap-2.5 border-t border-border px-4 py-3 text-xs text-muted-foreground', collapsed && 'justify-center px-2')}>
        <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-accent" />
        {collapsed ? <span className="sr-only">{VOICE_STATE_LABELS[state.voiceState]}</span> : <span className="truncate">{VOICE_STATE_LABELS[state.voiceState]}</span>}
      </div>
    </aside>
  );
}
