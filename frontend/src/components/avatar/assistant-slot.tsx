'use client';

import { createContext, useContext } from 'react';
import { cn } from '@/lib/cn';

export type SlotAttach = (element: HTMLElement | null) => void;

export const AssistantSlotContext = createContext<SlotAttach | null>(null);

/** Placeholder where the persistent avatar layer is drawn while in workspace mode. */
export function AssistantSlot({ className }: { className?: string }) {
  const attach = useContext(AssistantSlotContext);
  return <div ref={attach ?? undefined} aria-hidden="true" className={cn('size-full', className)} />;
}
