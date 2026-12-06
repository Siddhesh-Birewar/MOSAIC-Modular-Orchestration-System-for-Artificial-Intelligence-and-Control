'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import { Circle, RotateCcw, Sparkles } from 'lucide-react'
import { createOrbEngine, type OrbEngine, type OrbVisualMode } from '@/lib/orb/orb-engine'
import { decorativeRenderingPaused, observeDecorativeVisibility } from '@/lib/native-lifecycle'

type AssistantState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'executing' | 'approval' | 'sleeping'
type GraphicsMode = 'cinematic' | 'balanced' | 'efficiency'

type PinkParticlePresenceProps = {
  state: AssistantState
  graphicsMode: GraphicsMode
  adaptiveScale: number
  reducedMotion: boolean
  microphoneLevelRef: RefObject<number>
  silhouetteCanvasRef: RefObject<HTMLCanvasElement | null>
  orbMode: boolean
  onToggleOrbMode: () => void
}

function visualMode(state: AssistantState): OrbVisualMode {
  if (state === 'listening') return 'listening'
  if (state === 'thinking' || state === 'executing' || state === 'approval') return 'thinking'
  if (state === 'speaking') return 'speaking'
  return 'idle'
}

function qualityFor(mode: GraphicsMode) {
  if (mode === 'cinematic') return 1.25
  if (mode === 'efficiency') return 0.55
  return 0.85
}

/** Pink particle face and orb from Folder 1, rendered through its lifecycle-safe canvas engine. */
export function PinkParticlePresence({ state, graphicsMode, adaptiveScale, reducedMotion, microphoneLevelRef, silhouetteCanvasRef, orbMode, onToggleOrbMode }: PinkParticlePresenceProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<OrbEngine | null>(null)
  const [available, setAvailable] = useState(true)
  const [spinning, setSpinning] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const engine = createOrbEngine(canvas, { silhouetteCanvas: silhouetteCanvasRef.current ?? undefined })
    engineRef.current = engine
    if (!engine) setAvailable(false)
    else {
      engine.setSimulationQuality(qualityFor(graphicsMode))
      engine.setAdaptiveQuality(adaptiveScale)
      engine.setVoiceMode(visualMode(state))
      engine.setSimulatedLevel(0)
    }
    return () => {
      engine?.dispose()
      engineRef.current = null
    }
    // The renderer is created once; changing settings are applied by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    engineRef.current?.setVoiceMode(visualMode(state))
  }, [state])

  useEffect(() => {
    engineRef.current?.setSimulationQuality(qualityFor(graphicsMode))
  }, [graphicsMode])

  useEffect(() => {
    engineRef.current?.setAdaptiveQuality(adaptiveScale)
  }, [adaptiveScale])

  useEffect(() => {
    engineRef.current?.setMorphTarget(orbMode ? 1 : 0)
  }, [orbMode])

  useEffect(() => {
    engineRef.current?.setSpinning(spinning)
  }, [spinning])

  useEffect(() => {
    engineRef.current?.setReducedMotion(reducedMotion)
  }, [reducedMotion])

  useEffect(() => {
    if (state !== 'listening' || reducedMotion) {
      engineRef.current?.setSimulatedLevel(0)
      return
    }
    let frame = 0
    const sample = () => {
      if (decorativeRenderingPaused()) { frame = 0; return }
      engineRef.current?.setSimulatedLevel(microphoneLevelRef.current)
      frame = requestAnimationFrame(sample)
    }
    const onVisibility = () => {
      if (decorativeRenderingPaused()) { cancelAnimationFrame(frame); frame = 0 }
      else if (!frame) sample()
    }
    const disposeVisibility = observeDecorativeVisibility(onVisibility)
    onVisibility()
    return () => { cancelAnimationFrame(frame); disposeVisibility() }
  }, [state, reducedMotion, microphoneLevelRef])

  return (
    <div className="avatar-renderer" aria-label="MOSAIC pink particle face and orb">
      <canvas ref={silhouetteCanvasRef} className="avatar-silhouette-mask" aria-hidden="true" />
      <canvas
        ref={canvasRef}
        className="particle-canvas pink-particle-canvas"
        role="img"
        aria-label={`Interactive pink particle portrait. Assistant state: ${state}. Hover to repel particles; drag to swirl them.`}
      />
      {!available && (
        <div className="avatar-fallback" role="status">
          <span className="fallback-mark" aria-hidden="true">M</span>
          <strong>Particle renderer unavailable</strong>
          <span>The workspace remains available; this browser could not create a canvas renderer.</span>
        </div>
      )}
      <div className="avatar-view-controls" aria-label="Pink face controls">
        <span className="orbit-hint">HOVER TO REPEL <span aria-hidden="true">·</span> DRAG TO SWIRL</span>
        <button className="avatar-control" type="button" onClick={() => engineRef.current?.rebuild()} aria-label="Rebuild the particle face" title="Rebuild face">
          <RotateCcw aria-hidden="true" />
        </button>
        <button className={`avatar-control avatar-orb-toggle ${orbMode ? 'is-selected' : ''}`} type="button" onClick={onToggleOrbMode} aria-label={orbMode ? 'Transform orb back into face' : 'Transform face into orb'} aria-pressed={orbMode} title={orbMode ? 'Return to face' : 'Transform to orb'}>
          <Circle aria-hidden="true" /><span>{orbMode ? 'Face' : 'Orb'}</span>
        </button>
        <button className={`avatar-control ${spinning ? 'is-selected' : ''}`} type="button" onClick={() => setSpinning((value) => !value)} aria-label={spinning ? 'Stop rotating the face' : 'Rotate the face'} aria-pressed={spinning} title={spinning ? 'Stop rotation' : 'Rotate face'}>
          <Sparkles aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
