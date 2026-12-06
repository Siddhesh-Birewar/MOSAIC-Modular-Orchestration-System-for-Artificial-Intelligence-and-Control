'use client'

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Eye, EyeOff, RotateCcw } from 'lucide-react'
import { addAvatarLighting, createParticleHead, type AvatarMood, type AvatarViseme, type ParticleHead } from '@/lib/particle-head'
import { decorativeRenderingPaused, observeDecorativeVisibility } from '@/lib/native-lifecycle'

type AssistantState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'executing' | 'approval' | 'sleeping'
type GraphicsMode = 'cinematic' | 'balanced' | 'efficiency'

type ParticlePresenceProps = {
  state: AssistantState
  graphicsMode: GraphicsMode
  reducedMotion: boolean
  microphoneLevelRef: RefObject<number>
  viseme?: AvatarViseme
}

const defaultCameraPosition = new THREE.Vector3(0, -0.1, 5.3)
const defaultCameraTarget = new THREE.Vector3(0, -0.2, 0)

function moodForState(state: AssistantState): AvatarMood {
  if (state === 'sleeping') return 'sleeping'
  if (state === 'listening') return 'listening'
  if (state === 'thinking' || state === 'executing') return 'thinking'
  if (state === 'speaking') return 'speaking'
  return 'idle'
}

export function ParticlePresence({ state, graphicsMode, reducedMotion, microphoneLevelRef, viseme }: ParticlePresenceProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const stateRef = useRef(state)
  const modeRef = useRef(graphicsMode)
  const reducedMotionRef = useRef(reducedMotion)
  const trackingRef = useRef(true)
  const pointerRef = useRef({ x: 0, y: 0 })
  const manualUntilRef = useRef(0)
  const visemeRef = useRef(viseme)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const requestRenderRef = useRef<() => void>(() => {})
  const [trackingEnabled, setTrackingEnabled] = useState(true)
  const [webglAvailable, setWebglAvailable] = useState(true)

  useEffect(() => { stateRef.current = state; requestRenderRef.current() }, [state])
  useEffect(() => { modeRef.current = graphicsMode }, [graphicsMode])
  useEffect(() => { reducedMotionRef.current = reducedMotion; requestRenderRef.current() }, [reducedMotion])
  useEffect(() => { trackingRef.current = trackingEnabled; requestRenderRef.current() }, [trackingEnabled])
  useEffect(() => { visemeRef.current = viseme; requestRenderRef.current() }, [viseme])

  const resetView = useCallback(() => {
    const controls = controlsRef.current
    const renderer = rendererRef.current
    const canvas = canvasRef.current
    if (!controls || !renderer || !canvas) return

    const camera = controls.object as THREE.PerspectiveCamera
    const startPosition = camera.position.clone()
    const startTarget = controls.target.clone()
    const startedAt = performance.now()
    const duration = reducedMotionRef.current ? 1 : 420

    const animateReset = (now: number) => {
      if (!canvas.isConnected) return
      const progress = Math.min(1, (now - startedAt) / duration)
      const eased = 1 - (1 - progress) ** 3
      camera.position.lerpVectors(startPosition, defaultCameraPosition, eased)
      controls.target.lerpVectors(startTarget, defaultCameraTarget, eased)
      controls.update()
      const scene = sceneRef.current
      if (scene) renderer.render(scene, camera)
      if (progress < 1) requestAnimationFrame(animateReset)
    }

    animateReset(startedAt)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    let renderer: THREE.WebGLRenderer
    try {
      const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance' })
      if (!context) {
        setWebglAvailable(false)
        return
      }
      renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true, powerPreference: 'high-performance' })
    } catch {
      setWebglAvailable(false)
      return
    }

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40)
    camera.position.copy(defaultCameraPosition)
    addAvatarLighting(scene)

    const avatar: ParticleHead = createParticleHead(graphicsMode)
    scene.add(avatar.group)

    const controls = new OrbitControls(camera, canvas)
    controls.target.copy(defaultCameraTarget)
    controls.enableDamping = !reducedMotion
    controls.dampingFactor = 0.075
    controls.enablePan = false
    controls.enableZoom = true
    controls.minDistance = 2.7
    controls.maxDistance = 7.4
    controls.minPolarAngle = 0.22
    controls.maxPolarAngle = Math.PI - 0.22
    controls.rotateSpeed = 0.72
    controls.zoomSpeed = 0.78
    controlsRef.current = controls
    rendererRef.current = renderer
    sceneRef.current = scene
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.setClearColor(0x000000, 0)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.04

    let animationFrame = 0
    const startTime = performance.now()
    let nextBlinkAt = 2.4 + Math.random() * 2.2
    let blinkStart = -1
    let nextIsDouble = false
    let disposed = false

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const mode = modeRef.current
      const maxPixelRatio = mode === 'cinematic' ? 1.55 : mode === 'efficiency' ? 0.92 : 1.2
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio))
      renderer.setSize(rect.width, rect.height, false)
      camera.aspect = rect.width / rect.height
      camera.updateProjectionMatrix()
      const uniforms = avatar.group.children.find((object) => object instanceof THREE.Points)?.material
      if (uniforms instanceof THREE.ShaderMaterial) uniforms.uniforms.uPixelRatio.value = renderer.getPixelRatio()
      renderOnce()
    }

    function renderOnce() {
      if (disposed || decorativeRenderingPaused()) return
      const elapsed = (performance.now() - startTime) / 1000
      const pointMaterial = avatar.group.children.find((object) => object instanceof THREE.Points)?.material
      if (pointMaterial instanceof THREE.ShaderMaterial) pointMaterial.uniforms.uTime.value = elapsed
      renderer.render(scene, camera)
    }

    const updateFrame = (now: number) => {
      animationFrame = 0
      if (disposed || decorativeRenderingPaused()) return
      const elapsed = (now - startTime) / 1000
      const motionAllowed = !reducedMotionRef.current
      const currentState = stateRef.current
      let blink = 0

      if (motionAllowed) {
        if (elapsed >= nextBlinkAt && blinkStart < 0) {
          blinkStart = elapsed
          nextIsDouble = Math.random() < 0.12
        }
        if (blinkStart >= 0) {
          const blinkProgress = (elapsed - blinkStart) / 0.17
          if (blinkProgress <= 1) blink = Math.sin(blinkProgress * Math.PI)
          else {
            blinkStart = -1
            nextBlinkAt = elapsed + (nextIsDouble ? 0.34 : 3.1 + Math.random() * 3.1)
            if (nextIsDouble) nextIsDouble = false
          }
        }
      }

      const manuallyOrbiting = motionAllowed && now < manualUntilRef.current
      const trackingAmount = motionAllowed && trackingRef.current && !manuallyOrbiting ? 1 : 0
      const pointer = pointerRef.current
      avatar.update({
        time: motionAllowed ? elapsed : 1.8,
        blink: currentState === 'sleeping' ? 1 : blink,
        gazeX: pointer.x * 0.12 * trackingAmount,
        gazeY: pointer.y * 0.075 * trackingAmount,
        mood: moodForState(currentState),
        audioLevel: currentState === 'listening' ? microphoneLevelRef.current : 0,
        viseme: visemeRef.current,
      })

      const pointMaterial = avatar.group.children.find((object) => object instanceof THREE.Points)?.material
      if (pointMaterial instanceof THREE.ShaderMaterial) {
        pointMaterial.uniforms.uTime.value = motionAllowed ? elapsed : 1.8
        pointMaterial.uniforms.uPixelRatio.value = renderer.getPixelRatio()
      }

      controls.update()
      renderer.render(scene, camera)
      if (motionAllowed) animationFrame = requestAnimationFrame(updateFrame)
    }

    const invalidate = () => {
      if (animationFrame || disposed || decorativeRenderingPaused()) return
      animationFrame = requestAnimationFrame(updateFrame)
    }
    requestRenderRef.current = invalidate

    const onPointerDown = () => {
      manualUntilRef.current = performance.now() + 800
    }
    const onPointerUp = () => {
      manualUntilRef.current = performance.now() + 800
      if (reducedMotionRef.current) invalidate()
    }
    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointerRef.current = {
        x: clamp((event.clientX - rect.left) / rect.width * 2 - 1, -1, 1),
        y: clamp((event.clientY - rect.top) / rect.height * 2 - 1, -1, 1),
      }
      if (reducedMotionRef.current) invalidate()
    }
    const onPointerLeave = () => {
      pointerRef.current = { x: 0, y: 0 }
      if (reducedMotionRef.current) invalidate()
    }
    const onDoubleClick = () => resetView()
    const onKeyDown = (event: KeyboardEvent) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '-', '=', 'Enter'].includes(event.key)) return
      event.preventDefault()
      if (event.key === 'Enter') {
        resetView()
        return
      }
      if (event.key === '+' || event.key === '=' || event.key === '-') {
        const offset = camera.position.clone().sub(controls.target)
        offset.multiplyScalar(event.key === '-' ? 1.12 : 0.89)
        camera.position.copy(controls.target).add(offset)
      } else {
        const offset = camera.position.clone().sub(controls.target)
        const spherical = new THREE.Spherical().setFromVector3(offset)
        if (event.key === 'ArrowLeft') spherical.theta -= 0.09
        if (event.key === 'ArrowRight') spherical.theta += 0.09
        if (event.key === 'ArrowUp') spherical.phi = Math.max(controls.minPolarAngle, spherical.phi - 0.07)
        if (event.key === 'ArrowDown') spherical.phi = Math.min(controls.maxPolarAngle, spherical.phi + 0.07)
        camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical))
      }
      controls.update()
      invalidate()
    }
    const onVisibility = () => {
      if (decorativeRenderingPaused()) {
        cancelAnimationFrame(animationFrame)
        animationFrame = 0
      } else {
        invalidate()
      }
    }
    const onControlsChange = () => {
      if (reducedMotionRef.current) invalidate()
    }

    controls.addEventListener('change', onControlsChange)
    canvas.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointermove', onPointerMove, { passive: true })
    canvas.addEventListener('pointerleave', onPointerLeave)
    canvas.addEventListener('dblclick', onDoubleClick)
    canvas.addEventListener('keydown', onKeyDown)
    const disposeVisibility = observeDecorativeVisibility(onVisibility)
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)
    resize()
    invalidate()

    return () => {
      disposed = true
      cancelAnimationFrame(animationFrame)
      resizeObserver.disconnect()
      controls.removeEventListener('change', onControlsChange)
      controls.dispose()
      avatar.dispose()
      renderer.dispose()
      canvas.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerleave', onPointerLeave)
      canvas.removeEventListener('dblclick', onDoubleClick)
      canvas.removeEventListener('keydown', onKeyDown)
      disposeVisibility()
      rendererRef.current = null
      controlsRef.current = null
      sceneRef.current = null
      requestRenderRef.current = () => {}
    }
  }, [graphicsMode, microphoneLevelRef, resetView])

  useEffect(() => {
    const controls = controlsRef.current
    if (controls) controls.enableDamping = !reducedMotion
  }, [reducedMotion])

  return (
    <div className="avatar-renderer" aria-label="MOSAIC interactive procedural 3D presence">
      <canvas
        ref={canvasRef}
        className="particle-canvas"
        tabIndex={0}
        aria-label="Interactive procedural 3D head. Drag to orbit, use the mouse wheel to zoom, use arrow keys to rotate, plus or minus to zoom, and press Enter or double-click to reset."
      />
      {!webglAvailable && (
        <div className="avatar-fallback" role="status">
          <span className="fallback-mark" aria-hidden="true">M</span>
          <strong>WebGL2 is unavailable</strong>
          <span>This browser cannot render the interactive 3D presence. Navigation and workspace tools remain available.</span>
        </div>
      )}
      <div className="avatar-view-controls" aria-label="Avatar controls">
        <span className="orbit-hint">DRAG TO ORBIT <span aria-hidden="true">·</span> SCROLL TO ZOOM</span>
        <button className="avatar-control" type="button" onClick={resetView} aria-label="Reset avatar view" title="Reset view · double-click the portrait">
          <RotateCcw aria-hidden="true" />
        </button>
        <button className={`avatar-control ${trackingEnabled ? 'is-selected' : ''}`} type="button" onClick={() => setTrackingEnabled((enabled) => !enabled)} aria-label={trackingEnabled ? 'Disable cursor tracking' : 'Enable cursor tracking'} aria-pressed={trackingEnabled} title={trackingEnabled ? 'Disable cursor tracking' : 'Enable cursor tracking'}>
          {trackingEnabled ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
        </button>
      </div>
    </div>
  )
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}
