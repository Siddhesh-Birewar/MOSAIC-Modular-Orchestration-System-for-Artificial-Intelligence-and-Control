'use client'

import { useEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react'
import { decorativeRenderingPaused, observeDecorativeVisibility } from '@/lib/native-lifecycle'
import { haloCanvasSize } from '@/lib/halo-canvas-size'

export type ParticleQuality = 'economy' | 'balanced' | 'high'

export type SilverParticleSettings = {
  enabled: boolean
  density: number
  rotationSpeed: number
  opacity: number
  brightness: number
  scale: number
  inclination: number
  glow: number
  direction: 1 | -1
  quality: ParticleQuality
  reducedMotion: boolean
}

export const DEFAULT_SILVER_PARTICLE_SETTINGS: SilverParticleSettings = {
  enabled: true,
  density: 40000,
  rotationSpeed: 0.8,
  opacity: 1,
  brightness: 1.08,
  scale: 1,
  inclination: 27,
  glow: 0.62,
  direction: 1,
  quality: 'high',
  reducedMotion: false,
}

const STORAGE_KEY = 'mosaic.ambient-particle-disc.v2'
const QUALITY_CAP: Record<ParticleQuality, number> = { economy: 16000, balanced: 32000, high: 40000 }

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback
}

function readSettings(): SilverParticleSettings {
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<SilverParticleSettings> | null
    if (!value) return DEFAULT_SILVER_PARTICLE_SETTINGS
    const quality = value.quality === 'economy' || value.quality === 'high' ? value.quality : 'balanced'
    return {
      enabled: typeof value.enabled === 'boolean' ? value.enabled : DEFAULT_SILVER_PARTICLE_SETTINGS.enabled,
      density: clamp(value.density, 10000, 40000, DEFAULT_SILVER_PARTICLE_SETTINGS.density),
      rotationSpeed: clamp(value.rotationSpeed, 0.2, 2, DEFAULT_SILVER_PARTICLE_SETTINGS.rotationSpeed),
      opacity: clamp(value.opacity, 0.35, 1.3, DEFAULT_SILVER_PARTICLE_SETTINGS.opacity),
      brightness: clamp(value.brightness, 0.6, 1.5, DEFAULT_SILVER_PARTICLE_SETTINGS.brightness),
      scale: clamp(value.scale, 0.75, 1.15, DEFAULT_SILVER_PARTICLE_SETTINGS.scale),
      inclination: clamp(value.inclination, 15, 40, DEFAULT_SILVER_PARTICLE_SETTINGS.inclination),
      glow: clamp(value.glow, 0, 1, DEFAULT_SILVER_PARTICLE_SETTINGS.glow),
      direction: value.direction === -1 ? -1 : 1,
      quality,
      reducedMotion: typeof value.reducedMotion === 'boolean' ? value.reducedMotion : false,
    }
  } catch {
    return DEFAULT_SILVER_PARTICLE_SETTINGS
  }
}

export function useSilverParticleSettings(): [SilverParticleSettings, Dispatch<SetStateAction<SilverParticleSettings>>, () => void] {
  const [settings, setSettings] = useState(DEFAULT_SILVER_PARTICLE_SETTINGS)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    setSettings(readSettings())
    setLoaded(true)
  }, [])

  useEffect(() => {
    if (!loaded) return
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)) } catch { /* Storage may be restricted. */ }
  }, [loaded, settings])

  return [settings, setSettings, () => setSettings(DEFAULT_SILVER_PARTICLE_SETTINGS)]
}

type ParticleCanvasProps = {
  settings: SilverParticleSettings
  systemReducedMotion?: boolean
  adaptiveScale?: number
  silhouetteCanvasRef?: RefObject<HTMLCanvasElement | null>
}

const MAX_DIM_REGIONS = 24
const LAYOUT_REGION_SELECTORS = [
  '.screen-content', '.topbar', '.sidebar', '.note-card', '.task-row', '.feature-card', '.project-entry',
  '.learning-row', '.home-action', '.composer', '.feature-field input', '.feature-field textarea',
  '.feature-field select', '.screen-content h1', '.screen-content h2', '.screen-content .work-heading p',
  '.screen-content .work-toolbar', '[role="dialog"]', '.modal', '.document-viewer', '.system-detail-panel',
].join(',')

type ParticleAttribute = { angle: number; radius: number; phase: number; depth: number; size: number; tone: number }

function seededRandom(seed: number): () => number {
  let value = seed >>> 0
  return () => {
    value += 0x6d2b79f5
    let mixed = value
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

function createParticleAttributes(count: number): Float32Array {
  const random = seededRandom(0x51a7d15c)
  const data = new Float32Array(count * 6)
  for (let index = 0; index < count; index += 1) {
    const offset = index * 6
    const sample = random()
    const edgeGrain = sample < 0.1
    const broadSurface = sample >= 0.1 && sample < 0.76
    data[offset] = random() * Math.PI * 2
    data[offset + 1] = edgeGrain
      ? 0.92 + random() * 0.18
      : broadSurface
        ? 0.14 + Math.sqrt(random()) * 0.72
        : 0.54 + Math.sqrt(random()) * 0.4
    data[offset + 2] = random() * Math.PI * 2
    data[offset + 3] = random() * 2 - 1
    data[offset + 4] = 0.6 + random() * 1.2
    data[offset + 5] = 0.2 + random() * 0.8
  }
  return data
}

const VERTEX_SHADER = `#version 300 es
precision highp float;
layout(location=0) in float aAngle;
layout(location=1) in float aRadius;
layout(location=2) in float aPhase;
layout(location=3) in float aDepth;
layout(location=4) in float aSize;
layout(location=5) in float aTone;
uniform vec2 uViewport;
uniform vec2 uCenter;
uniform float uTime;
uniform float uSpeed;
uniform float uDirection;
uniform float uScale;
uniform float uInclination;
uniform float uPixelRatio;
out float vAlpha;
out float vTone;
out float vPhase;
out float vRim;
out vec2 vScreen;
void main() {
  float orbit = uTime * 0.0698132 * uSpeed * mix(1.12, 0.88, aRadius) * uDirection;
  float angle = aAngle + orbit + sin(uTime * 0.12 + aPhase) * 0.0017;
  float current = sin(angle * 3.0 + aRadius * 15.0 + aPhase + uTime * 0.09) * 0.014
                + sin(angle * 7.0 - aRadius * 24.0 + uTime * 0.055) * 0.006;
  float radius = max(0.06, aRadius + current);
  float rx = uViewport.x * 0.49 * uScale;
  float ry = uViewport.y * 0.26 * uScale;
  float x = cos(angle) * radius * rx;
  float y = sin(angle) * radius * ry;
  float tilt = radians(-uInclination);
  vec2 point = vec2(x * cos(tilt) - y * sin(tilt), x * sin(tilt) + y * cos(tilt));
  float perspective = 1.0 - aDepth * 0.045;
  vec2 pixel = uCenter + point * perspective;
  vScreen = pixel;
  gl_Position = vec4(pixel.x / uViewport.x * 2.0 - 1.0, 1.0 - pixel.y / uViewport.y * 2.0, 0.0, 1.0);
  float rim = smoothstep(0.72, 1.0, aRadius);
  gl_PointSize = max(1.0, aSize * uPixelRatio * (0.78 + rim * 0.9));
  vRim = rim;
  vAlpha = (0.28 + aTone * 0.36 + rim * 0.54) * (0.82 + 0.18 * aDepth);
  vTone = clamp(aTone + rim * 0.3, 0.0, 1.0);
  vPhase = aPhase;
}`

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform float uTime;
uniform float uOpacity;
uniform float uBrightness;
uniform float uGlow;
uniform float uAdaptiveQuality;
uniform sampler2D uSilhouette;
uniform vec4 uSilhouetteBounds;
uniform float uHasSilhouette;
uniform vec4 uDimRegions[24];
uniform vec3 uDimParams[24];
uniform int uDimRegionCount;
in float vAlpha;
in float vTone;
in float vPhase;
in float vRim;
in vec2 vScreen;
out vec4 fragColor;
void main() {
  vec2 point = gl_PointCoord - vec2(0.5);
  float radius = length(point) * 2.0;
  float core = 1.0 - smoothstep(0.32, 0.96, radius);
  float halo = exp(-radius * (2.8 - uGlow * 1.3)) * uGlow * 0.26;
  float twinkle = 0.98 + 0.02 * sin(uTime * 0.62 + vPhase);
  float alpha = (core + halo) * vAlpha * twinkle * uOpacity * 1.25;
  float rank = fract(sin(vPhase * 18.73 + vTone * 91.17) * 43758.5453);
  float keep = uAdaptiveQuality > 0.999 ? 1.0 : smoothstep(1.0 - uAdaptiveQuality - 0.08, 1.0 - uAdaptiveQuality + 0.08, rank);
  alpha *= keep * mix(0.86, 1.0, uAdaptiveQuality);
  if (uHasSilhouette > 0.5) {
    vec2 uv = (vScreen - uSilhouetteBounds.xy) / uSilhouetteBounds.zw;
    if (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0) {
      float silhouette = texture(uSilhouette, uv).a;
      alpha *= 1.0 - smoothstep(0.055, 0.3, silhouette);
    }
  }
  float contentOpacity = 1.0;
  for (int index = 0; index < 24; index++) {
    if (index >= uDimRegionCount) break;
    vec4 region = uDimRegions[index];
    vec3 parameters = uDimParams[index];
    vec2 halfSize = max(vec2(0.0), region.zw * 0.5 - parameters.x);
    vec2 delta = abs(vScreen - (region.xy + region.zw * 0.5)) - halfSize;
    float distanceToEdge = length(max(delta, 0.0)) + min(max(delta.x, delta.y), 0.0) - parameters.x;
    float inside = 1.0 - smoothstep(-parameters.y, parameters.y, distanceToEdge);
    contentOpacity = min(contentOpacity, mix(1.0, parameters.z, inside));
  }
  alpha *= contentOpacity;
  float silver = clamp((0.58 + vTone * 0.38) * uBrightness, 0.0, 1.0);
  silver = mix(silver, min(1.0, silver + 0.11), vRim);
  if (alpha < 0.006) discard;
  fragColor = vec4(vec3(silver), alpha);
}`

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('Silver particle shader failed:', gl.getShaderInfoLog(shader))
    gl.deleteShader(shader)
    return null
  }
  return shader
}

export function SilverParticleHalo({ settings, systemReducedMotion = false, adaptiveScale = 1, silhouetteCanvasRef }: ParticleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const settingsRef = useRef(settings)
  const adaptiveScaleRef = useRef(adaptiveScale)
  const syncRef = useRef<(() => void) | null>(null)
  const resizeRef = useRef<(() => void) | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    settingsRef.current = settings
    syncRef.current?.()
  }, [settings])

  useEffect(() => {
    adaptiveScaleRef.current = adaptiveScale
    resizeRef.current?.()
    syncRef.current?.()  // Redraw a paused/reduced-motion halo after backing-store resize.
  }, [adaptiveScale])

  useEffect(() => { setLoaded(true) }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const gl = canvas?.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: false, powerPreference: 'high-performance' })
    if (!canvas || !gl) return

    const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER)
    const fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
    if (!vertex || !fragment) return
    const program = gl.createProgram()
    if (!program) return
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)
    gl.deleteShader(vertex)
    gl.deleteShader(fragment)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Silver particle program failed:', gl.getProgramInfoLog(program))
      gl.deleteProgram(program)
      return
    }

    const vao = gl.createVertexArray()
    const buffer = gl.createBuffer()
    const silhouetteTexture = gl.createTexture()
    if (!vao || !buffer || !silhouetteTexture) { gl.deleteProgram(program); return }
    const uniform = (name: string) => gl.getUniformLocation(program, name)
    const uniforms = {
      viewport: uniform('uViewport'), center: uniform('uCenter'), time: uniform('uTime'), speed: uniform('uSpeed'), direction: uniform('uDirection'),
      scale: uniform('uScale'), inclination: uniform('uInclination'), pixelRatio: uniform('uPixelRatio'), opacity: uniform('uOpacity'),
      brightness: uniform('uBrightness'), glow: uniform('uGlow'), silhouette: uniform('uSilhouette'), silhouetteBounds: uniform('uSilhouetteBounds'),
      hasSilhouette: uniform('uHasSilhouette'), adaptiveQuality: uniform('uAdaptiveQuality'),
      dimRegions: uniform('uDimRegions[0]'), dimParams: uniform('uDimParams[0]'), dimRegionCount: uniform('uDimRegionCount'),
    }
    let particleCount = 0
    let visibleParticleCount = 0
    let particleData: Float32Array<ArrayBufferLike> = new Float32Array(0)
    let width = 1
    let height = 1
    let elapsed = 0
    let last = 0
    let lastMaskRevision = ''
    let frame = 0
    let running = false
    let lost = false
    let isVisible = true
    let silhouetteBounds = { left: 0, top: 0, width: 1, height: 1 }
    const dimRegions = new Float32Array(MAX_DIM_REGIONS * 4)
    const dimParams = new Float32Array(MAX_DIM_REGIONS * 3)
    let dimRegionCount = 0
    let dimRevision = 0
    let uploadedDimRevision = -1
    let layoutFrame = 0
    const observedElements = new Set<Element>()

    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    const stride = 6 * Float32Array.BYTES_PER_ELEMENT
    for (let index = 0; index < 6; index += 1) {
      gl.enableVertexAttribArray(index)
      gl.vertexAttribPointer(index, 1, gl.FLOAT, false, stride, index * Float32Array.BYTES_PER_ELEMENT)
    }
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, silhouetteTexture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
    gl.clearColor(0, 0, 0, 0)

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      const { width: nextWidth, height: nextHeight } = haloCanvasSize(width, height, window.devicePixelRatio || 1, adaptiveScaleRef.current)
      if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
        canvas.width = nextWidth
        canvas.height = nextHeight
      }
      gl.viewport(0, 0, canvas.width, canvas.height)
    }
    resizeRef.current = resize

    const refreshLayout = () => {
      layoutFrame = 0
      const canvasRect = canvas.getBoundingClientRect()
      const mask = silhouetteCanvasRef?.current ?? null
      if (mask) {
        const bounds = mask.getBoundingClientRect()
        silhouetteBounds = {
          left: bounds.left - canvasRect.left,
          top: bounds.top - canvasRect.top,
          width: Math.max(1, bounds.width),
          height: Math.max(1, bounds.height),
        }
      }
      dimRegions.fill(0)
      dimParams.fill(0)
      dimRegionCount = 0
      const app = document.querySelector('.mosaic-app')
      if (!app) return

      const descriptors: Array<[string, number, number, number]> = [
        ['.screen-content', 0.46, 30, 66],
        ['.topbar', 0.48, 10, 40],
        ['.sidebar', 0.52, 24, 52],
        ['.note-card,.task-row,.feature-card,.project-entry,.learning-row,.home-action,.note-reader', 0.25, 18, 30],
        ['.composer,.feature-field input,.feature-field textarea,.feature-field select', 0.16, 14, 24],
        ['.screen-content h1,.screen-content h2,.screen-content .work-heading p,.screen-content .screen-intro', 0.2, 8, 20],
        ['[role="dialog"],.modal,.document-viewer,.system-detail-panel', 0.09, 18, 24],
      ]
      const observed = new Set<Element>([canvas])
      if (mask) observed.add(mask)
      const resizeTargets = observedElements
      for (const [selector, opacity, radius, feather] of descriptors) {
        for (const element of app.querySelectorAll(selector)) {
          if (dimRegionCount >= MAX_DIM_REGIONS) break
          const rect = element.getBoundingClientRect()
          if (rect.width < 2 || rect.height < 2 || rect.right < canvasRect.left || rect.left > canvasRect.right || rect.bottom < canvasRect.top || rect.top > canvasRect.bottom) continue
          const index = dimRegionCount++
          const offset = index * 4
          dimRegions[offset] = rect.left - canvasRect.left
          dimRegions[offset + 1] = rect.top - canvasRect.top
          dimRegions[offset + 2] = rect.width
          dimRegions[offset + 3] = rect.height
          const parameterOffset = index * 3
          dimParams[parameterOffset] = Math.min(radius, rect.width * 0.25, rect.height * 0.25)
          dimParams[parameterOffset + 1] = feather
          dimParams[parameterOffset + 2] = opacity
          observed.add(element)
        }
      }
      for (const element of resizeTargets) if (!observed.has(element)) resizeObserver.unobserve(element)
      for (const element of observed) if (!resizeTargets.has(element)) resizeObserver.observe(element)
      resizeTargets.clear()
      for (const element of observed) resizeTargets.add(element)
      dimRevision += 1
    }

    const scheduleLayoutRefresh = () => {
      if (!layoutFrame) layoutFrame = requestAnimationFrame(refreshLayout)
    }

    const draw = (now: number) => {
      if (!running || lost) return
      frame = requestAnimationFrame(draw)
      if (now - last < 33) return
      const delta = last ? Math.min(0.1, (now - last) / 1000) : 0
      last = now
      const current = settingsRef.current
      if (!current.reducedMotion && !systemReducedMotion) elapsed += delta
      const requestedCount = Math.min(current.density, QUALITY_CAP[current.quality])
      if (requestedCount !== particleCount) {
        particleData = createParticleAttributes(requestedCount)
        const initialCount = particleCount === 0
        particleCount = requestedCount
        if (initialCount) visibleParticleCount = requestedCount
        else visibleParticleCount = Math.min(visibleParticleCount, requestedCount)
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.bufferData(gl.ARRAY_BUFFER, particleData, gl.STATIC_DRAW)
      }
      const targetParticleCount = particleCount
      visibleParticleCount += (targetParticleCount - visibleParticleCount) * Math.min(1, delta * 1.8)

      gl.clear(gl.COLOR_BUFFER_BIT)
      if (!current.enabled || !program) return
      gl.useProgram(program)
      gl.bindVertexArray(vao)
      gl.uniform2f(uniforms.viewport, width, height)
      gl.uniform2f(uniforms.center, width * 0.5, height * 0.52)
      gl.uniform1f(uniforms.time, elapsed)
      gl.uniform1f(uniforms.speed, current.rotationSpeed)
      gl.uniform1f(uniforms.direction, current.direction)
      gl.uniform1f(uniforms.scale, current.scale)
      gl.uniform1f(uniforms.inclination, current.inclination)
      gl.uniform1f(uniforms.pixelRatio, canvas.width / width)
      gl.uniform1f(uniforms.opacity, current.opacity)
      gl.uniform1f(uniforms.brightness, current.brightness)
      gl.uniform1f(uniforms.glow, current.glow)
      gl.uniform1f(uniforms.adaptiveQuality, adaptiveScaleRef.current)
      if (uploadedDimRevision !== dimRevision) {
        gl.uniform1i(uniforms.dimRegionCount, dimRegionCount)
        if (dimRegionCount > 0) {
          gl.uniform4fv(uniforms.dimRegions, dimRegions)
          gl.uniform3fv(uniforms.dimParams, dimParams)
        }
        uploadedDimRevision = dimRevision
      }
      gl.uniform1i(uniforms.silhouette, 0)

      const mask = silhouetteCanvasRef?.current ?? null
      let hasSilhouette = 0
      if (mask && mask.width > 0 && mask.height > 0 && mask.dataset.revision) {
        const revision = mask.dataset.revision ?? ''
        if (revision !== lastMaskRevision) {
          gl.activeTexture(gl.TEXTURE0)
          gl.bindTexture(gl.TEXTURE_2D, silhouetteTexture)
          // vScreen and silhouette bounds both use top-left screen coordinates.
          // Keep canvas row zero at texture v=0; flipping creates a mirrored ghost hole.
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask)
          lastMaskRevision = revision
        }
        gl.uniform4f(uniforms.silhouetteBounds, silhouetteBounds.left, silhouetteBounds.top, silhouetteBounds.width, silhouetteBounds.height)
        hasSilhouette = 1
      }
      gl.uniform1f(uniforms.hasSilhouette, hasSilhouette)
      gl.drawArrays(gl.POINTS, 0, Math.min(particleCount, Math.max(1, Math.round(visibleParticleCount))))
      gl.bindVertexArray(null)
    }

    const stop = () => { running = false; cancelAnimationFrame(frame); frame = 0 }
    const sync = () => {
      const current = settingsRef.current
      if (decorativeRenderingPaused() || !isVisible || !current.enabled || lost) {
        stop()
        gl.clear(gl.COLOR_BUFFER_BIT)
        return
      }
      if (current.reducedMotion || systemReducedMotion) {
        stop()
        running = true
        draw(performance.now() + 34)
        stop()
      } else if (!running) {
        running = true
        last = 0
        frame = requestAnimationFrame(draw)
      }
    }
    syncRef.current = sync
    const resizeObserver = new ResizeObserver((entries) => {
      if (entries.some((entry) => entry.target === canvas)) resize()
      scheduleLayoutRefresh()
      if (settingsRef.current.reducedMotion || systemReducedMotion) sync()
    })
    resizeObserver.observe(canvas)
    const presence = document.querySelector('.presence-zone')
    if (presence) resizeObserver.observe(presence)
    const app = document.querySelector('.mosaic-app')
    const layoutObserver = app ? new MutationObserver(scheduleLayoutRefresh) : null
    if (app) layoutObserver?.observe(app, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open', 'role'] })
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      isVisible = Boolean(entry?.isIntersecting && entry.intersectionRatio > 0)
      sync()
    }, { threshold: 0.01 })
    visibilityObserver.observe(canvas)
    const onVisibility = () => sync()
    const onLayout = () => scheduleLayoutRefresh()
    const onContextLost = (event: Event) => { event.preventDefault(); lost = true; stop() }
    const onContextRestored = () => { lost = false; sync() }
    const disposeVisibility = observeDecorativeVisibility(onVisibility)
    window.addEventListener('resize', onLayout, { passive: true })
    app?.addEventListener('scroll', onLayout, { passive: true, capture: true })
    canvas.addEventListener('webglcontextlost', onContextLost)
    canvas.addEventListener('webglcontextrestored', onContextRestored)
    resize()
    refreshLayout()
    sync()

    return () => {
      syncRef.current = null
      resizeRef.current = null
      stop()
      cancelAnimationFrame(layoutFrame)
      resizeObserver.disconnect()
      visibilityObserver.disconnect()
      layoutObserver?.disconnect()
      disposeVisibility()
      window.removeEventListener('resize', onLayout)
      app?.removeEventListener('scroll', onLayout, true)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      canvas.removeEventListener('webglcontextrestored', onContextRestored)
      gl.deleteTexture(silhouetteTexture)
      gl.deleteBuffer(buffer)
      gl.deleteVertexArray(vao)
      gl.deleteProgram(program)
    }
  }, [systemReducedMotion, silhouetteCanvasRef])

  return (
    <div className={`silver-particle-halo ${loaded && settings.enabled ? 'is-enabled' : ''}`} role="img" aria-label="Revolving silver particle disc">
      <canvas ref={canvasRef} className="silver-particle-canvas" aria-hidden="true" />
    </div>
  )
}
