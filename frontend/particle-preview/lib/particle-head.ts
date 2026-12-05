import * as THREE from 'three'

export type AvatarViseme = 'rest' | 'closed' | 'wide' | 'rounded' | 'open'
export type AvatarMood = 'idle' | 'listening' | 'thinking' | 'speaking' | 'sleeping'

export type FaceFrame = {
  time: number
  blink: number
  gazeX: number
  gazeY: number
  mood: AvatarMood
  audioLevel: number
  viseme?: AvatarViseme
}

type DynamicLid = {
  meshGeometry: THREE.BufferGeometry
  particleGeometry: THREE.BufferGeometry
  eyeX: number
  eyeY: number
  eyeZ: number
  upper: boolean
  side: number
}

export type ParticleHead = {
  group: THREE.Group
  update(frame: FaceFrame): void
  dispose(): void
}

const blue = new THREE.Color('#2454d6')
const silver = new THREE.Color('#bfc3c7')

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function smoothstep(edge0: number, edge1: number, value: number) {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

function gaussian(x: number, y: number, centerX: number, centerY: number, radiusX: number, radiusY: number) {
  const dx = (x - centerX) / radiusX
  const dy = (y - centerY) / radiusY
  return Math.exp(-0.5 * (dx * dx + dy * dy))
}

function sculptHead(x: number, y: number, z: number) {
  const jawTaper = 1 - 0.2 * smoothstep(-0.05, -0.98, y)
  const actualX = x * 0.73 * jawTaper
  const actualY = y * 1.02
  const front = smoothstep(0.08, 0.48, z)
  const brow = gaussian(x, y, -0.32, 0.28, 0.17, 0.075) + gaussian(x, y, 0.32, 0.28, 0.17, 0.075)
  const sockets = gaussian(x, y, -0.33, 0.18, 0.16, 0.09) + gaussian(x, y, 0.33, 0.18, 0.16, 0.09)
  const noseBridge = gaussian(x, y, 0, 0.015, 0.09, 0.25) * 0.105
  const noseTip = gaussian(x, y, 0, -0.13, 0.115, 0.08) * 0.105
  const noseWings = (gaussian(x, y, -0.095, -0.19, 0.07, 0.045) + gaussian(x, y, 0.095, -0.19, 0.07, 0.045)) * 0.035
  const cheeks = (gaussian(x, y, -0.48, -0.12, 0.19, 0.14) + gaussian(x, y, 0.48, -0.12, 0.19, 0.14)) * 0.042
  const muzzle = gaussian(x, y, 0, -0.36, 0.25, 0.12) * 0.028
  const chin = gaussian(x, y, 0, -0.68, 0.27, 0.1) * 0.04
  const depth = z * 0.58 + front * (brow * 0.052 - sockets * 0.046 + noseBridge + noseTip + noseWings + cheeks + muzzle + chin)

  return new THREE.Vector3(actualX, actualY, depth)
}

function surfacePoint(x: number, y: number) {
  const radius = Math.sqrt(Math.max(0.012, 1 - x * x - y * y))
  return sculptHead(x, y, radius)
}

function seededRandom(seedValue: number) {
  let seed = seedValue >>> 0
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function makeParticleMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    vertexColors: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uThinking: { value: 0 },
      uSleeping: { value: 0 },
      uAudio: { value: 0 },
      uAssembly: { value: 0 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uThinking;
      uniform float uSleeping;
      uniform float uAudio;
      uniform float uAssembly;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec3 point = position;
        float assemble = smoothstep(0.0, 1.0, uAssembly);
        float disperse = (1.0 - assemble) * 0.2 + uSleeping * 0.08;
        point.x += sin(aPhase * 2.4 + uTime * 0.16) * disperse;
        point.y += cos(aPhase * 1.8 + uTime * 0.12) * disperse;
        point.z -= disperse * 0.65;
        point.y += sin(uTime * 0.54 + aPhase) * 0.0011 * (1.0 - uSleeping);
        point.x += cos(uTime * 0.38 + aPhase * 1.7) * 0.0007 * (1.0 - uSleeping);
        vec4 viewPosition = modelViewMatrix * vec4(point, 1.0);
        gl_Position = projectionMatrix * viewPosition;
        gl_PointSize = clamp(aSize * uPixelRatio * (2.15 / max(1.0, -viewPosition.z)), 0.8, 3.6);
        float thoughtWave = 0.5 + 0.5 * sin(position.y * 10.0 + position.x * 4.0 - uTime * 2.2);
        vColor = mix(color, vec3(0.14, 0.30, 0.78), uThinking * (0.035 + thoughtWave * 0.11));
        vAlpha = (0.5 + 0.22 * sin(uTime * 1.35 + aPhase)) * (0.2 + assemble * 0.8) * (1.0 - uSleeping * 0.42) + uAudio * 0.045;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float distanceFromCenter = length(gl_PointCoord - vec2(0.5));
        float edge = 1.0 - smoothstep(0.23, 0.5, distanceFromCenter);
        gl_FragColor = vec4(vColor, edge * vAlpha);
      }
    `,
  })
}

function createParticleGeometry(count: number, sampler: (index: number, random: () => number) => THREE.Vector3, seed: number) {
  const random = seededRandom(seed)
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const sizes = new Float32Array(count)
  const phases = new Float32Array(count)
  const lightDirection = new THREE.Vector3(-0.32, 0.42, 0.85).normalize()

  for (let index = 0; index < count; index += 1) {
    const point = sampler(index, random)
    const normal = point.clone().normalize()
    point.addScaledVector(normal, 0.008 + random() * 0.004)
    positions.set([point.x, point.y, point.z], index * 3)

    const light = clamp(0.25 + Math.max(0, normal.dot(lightDirection)) * 0.68, 0.22, 0.92)
    const warmEdge = Math.max(0, -normal.y) * Math.max(0, normal.x) * 0.045
    colors[index * 3] = clamp(light * 0.84 + warmEdge, 0, 1)
    colors[index * 3 + 1] = clamp(light * 0.87 + warmEdge * 0.72, 0, 1)
    colors[index * 3 + 2] = clamp(light * 0.91 + warmEdge * 0.54, 0, 1)
    sizes[index] = 1.8 + random() * 2.3
    phases[index] = random() * Math.PI * 2
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
  return geometry
}

function makeLid(side: number, upper: boolean, eyeX: number, eyeY: number, eyeZ: number, material: THREE.Material, particleMaterial: THREE.Material): DynamicLid & { objects: THREE.Object3D[] } {
  const columns = 28
  const rows = 5
  const positions = new Float32Array((columns + 1) * (rows + 1) * 3)
  const indices: number[] = []

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const a = row * (columns + 1) + column
      const b = a + 1
      const c = a + columns + 1
      const d = c + 1
      indices.push(a, c, b, b, c, d)
    }
  }

  const meshGeometry = new THREE.BufferGeometry()
  meshGeometry.setIndex(indices)
  meshGeometry.setAttribute('position', new THREE.BufferAttribute(positions.slice(), 3).setUsage(THREE.DynamicDrawUsage))
  const particleGeometry = new THREE.BufferGeometry()
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage))
  const mesh = new THREE.Mesh(meshGeometry, material)
  mesh.frustumCulled = false
  const particles = new THREE.Points(particleGeometry, particleMaterial)
  particles.frustumCulled = false

  const lid: DynamicLid = { meshGeometry, particleGeometry, eyeX, eyeY, eyeZ, upper, side }
  updateLid(lid, 0)
  return { ...lid, objects: [mesh, particles] }
}

function updateLid(lid: DynamicLid, blink: number) {
  const columns = 28
  const rows = 5
  const meshPosition = lid.meshGeometry.getAttribute('position') as THREE.BufferAttribute
  const particlePosition = lid.particleGeometry.getAttribute('position') as THREE.BufferAttribute

  for (let row = 0; row <= rows; row += 1) {
    const v = row / rows
    for (let column = 0; column <= columns; column += 1) {
      const u = column / columns
      const horizontal = (u * 2 - 1) * 0.15
      const arch = Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)) * 0.046 * (1 - blink)
      const y = lid.upper
        ? lid.eyeY + arch + v * (0.09 - arch)
        : lid.eyeY - arch - v * (0.09 - arch)
      const z = lid.eyeZ + 0.032 + Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)) * 0.031 - v * 0.013
      const vertexIndex = row * (columns + 1) + column
      const x = lid.eyeX + horizontal
      meshPosition.setXYZ(vertexIndex, x, y, z)
      particlePosition.setXYZ(vertexIndex, x, y, z + 0.002)
    }
  }

  meshPosition.needsUpdate = true
  particlePosition.needsUpdate = true
  lid.meshGeometry.computeVertexNormals()
}

function addTube(group: THREE.Group, points: THREE.Vector3[], radius: number, material: THREE.Material) {
  const curve = new THREE.CatmullRomCurve3(points)
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, radius, 7, false), material)
  group.add(tube)
  return tube
}

export function createParticleHead(graphicsMode: 'cinematic' | 'balanced' | 'efficiency'): ParticleHead {
  const root = new THREE.Group()
  const headGroup = new THREE.Group()
  const torsoGroup = new THREE.Group()
  root.add(torsoGroup, headGroup)

  const material = makeParticleMaterial()
  const skinMaterial = new THREE.MeshStandardMaterial({ color: '#1a1b1d', metalness: 0.27, roughness: 0.58 })
  const featureMaterial = new THREE.MeshStandardMaterial({ color: '#aeb4ba', metalness: 0.3, roughness: 0.34 })
  const lidMaterial = new THREE.MeshStandardMaterial({ color: '#36383a', metalness: 0.26, roughness: 0.48, side: THREE.DoubleSide })
  const darkMaterial = new THREE.MeshStandardMaterial({ color: '#090a0b', metalness: 0.08, roughness: 0.38 })
  const irisMaterial = new THREE.MeshStandardMaterial({ color: '#59636e', metalness: 0.38, roughness: 0.28 })
  const browMaterial = new THREE.MeshStandardMaterial({ color: '#55585b', metalness: 0.26, roughness: 0.5 })
  const lipMaterial = new THREE.MeshStandardMaterial({ color: '#a6a4a1', metalness: 0.24, roughness: 0.4 })

  const headGeometry = new THREE.SphereGeometry(1, 144, 112)
  const headPositions = headGeometry.getAttribute('position') as THREE.BufferAttribute
  for (let index = 0; index < headPositions.count; index += 1) {
    const point = sculptHead(headPositions.getX(index), headPositions.getY(index), headPositions.getZ(index))
    headPositions.setXYZ(index, point.x, point.y, point.z)
  }
  headPositions.needsUpdate = true
  headGeometry.computeVertexNormals()
  const headMesh = new THREE.Mesh(headGeometry, skinMaterial)
  headMesh.castShadow = true
  headMesh.receiveShadow = true
  headGroup.add(headMesh)

  const particleCount = graphicsMode === 'cinematic' ? 42000 : graphicsMode === 'efficiency' ? 14000 : 28000
  const headParticles = new THREE.Points(
    createParticleGeometry(particleCount, (index) => {
      const vertical = 1 - 2 * ((index + 0.5) / particleCount)
      const radius = Math.sqrt(Math.max(0, 1 - vertical * vertical))
      const angle = index * Math.PI * (3 - Math.sqrt(5))
      return sculptHead(Math.cos(angle) * radius, vertical, Math.sin(angle) * radius)
    }, 13),
    material,
  )
  headParticles.frustumCulled = false
  headGroup.add(headParticles)

  const neck = new THREE.Mesh(new THREE.SphereGeometry(1, 44, 32), skinMaterial)
  neck.position.set(0, -1.03, -0.04)
  neck.scale.set(0.25, 0.43, 0.27)
  neck.castShadow = true
  torsoGroup.add(neck)

  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), skinMaterial)
  shoulders.position.set(0, -1.47, -0.14)
  shoulders.scale.set(0.91, 0.47, 0.43)
  shoulders.castShadow = true
  torsoGroup.add(shoulders)

  const shoulderCount = graphicsMode === 'cinematic' ? 11000 : graphicsMode === 'efficiency' ? 3500 : 7000
  const shoulderParticles = new THREE.Points(
    createParticleGeometry(shoulderCount, (index) => {
      const vertical = 1 - 2 * ((index + 0.5) / shoulderCount)
      const radius = Math.sqrt(Math.max(0, 1 - vertical * vertical))
      const angle = index * Math.PI * (3 - Math.sqrt(5))
      return new THREE.Vector3(
        Math.cos(angle) * radius * 0.91,
        -1.47 + vertical * 0.47,
        -0.14 + Math.sin(angle) * radius * 0.43,
      )
    }, 73),
    material,
  )
  shoulderParticles.frustumCulled = false
  torsoGroup.add(shoulderParticles)

  const earGeometry = new THREE.SphereGeometry(1, 36, 28)
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeometry, skinMaterial)
    ear.position.set(side * 0.69, -0.02, 0.015)
    ear.scale.set(0.12, 0.19, 0.082)
    ear.rotation.z = side * -0.08
    ear.castShadow = true
    headGroup.add(ear)

    const innerEar = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), darkMaterial)
    innerEar.position.set(side * 0.715, -0.02, 0.077)
    innerEar.scale.set(0.048, 0.105, 0.018)
    headGroup.add(innerEar)
  }

  const dynamicLids: DynamicLid[] = []
  const eyes: { white: THREE.Mesh; iris: THREE.Group; baseY: number; baseX: number }[] = []
  for (const side of [-1, 1]) {
    const normalizedX = side * 0.34
    const normalizedY = 0.18
    const socket = surfacePoint(normalizedX, normalizedY)
    const eyeX = socket.x
    const eyeY = socket.y + 0.006
    const eyeZ = socket.z + 0.012

    const white = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 32), featureMaterial)
    white.position.set(eyeX, eyeY, eyeZ)
    white.scale.set(0.151, 0.073, 0.052)
    white.castShadow = true
    headGroup.add(white)

    const iris = new THREE.Group()
    iris.position.set(eyeX - side * 0.003, eyeY, eyeZ + 0.046)
    const irisMesh = new THREE.Mesh(new THREE.SphereGeometry(0.046, 32, 24), irisMaterial)
    irisMesh.scale.z = 0.48
    iris.add(irisMesh)
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.022, 28, 22), darkMaterial)
    pupil.position.z = 0.019
    pupil.scale.z = 0.48
    iris.add(pupil)
    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.006, 12, 10), new THREE.MeshBasicMaterial({ color: '#f2f0eb' }))
    catchlight.position.set(-0.012, 0.014, 0.031)
    iris.add(catchlight)
    headGroup.add(iris)

    const upperLid = makeLid(side, true, eyeX, eyeY, eyeZ, lidMaterial, material)
    const lowerLid = makeLid(side, false, eyeX, eyeY, eyeZ, lidMaterial, material)
    upperLid.objects.forEach((object) => headGroup.add(object))
    lowerLid.objects.forEach((object) => headGroup.add(object))
    dynamicLids.push(upperLid, lowerLid)
    eyes.push({ white, iris, baseY: 0.073, baseX: eyeX - side * 0.003 })

    const browPoints = [-0.19, -0.1, 0, 0.1, 0.19].map((offset, index) => {
      const x = eyeX + offset
      const y = eyeY + 0.102 + Math.sin((index / 4) * Math.PI) * 0.03
      const face = surfacePoint((x / 0.73) * (1 + Math.max(0, -y) * 0.2), y / 1.02)
      return new THREE.Vector3(x, y + 0.035, face.z + 0.027)
    })
    addTube(headGroup, browPoints, 0.014, browMaterial)
  }

  const noseBridge = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 32), skinMaterial)
  noseBridge.position.set(0, -0.015, surfacePoint(0, -0.02 / 1.02).z + 0.028)
  noseBridge.scale.set(0.078, 0.22, 0.084)
  noseBridge.castShadow = true
  headGroup.add(noseBridge)
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), featureMaterial)
  noseTip.position.set(0, -0.145, surfacePoint(0, -0.145 / 1.02).z + 0.033)
  noseTip.scale.set(0.116, 0.074, 0.077)
  noseTip.castShadow = true
  headGroup.add(noseTip)
  for (const side of [-1, 1]) {
    const ala = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), skinMaterial)
    ala.position.set(side * 0.085, -0.19, surfacePoint(side * 0.12, -0.19 / 1.02).z + 0.023)
    ala.scale.set(0.052, 0.04, 0.045)
    headGroup.add(ala)
  }

  const mouthGroup = new THREE.Group()
  const mouthCenterY = -0.424
  const mouthCenterZ = surfacePoint(0, mouthCenterY / 1.02).z + 0.04
  const mouthShape = new THREE.Shape()
  mouthShape.moveTo(-0.16, mouthCenterY)
  mouthShape.quadraticCurveTo(-0.08, mouthCenterY + 0.022, 0, mouthCenterY + 0.006)
  mouthShape.quadraticCurveTo(0.08, mouthCenterY + 0.022, 0.16, mouthCenterY)
  mouthShape.quadraticCurveTo(0.08, mouthCenterY - 0.026, 0, mouthCenterY - 0.022)
  mouthShape.quadraticCurveTo(-0.08, mouthCenterY - 0.026, -0.16, mouthCenterY)
  const mouthOpening = new THREE.Mesh(new THREE.ShapeGeometry(mouthShape, 28), darkMaterial)
  mouthOpening.position.z = mouthCenterZ
  mouthGroup.add(mouthOpening)

  addTube(mouthGroup, [
    new THREE.Vector3(-0.168, mouthCenterY + 0.004, mouthCenterZ + 0.018),
    new THREE.Vector3(-0.09, mouthCenterY + 0.026, mouthCenterZ + 0.027),
    new THREE.Vector3(-0.035, mouthCenterY + 0.019, mouthCenterZ + 0.034),
    new THREE.Vector3(0, mouthCenterY + 0.008, mouthCenterZ + 0.036),
    new THREE.Vector3(0.035, mouthCenterY + 0.019, mouthCenterZ + 0.034),
    new THREE.Vector3(0.09, mouthCenterY + 0.026, mouthCenterZ + 0.027),
    new THREE.Vector3(0.168, mouthCenterY + 0.004, mouthCenterZ + 0.018),
  ], 0.012, lipMaterial)
  addTube(mouthGroup, [
    new THREE.Vector3(-0.16, mouthCenterY - 0.002, mouthCenterZ + 0.019),
    new THREE.Vector3(-0.09, mouthCenterY - 0.037, mouthCenterZ + 0.028),
    new THREE.Vector3(0, mouthCenterY - 0.047, mouthCenterZ + 0.033),
    new THREE.Vector3(0.09, mouthCenterY - 0.037, mouthCenterZ + 0.028),
    new THREE.Vector3(0.16, mouthCenterY - 0.002, mouthCenterZ + 0.019),
  ], 0.014, lipMaterial)
  headGroup.add(mouthGroup)

  const mouthParticleCount = graphicsMode === 'cinematic' ? 720 : graphicsMode === 'efficiency' ? 240 : 460
  const mouthParticleGeometry = createParticleGeometry(mouthParticleCount, (_index, random) => {
    const x = (random() - 0.5) * 0.43
    const y = mouthCenterY + (random() - 0.5) * 0.15
    return surfacePoint(x / 0.73, y / 1.02)
  }, 211)
  const mouthParticles = new THREE.Points(mouthParticleGeometry, material)
  mouthParticles.frustumCulled = false
  headGroup.add(mouthParticles)

  const pointPosition = mouthParticleGeometry.getAttribute('position') as THREE.BufferAttribute
  const mouthBase = new Float32Array(pointPosition.array as Float32Array)
  const moodExpressions: Record<AvatarViseme, { opening: number; width: number }> = {
    rest: { opening: 0, width: 1 },
    closed: { opening: 0.04, width: 0.96 },
    wide: { opening: 0.08, width: 1.18 },
    rounded: { opening: 0.12, width: 0.84 },
    open: { opening: 0.2, width: 1.02 },
  }

  function updateMouth(viseme: AvatarViseme) {
    const expression = moodExpressions[viseme]
    mouthGroup.scale.set(expression.width, 1 + expression.opening * 2.2, 1)
    for (let index = 0; index < mouthParticleCount; index += 1) {
      const originalX = mouthBase[index * 3]
      const originalY = mouthBase[index * 3 + 1]
      const relativeY = originalY - mouthCenterY
      const x = originalX * expression.width
      const y = mouthCenterY + relativeY * (1 + expression.opening * (relativeY < 0 ? 2.8 : 1.2))
      const point = surfacePoint((x / 0.73) * (1 + Math.max(0, -y) * 0.2), y / 1.02)
      pointPosition.setXYZ(index, point.x, point.y, point.z + 0.012)
    }
    pointPosition.needsUpdate = true
  }

  const ambientCount = graphicsMode === 'efficiency' ? 42 : 110
  const ambientParticles = new THREE.Points(
    createParticleGeometry(ambientCount, (_index, random) => new THREE.Vector3((random() - 0.5) * 8.4, (random() - 0.5) * 4.8, -2.4 - random() * 5), 829),
    material,
  )
  ambientParticles.frustumCulled = false
  root.add(ambientParticles)

  let previousViseme: AvatarViseme = 'rest'
  function update(frame: FaceFrame) {
    const breathing = frame.mood === 'sleeping' ? 0.001 : 0.0035
    torsoGroup.scale.y = 1 + Math.sin(frame.time * 0.78) * breathing
    headGroup.rotation.y += (clamp(frame.gazeX, -0.16, 0.16) - headGroup.rotation.y) * 0.035
    headGroup.rotation.x += (clamp(frame.gazeY, -0.09, 0.09) - headGroup.rotation.x) * 0.035

    const sleepBlink = frame.mood === 'sleeping' ? 1 : 0
    const blink = Math.max(frame.blink, sleepBlink)
    for (const lid of dynamicLids) updateLid(lid, blink)
    for (const eye of eyes) {
      eye.white.scale.y = eye.baseY * Math.max(0.035, 1 - blink)
      eye.iris.position.x += (eye.baseX + clamp(frame.gazeX, -1, 1) * 0.014 - eye.iris.position.x) * 0.12
      eye.iris.position.y += (eye.white.position.y + clamp(frame.gazeY, -1, 1) * 0.009 - eye.iris.position.y) * 0.12
      eye.iris.visible = blink < 0.82
    }
    const viseme = frame.viseme ?? 'rest'
    if (viseme !== previousViseme) {
      updateMouth(viseme)
      previousViseme = viseme
    }

    const uniforms = material.uniforms
    uniforms.uTime.value = frame.time
    uniforms.uThinking.value = frame.mood === 'thinking' ? 1 : 0
    uniforms.uSleeping.value = frame.mood === 'sleeping' ? 1 : 0
    uniforms.uAudio.value = clamp(frame.audioLevel, 0, 1)
    uniforms.uAssembly.value = clamp(frame.time / 1.8, 0, 1)
  }

  return {
    group: root,
    update,
    dispose() {
      root.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
          object.geometry.dispose()
          const objectMaterial = object.material
          if (Array.isArray(objectMaterial)) objectMaterial.forEach((item) => item.dispose())
          else objectMaterial.dispose()
        }
      })
      material.dispose()
      skinMaterial.dispose()
      featureMaterial.dispose()
      lidMaterial.dispose()
      darkMaterial.dispose()
      irisMaterial.dispose()
      browMaterial.dispose()
      lipMaterial.dispose()
    },
  }
}

export function addAvatarLighting(scene: THREE.Scene) {
  scene.add(new THREE.HemisphereLight('#bfc3c7', '#15100e', 1.1))

  const key = new THREE.DirectionalLight('#e1e5e8', 2.3)
  key.position.set(-2.8, 2.7, 4.5)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.camera.near = 0.5
  key.shadow.camera.far = 9
  scene.add(key)

  const fill = new THREE.DirectionalLight('#bfc3c7', 1.05)
  fill.position.set(1.8, 0.8, 4)
  scene.add(fill)

  const cobaltRim = new THREE.DirectionalLight(blue, 0.8)
  cobaltRim.position.set(-3.2, 0.6, -2.4)
  scene.add(cobaltRim)

  const warmRim = new THREE.DirectionalLight('#92603d', 0.42)
  warmRim.position.set(3.4, -0.7, -1.8)
  scene.add(warmRim)

  const frontalFill = new THREE.DirectionalLight(silver, 0.72)
  frontalFill.position.set(0, 0.2, 5.2)
  scene.add(frontalFill)
}
