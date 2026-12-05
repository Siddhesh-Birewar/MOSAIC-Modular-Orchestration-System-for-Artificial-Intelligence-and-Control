'use client';

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Maximize2 } from 'lucide-react';
import { VOICE_STATE_LABELS, VOICE_STATE_TO_ORB_MODE } from '@/lib/assistant/voice-state';
import { createOrbEngine, type OrbEngine, type OrbEngineStats } from '@/lib/orb/orb-engine';
import type { PresentationMode, VoiceState } from '@/lib/simulation/types';
import type { Rect } from '@/hooks/use-element-rect';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

export const COMPACT_SIZE = { width: 232, height: 252 } as const;
const DRAG_START_PX = 6;

/**
 * Pitch-black stage with a soft pink shadow cast from the face core. It lives on the canvas
 * element rather than in the render loop because the engine clears to transparent, which
 * keeps the compact orb floating over the app.
 */
const WORKSPACE_CANVAS_BACKGROUND =
  'radial-gradient(ellipse 34% 40% at 50% 42%, rgba(255, 209, 227, 0.22), rgba(255, 209, 227, 0.07) 50%, #000 80%), #000';

function canvasStyle(presentation: PresentationMode): CSSProperties | undefined {
  if (presentation === 'orb') return undefined;
  return { background: WORKSPACE_CANVAS_BACKGROUND };
}

interface OrbLayerProps {
  presentation: PresentationMode;
  voiceState: VoiceState;
  simulatedLevel: number;
  slotRect: Rect | null;
  compactPosition: { x: number; y: number } | null;
  onCompactPositionChange: (position: { x: number; y: number } | null) => void;
  onExpand: () => void;
  statsEnabled: boolean;
  onStats: (stats: OrbEngineStats) => void;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  originLeft: number;
  originTop: number;
  moved: boolean;
}

function layerStyle(
  presentation: PresentationMode,
  slotRect: Rect | null,
  compactPosition: { x: number; y: number } | null,
): CSSProperties {
  if (presentation === 'immersive') {
    return {
      position: 'fixed',
      inset: 0,
      zIndex: 30,
      background: 'radial-gradient(ellipse at 50% 42%, var(--elevated), var(--background) 72%)',
    };
  }
  if (presentation === 'orb') {
    const placement = compactPosition
      ? { left: compactPosition.x, top: compactPosition.y }
      : { right: 24, bottom: 96 };
    return {
      position: 'fixed',
      ...placement,
      width: COMPACT_SIZE.width,
      height: COMPACT_SIZE.height,
      zIndex: 40,
      borderRadius: 16,
      border: 'none',
      background: 'transparent',
      boxShadow: 'none',
    };
  }
  if (!slotRect) return { display: 'none' };
  return {
    position: 'fixed',
    left: slotRect.left,
    top: slotRect.top,
    width: slotRect.width,
    height: slotRect.height,
    zIndex: 1,
  };
}

/**
 * One persistent canvas and one render loop for the avatar and orb. Workspace, immersive
 * and compact presentations only change where this layer is placed, so the morph between
 * avatar and orb is continuous instead of restarting on every mode switch.
 */
export function OrbLayer({
  presentation,
  voiceState,
  simulatedLevel,
  slotRect,
  compactPosition,
  onCompactPositionChange,
  onExpand,
  statsEnabled,
  onStats,
}: OrbLayerProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<OrbEngine | null>(null);
  const handlersRef = useRef({ onExpand, onStats });
  const dragRef = useRef<DragState | null>(null);
  const [supported, setSupported] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    handlersRef.current = { onExpand, onStats };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = createOrbEngine(canvas, {
      onRequestExpand: () => handlersRef.current.onExpand(),
      onStats: (stats) => handlersRef.current.onStats(stats),
    });
    engineRef.current = engine;
    if (!engine) setSupported(false);
    return () => {
      engine?.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setVoiceMode(VOICE_STATE_TO_ORB_MODE[voiceState]);
  }, [voiceState]);

  useEffect(() => {
    engineRef.current?.setSimulatedLevel(simulatedLevel);
  }, [simulatedLevel]);

  useEffect(() => {
    engineRef.current?.setMorphTarget(presentation === 'orb' ? 1 : 0);
    if (presentation !== 'orb') setMenuOpen(false);
  }, [presentation]);

  useEffect(() => {
    engineRef.current?.setStatsEnabled(statsEnabled);
  }, [statsEnabled]);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  const isCompact = presentation === 'orb';
  const isVisible = presentation !== 'workspace' || slotRect !== null;

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!isCompact || !layerRef.current) return;
    const bounds = layerRef.current.getBoundingClientRect();
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originLeft: bounds.left,
      originTop: bounds.top,
      moved: false,
    };
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_START_PX) return;
    drag.moved = true;
    const maxX = window.innerWidth - COMPACT_SIZE.width;
    const maxY = window.innerHeight - COMPACT_SIZE.height;
    onCompactPositionChange({
      x: Math.min(Math.max(0, drag.originLeft + dx), Math.max(0, maxX)),
      y: Math.min(Math.max(0, drag.originTop + dy), Math.max(0, maxY)),
    });
  }

  function handlePointerEnd(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
  }

  function handleContextMenu(event: ReactMouseEvent<HTMLDivElement>) {
    if (!isCompact) return;
    event.preventDefault();
    setMenuOpen(true);
  }

  return (
    <div
      ref={layerRef}
      data-presentation={presentation}
      className={cn('touch-none', !isVisible && 'hidden')}
      style={layerStyle(presentation, slotRect, compactPosition)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onContextMenu={handleContextMenu}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`MOSAIC avatar. Current state: ${VOICE_STATE_LABELS[voiceState]}`}
        className="block size-full"
        style={canvasStyle(presentation)}
      />

      {isCompact ? (
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-3 py-2">
          <span className="pointer-events-auto text-xs font-medium text-muted-foreground">MOSAIC</span>
          <Button
            variant="ghost"
            size="icon"
            className="pointer-events-auto size-7"
            aria-label="Expand avatar to workspace"
            onClick={onExpand}
          >
            <Maximize2 size={14} aria-hidden="true" />
          </Button>
        </div>
      ) : null}

      {isCompact && menuOpen ? (
        <div
          role="menu"
          aria-label="Avatar options"
          className="absolute right-3 top-10 z-10 flex w-44 flex-col rounded-md border border-border bg-elevated p-1 text-xs shadow-lg"
        >
          <button
            role="menuitem"
            type="button"
            className="rounded px-2 py-1.5 text-left text-foreground hover:bg-border"
            onClick={() => {
              setMenuOpen(false);
              onExpand();
            }}
          >
            Expand avatar
          </button>
          <button
            role="menuitem"
            type="button"
            className="rounded px-2 py-1.5 text-left text-foreground hover:bg-border"
            onClick={() => {
              setMenuOpen(false);
              onCompactPositionChange(null);
            }}
          >
            Reset position
          </button>
        </div>
      ) : null}

      {!supported ? (
        <p role="status" className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-muted-foreground">
          This browser cannot draw the avatar. Its state is still shown as text: {VOICE_STATE_LABELS[voiceState]}.
        </p>
      ) : null}
    </div>
  );
}
