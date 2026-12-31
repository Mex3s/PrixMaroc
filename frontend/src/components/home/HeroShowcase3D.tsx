import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { Category } from '../../types/api'

export interface HeroShowcase3DProps {
  category: Category
  /** Normalised pointer target (-1..1) written by the parent stage. */
  pointerRef: { current: { x: number; y: number } }
  /** False when scrolled out of view or the tab is hidden (pauses the loop). */
  active: boolean
  /** Called once the first frame is scheduled so the static image can fade. */
  onReady: () => void
  /** Called on WebGL context loss or scene failure so the parent can fall back. */
  onFailure: () => void
}

/* -------------------------------------------------------------------------- */
/* Procedural textures â€” brand-neutral abstract UI, no text or logos.         */
/* -------------------------------------------------------------------------- */

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

function makeCanvasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

function createScreenTexture(phone = false): THREE.CanvasTexture {
  const w = phone ? 504 : 1024
  const h = phone ? 1064 : 576
  const canvas = createCanvas(w, h)
  const ctx = canvas.getContext('2d')!

  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#15142b')
  sky.addColorStop(0.35, '#3f2140')
  sky.addColorStop(0.62, '#b0442b')
  sky.addColorStop(0.84, '#ff8246')
  sky.addColorStop(1, '#ffc27e')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)

  // Stars
  ctx.fillStyle = 'rgba(255, 233, 210, 0.7)'
  for (let i = 0; i < 46; i += 1) {
    const x = (i * 197) % w
    const y = 20 + ((i * 83) % 190)
    ctx.beginPath()
    ctx.arc(x, y, 1 + ((i * 7) % 3) * 0.5, 0, Math.PI * 2)
    ctx.fill()
  }

  // Sun halo + disc
  const halo = ctx.createRadialGradient(w * 0.66, h * 0.46, 20, w * 0.66, h * 0.46, 210)
  halo.addColorStop(0, 'rgba(255, 227, 168, 0.9)')
  halo.addColorStop(0.45, 'rgba(255, 140, 77, 0.55)')
  halo.addColorStop(1, 'rgba(255, 108, 47, 0)')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, w, h)
  const sun = ctx.createLinearGradient(0, h * 0.46 - 84, 0, h * 0.46 + 84)
  sun.addColorStop(0, '#ffe3a8')
  sun.addColorStop(0.6, '#ffab5c')
  sun.addColorStop(1, '#ff6c2f')
  ctx.fillStyle = sun
  ctx.beginPath()
  ctx.arc(w * 0.66, h * 0.46, 84, 0, Math.PI * 2)
  ctx.fill()

  // Dune ridges
  const dune = (color: string, y: number, amp: number) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(0, h)
    ctx.lineTo(0, y)
    ctx.bezierCurveTo(w * 0.24, y - amp, w * 0.38, y + amp * 0.4, w * 0.56, y + amp * 0.25)
    ctx.bezierCurveTo(w * 0.74, y + amp * 0.1, w * 0.86, y - amp * 0.6, w, y - amp * 0.1)
    ctx.lineTo(w, h)
    ctx.closePath()
    ctx.fill()
  }
  dune('#5c2c33', h * 0.66, 46)
  dune('#3a1f2c', h * 0.74, 42)
  dune('#1a1120', h * 0.84, 34)

  if (phone) {
    ctx.fillStyle = '#070709'
    ctx.beginPath()
    ctx.roundRect(174, 18, 156, 38, 19)
    ctx.fill()
  }
  return makeCanvasTexture(canvas)
}

function createKeyboardTexture(): THREE.CanvasTexture {
  const w = 512
  const h = 320
  const canvas = createCanvas(w, h)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#16171a'
  ctx.fillRect(0, 0, w, h)
  const rows = 5
  for (let row = 0; row < rows; row += 1) {
    const cols = row === rows - 1 ? 9 : 12
    const padX = 26 + row * 4
    const usable = w - padX * 2
    const gap = 5
    const keyW = (usable - gap * (cols - 1)) / cols
    for (let col = 0; col < cols; col += 1) {
      const x = padX + col * (keyW + gap)
      const y = 22 + row * 56
      const isTrack = row === 2 && Math.floor(cols / 2) === col
      ctx.fillStyle = isTrack ? '#e0352b' : '#1e2024'
      ctx.beginPath()
      ctx.roundRect(x, y, keyW, 44, 6)
      ctx.fill()
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)'
      ctx.lineWidth = 1
      ctx.stroke()
    }
  }
  return makeCanvasTexture(canvas)
}

/* -------------------------------------------------------------------------- */
/* Geometry helpers                                                           */
/* -------------------------------------------------------------------------- */

function roundedRectShape(width: number, height: number, radius: number) {
  const shape = new THREE.Shape()
  const x = -width / 2
  const y = -height / 2
  shape.moveTo(x + radius, y)
  shape.lineTo(x + width - radius, y)
  shape.quadraticCurveTo(x + width, y, x + width, y + radius)
  shape.lineTo(x + width, y + height - radius)
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
  shape.lineTo(x + radius, y + height)
  shape.quadraticCurveTo(x, y + height, x, y + height - radius)
  shape.lineTo(x, y + radius)
  shape.quadraticCurveTo(x, y, x + radius, y)
  return shape
}

function roundedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  radius: number,
  bevel = 0.022,
): THREE.ExtrudeGeometry {
  const shape = roundedRectShape(width - bevel * 2, height - bevel * 2, Math.max(radius - bevel, 0.01))
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(depth - bevel * 2, 0.005),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 10,
  })
  geometry.center()
  return geometry
}

function roundedPlaneGeometry(width: number, height: number, radius: number) {
  const geometry = new THREE.ShapeGeometry(roundedRectShape(width, height, radius), 10)
  // ShapeGeometry defaults to local XY coordinates. Map the full display to [0, 1].
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position!.count; i++) {
    uv!.setXY(i, position!.getX(i) / width + 0.5, position!.getY(i) / height + 0.5)
  }
  return geometry
}

/* -------------------------------------------------------------------------- */
/* Environment + scene                                                        */
/* -------------------------------------------------------------------------- */

function StudioEnvironment() {
  const { gl, scene } = useThree()

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const target = pmrem.fromScene(room, 0.04)
    // Three.js scenes are mutable by design; this is the documented R3F pattern.
    // eslint-disable-next-line react-hooks/immutability
    scene.environment = target.texture
    scene.environmentIntensity = 0.58
    room.dispose()
    return () => {
      scene.environment = null
      target.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])

  return null
}

function PhoneModel() {
  const geometry = useMemo(
    () => ({
      body: roundedBoxGeometry(0.76, 1.56, 0.1, 0.115, 0.028),
      screen: roundedPlaneGeometry(0.70, 1.49, 0.095),
      plateau: roundedBoxGeometry(0.36, 0.4, 0.035, 0.09, 0.012),
    }),
    [],
  )
  const texture = useMemo(() => createScreenTexture(true), [])

  useEffect(
    () => () => {
      geometry.body.dispose()
      geometry.screen.dispose()
      geometry.plateau.dispose()
      texture.dispose()
    },
    [geometry, texture],
  )

  const frameMaterial = (
    <meshPhysicalMaterial
      color="#8794a9"
      metalness={0.85}
      roughness={0.22}
      clearcoat={0.7}
      clearcoatRoughness={0.15}
    />
  )

  return (
    <group>
      {/* Main front-facing phone */}
      <group position={[0.29, 0.01, 0.18]} rotation={[0.04, -0.32, 0]}>
        <mesh geometry={geometry.body}>
          {frameMaterial}
        </mesh>
        <mesh geometry={geometry.screen} position={[0, 0, 0.066]}>
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
        {/* Glass sheen */}
        <mesh geometry={geometry.screen} position={[0, 0, 0.069]}>
          <meshPhysicalMaterial
            color="#ffffff"
            transparent
            opacity={0.07}
            roughness={0.05}
            metalness={0}
            depthWrite={false}
          />
        </mesh>
        {/* Side buttons */}
        <mesh position={[-0.385, 0.28, 0]}>
          <boxGeometry args={[0.022, 0.16, 0.045]} />
          {frameMaterial}
        </mesh>
        <mesh position={[-0.385, 0.08, 0]}>
          <boxGeometry args={[0.022, 0.1, 0.045]} />
          {frameMaterial}
        </mesh>
        <mesh position={[0.385, 0.18, 0]}>
          <boxGeometry args={[0.022, 0.2, 0.045]} />
          {frameMaterial}
        </mesh>
      </group>

      {/* Smaller back-facing phone behind, revealing the camera plateau */}
      <group position={[-0.39, -0.05, -0.22]} rotation={[0.08, 0.43, 0.06]} scale={0.86}>
        <mesh geometry={geometry.body}>
          <meshPhysicalMaterial
            color="#536381"
            metalness={0.8}
            roughness={0.26}
            clearcoat={0.6}
            clearcoatRoughness={0.2}
          />
        </mesh>
        <mesh geometry={geometry.plateau} position={[-0.11, 0.46, 0.063]}>
          <meshPhysicalMaterial color="#899bbd" metalness={0.8} roughness={0.28} />
        </mesh>
        {[0, 1].map((index) => (
          <group key={index} position={[-0.17, 0.56 - index * 0.19, 0.09]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh>
              <cylinderGeometry args={[0.085, 0.085, 0.025, 28]} />
              <meshStandardMaterial color="#8fa0c0" metalness={0.9} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.014, 0]}>
              <cylinderGeometry args={[0.062, 0.062, 0.012, 28]} />
              <meshPhysicalMaterial
                color="#060a14"
                metalness={0.4}
                roughness={0.05}
                clearcoat={1}
              />
            </mesh>
            <mesh position={[-0.02, 0.022, 0.02]}>
              <sphereGeometry args={[0.014, 12, 12]} />
              <meshBasicMaterial color="#bcd2ff" />
            </mesh>
          </group>
        ))}
        <mesh position={[0.02, 0.56, 0.09]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.026, 0.026, 0.014, 16]} />
          <meshStandardMaterial color="#f3e3c4" emissive="#f3e3c4" emissiveIntensity={0.3} />
        </mesh>
      </group>
    </group>
  )
}

function LaptopModel() {
  const geometry = useMemo(
    () => ({
      base: roundedBoxGeometry(1.9, 1.26, 0.075, 0.075, 0.02),
      lid: roundedBoxGeometry(1.9, 1.24, 0.055, 0.075, 0.02),
      screen: roundedPlaneGeometry(1.72, 1.04, 0.03),
      trackpad: roundedPlaneGeometry(0.5, 0.3, 0.035),
    }),
    [],
  )
  const screenTexture = useMemo(() => createScreenTexture(), [])
  const keyboardTexture = useMemo(() => createKeyboardTexture(), [])

  useEffect(
    () => () => {
      geometry.base.dispose()
      geometry.lid.dispose()
      geometry.screen.dispose()
      geometry.trackpad.dispose()
      screenTexture.dispose()
      keyboardTexture.dispose()
    },
    [geometry, screenTexture, keyboardTexture],
  )

  return (
    <group position={[0, -0.58, 0]} rotation={[0.27, -0.3, 0]}>
      {/* Base deck â€” rounded box lies in XY, rotated flat into XZ */}
      <mesh geometry={geometry.base} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.04]}>
        <meshPhysicalMaterial
          color="#26282c"
          metalness={0.72}
          roughness={0.36}
          clearcoat={0.25}
          clearcoatRoughness={0.5}
        />
      </mesh>
      {/* Keyboard */}
      <mesh position={[0, 0.041, -0.08]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.56, 0.82]} />
        <meshStandardMaterial map={keyboardTexture} roughness={0.62} metalness={0.2} />
      </mesh>
      {/* Trackpad */}
      <mesh geometry={geometry.trackpad} position={[0, 0.042, 0.46]} rotation={[-Math.PI / 2, 0, 0]}>
        <meshStandardMaterial color="#33363b" roughness={0.42} metalness={0.35} />
      </mesh>

      {/* Hinge */}
      <mesh position={[0, 0.03, -0.6]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 1.74, 20]} />
        <meshStandardMaterial color="#15161a" metalness={0.7} roughness={0.4} />
      </mesh>

      {/* Lid, hinged at the back edge, leaning slightly back */}
      <group position={[0, 0.03, -0.6]} rotation={[-0.2, 0, 0]}>
        <mesh geometry={geometry.lid} position={[0, 0.62, -0.035]}>
          <meshPhysicalMaterial
            color="#2c2e33"
            metalness={0.74}
            roughness={0.34}
            clearcoat={0.3}
            clearcoatRoughness={0.45}
          />
        </mesh>
        <mesh geometry={geometry.screen} position={[0, 0.63, -0.004]}>
          <meshBasicMaterial map={screenTexture} toneMapped={false} />
        </mesh>
        <mesh geometry={geometry.screen} position={[0, 0.63, 0.001]}>
          <meshPhysicalMaterial
            color="#ffffff"
            transparent
            opacity={0.06}
            roughness={0.06}
            depthWrite={false}
          />
        </mesh>
        {/* Camera dot */}
        <mesh position={[0, 1.18, 0.0]}>
          <circleGeometry args={[0.014, 16]} />
          <meshBasicMaterial color="#3c4048" />
        </mesh>
      </group>

      {/* Orange trackpoint accent */}
      <mesh position={[0, 0.046, -0.02]}>
        <cylinderGeometry args={[0.018, 0.022, 0.02, 16]} />
        <meshStandardMaterial color="#e0352b" roughness={0.5} />
      </mesh>
    </group>
  )
}

function TvModel() {
  const geometry = useMemo(
    () => ({
      panel: roundedBoxGeometry(2.18, 1.24, 0.065, 0.055, 0.018),
      screen: roundedPlaneGeometry(2.06, 1.12, 0.035),
      base: roundedBoxGeometry(0.92, 0.34, 0.055, 0.14, 0.018),
    }),
    [],
  )
  const texture = useMemo(() => createScreenTexture(), [])

  useEffect(
    () => () => {
      geometry.panel.dispose()
      geometry.screen.dispose()
      geometry.base.dispose()
      texture.dispose()
    },
    [geometry, texture],
  )

  return (
    <group position={[0, -0.09, 0]} rotation={[0.04, -0.26, 0]}>
      <mesh geometry={geometry.panel} position={[0, 0.22, 0]}>
        <meshPhysicalMaterial
          color="#1b1c1f"
          metalness={0.7}
          roughness={0.3}
          clearcoat={0.45}
          clearcoatRoughness={0.3}
        />
      </mesh>
      <mesh geometry={geometry.screen} position={[0, 0.22, 0.041]}>
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <mesh geometry={geometry.screen} position={[0, 0.22, 0.044]}>
        <meshPhysicalMaterial
          color="#ffffff"
          transparent
          opacity={0.05}
          roughness={0.04}
          depthWrite={false}
        />
      </mesh>
      {/* Neck */}
      <mesh position={[0, -0.48, 0]}>
        <boxGeometry args={[0.14, 0.3, 0.07]} />
        <meshStandardMaterial color="#26282c" metalness={0.7} roughness={0.34} />
      </mesh>
      {/* Foot */}
      <mesh geometry={geometry.base} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.66, 0.02]}>
        <meshStandardMaterial color="#25272b" metalness={0.72} roughness={0.36} />
      </mesh>
      {/* Power LED */}
      <mesh position={[0, -0.39, 0.042]}>
        <circleGeometry args={[0.011, 12]} />
        <meshBasicMaterial color="#ff6c2f" toneMapped={false} />
      </mesh>
    </group>
  )
}

function ShowcaseRig({
  category,
  pointerRef,
  onReady,
}: {
  category: Category
  pointerRef: HeroShowcase3DProps['pointerRef']
  onReady: () => void
}) {
  const rig = useRef<THREE.Group>(null)
  const model = useRef<THREE.Group>(null)

  useEffect(() => {
    onReady()
  }, [onReady])

  useFrame((state, delta) => {
    const group = rig.current
    if (!group) return
    const pointer = pointerRef.current
    const dt = Math.min(delta, 0.05)
    const damping = 1 - Math.exp(-5.5 * dt)

    const targetY = pointer.x * 0.28
    const targetX = -pointer.y * 0.16

    group.rotation.y += (targetY - group.rotation.y) * damping
    group.rotation.x += (targetX - group.rotation.x) * damping
    group.position.y = Math.sin(state.clock.elapsedTime * 1.15) * 0.022

    const inner = model.current
    if (inner) {
      // Gentle per-category resting pose so each silhouette reads clearly.
      const restTilt = category === 'phone' ? 0.02 : category === 'laptop' ? -0.04 : 0
      inner.rotation.z += (restTilt - inner.rotation.z) * damping
    }
  })

  return (
    <group ref={rig} position={[0, 0.12, 0]}>
      <group ref={model} scale={category === 'phone' ? 1.57 : category === 'laptop' ? 1.48 : 1.57}>
        {category === 'phone' && <PhoneModel />}
        {category === 'laptop' && <LaptopModel />}
        {category === 'TV' && <TvModel />}
      </group>
    </group>
  )
}

export default function HeroShowcase3D({
  category,
  pointerRef,
  active,
  onReady,
  onFailure,
}: HeroShowcase3DProps) {
  return (
    <Canvas
      dpr={[1, 1.6]}
      frameloop={active ? 'always' : 'never'}
      camera={{ position: [0, 0.05, 5.5], fov: 32 }}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
        preserveDrawingBuffer: false,
      }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement
        canvas.addEventListener(
          'webglcontextlost',
          (event) => {
            event.preventDefault()
            onFailure()
          },
          false,
        )
      }}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      aria-hidden="true"
    >
      <StudioEnvironment />
      <ambientLight intensity={0.8} />
      <directionalLight position={[2.6, 3.2, 4]} intensity={2.5} color="#fff2e4" />
      <directionalLight position={[-3, 1.2, -2]} intensity={1.4} color="#ff9862" />
      <pointLight position={[0, -1.4, 2.4]} intensity={0.9} color="#a8c0ff" />
      <ShowcaseRig category={category} pointerRef={pointerRef} onReady={onReady} />
    </Canvas>
  )
}

