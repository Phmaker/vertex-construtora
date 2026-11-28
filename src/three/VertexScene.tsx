import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, Sparkles } from '@react-three/drei'
import {
  VertexBuilding,
  type QualityTier,
  type ScrollState,
  type ViewportMode,
} from './VertexBuilding'

interface SceneControllerProps {
  scrollState: React.MutableRefObject<ScrollState>
  quality: QualityTier
  viewportMode: ViewportMode
  onDowngradeQuality: () => void
}

/**
 * Orchestrates scroll-synced camera choreography, adaptive lighting,
 * and automatic FPS protection for weaker notebooks and smartphones.
 */
const SceneController: React.FC<SceneControllerProps> = ({
  scrollState,
  quality,
  viewportMode,
  onDowngradeQuality,
}) => {
  const { camera, scene } = useThree()
  const keyLightRef = useRef<THREE.DirectionalLight>(null)
  const rimLightRef = useRef<THREE.DirectionalLight>(null)
  const ambientLightRef = useRef<THREE.AmbientLight>(null)
  const lookAtTarget = useRef(new THREE.Vector3(0, 2.2, 0))
  const bgColor = useMemo(() => new THREE.Color('#0B0C0E'), [])

  // Reusable vectors to prevent GC allocations inside 60fps loop
  const tmpPos = useMemo(() => new THREE.Vector3(), [])
  const tmpLook = useMemo(() => new THREE.Vector3(), [])
  const cDark = useMemo(() => new THREE.Color('#0B0C0E'), [])
  const cWarmSlate = useMemo(() => new THREE.Color('#131418'), [])
  const cObsidian = useMemo(() => new THREE.Color('#08090B'), [])

  // Lightweight FPS monitor for automatic quality step-down on weaker GPUs
  const frameStats = useRef({ count: 0, accumDelta: 0, checked: false })

  useFrame((_, delta) => {
    // Auto-downgrade if sustained FPS drops below ~36fps during initial frames
    if (!frameStats.current.checked && quality !== 'low') {
      if (delta < 0.25) {
        frameStats.current.count += 1
        frameStats.current.accumDelta += delta
        if (frameStats.current.count >= 45) {
          const avgFps = frameStats.current.count / Math.max(0.001, frameStats.current.accumDelta)
          frameStats.current.checked = true
          if (avgFps < 36) {
            onDowngradeQuality()
          }
        }
      }
    }

    const p = THREE.MathUtils.clamp(scrollState.current.progress, 0, 1)
    const damp = 1 - Math.exp(-5.5 * Math.min(delta, 0.05))

    const zScale =
      viewportMode === 'mobile'
        ? 1.38
        : viewportMode === 'tablet'
        ? 1.18
        : viewportMode === 'notebook'
        ? 1.05
        : 1.0

    const keyframes = [
      { t: 0.0, pos: [0.5, 2.8, 15.2 * zScale], look: [0.5, 3.0, 0] },
      { t: 0.16, pos: [3.0, 3.0, 12.6 * zScale], look: [0.2, 2.0, 0] },
      { t: 0.34, pos: [-2.6, 4.2, 13.2 * zScale], look: [-0.3, 1.2, 0] },
      { t: 0.54, pos: [2.3, 1.8, 10.8 * zScale], look: [0.2, 0.8, 0] },
      { t: 0.72, pos: [-1.3, 2.6, 14.6 * zScale], look: [0.0, 0.2, 0] },
      { t: 0.88, pos: [2.6, 1.2, 12.4 * zScale], look: [0.2, -0.5, 0] },
      { t: 1.0, pos: [-0.8, -1.4, 11.6 * zScale], look: [0.4, 0.6, 0] },
    ]

    let k0 = keyframes[0]
    let k1 = keyframes[keyframes.length - 1]
    for (let i = 0; i < keyframes.length - 1; i++) {
      if (p >= keyframes[i].t && p <= keyframes[i + 1].t) {
        k0 = keyframes[i]
        k1 = keyframes[i + 1]
        break
      }
    }

    const span = Math.max(0.0001, k1.t - k0.t)
    const localT = THREE.MathUtils.smoothstep((p - k0.t) / span, 0, 1)

    tmpPos.set(
      THREE.MathUtils.lerp(k0.pos[0], k1.pos[0], localT),
      THREE.MathUtils.lerp(k0.pos[1], k1.pos[1], localT),
      THREE.MathUtils.lerp(k0.pos[2], k1.pos[2], localT)
    )

    tmpLook.set(
      THREE.MathUtils.lerp(k0.look[0], k1.look[0], localT),
      THREE.MathUtils.lerp(k0.look[1], k1.look[1], localT),
      THREE.MathUtils.lerp(k0.look[2], k1.look[2], localT)
    )

    camera.position.lerp(tmpPos, damp)
    lookAtTarget.current.lerp(tmpLook, damp)
    camera.lookAt(lookAtTarget.current)

    if (p < 0.45) {
      bgColor.copy(cDark).lerp(cWarmSlate, p / 0.45)
    } else {
      bgColor.copy(cWarmSlate).lerp(cObsidian, (p - 0.45) / 0.55)
    }
    scene.background = bgColor
    if (scene.fog && scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(bgColor)
    }

    if (keyLightRef.current) {
      keyLightRef.current.position.x = THREE.MathUtils.lerp(11, -9, p)
      keyLightRef.current.position.y = THREE.MathUtils.lerp(16, 10, p)
      keyLightRef.current.intensity = THREE.MathUtils.lerp(2.6, 3.1, Math.sin(p * Math.PI))
    }

    if (rimLightRef.current) {
      rimLightRef.current.intensity = THREE.MathUtils.lerp(1.4, 2.2, p)
    }

    if (ambientLightRef.current) {
      ambientLightRef.current.intensity = THREE.MathUtils.lerp(0.42, 0.56, Math.sin(p * Math.PI))
    }
  })

  const enableShadows = quality !== 'low' && viewportMode !== 'mobile'
  const shadowSize = quality === 'high' ? 1024 : 512

  return (
    <>
      <fogExp2 attach="fog" args={['#0B0C0E', 0.022]} />

      <ambientLight ref={ambientLightRef} intensity={0.44} color="#dcd6ce" />

      <directionalLight
        ref={keyLightRef}
        position={[11, 16, 10]}
        intensity={2.65}
        color="#ffe6c7"
        castShadow={enableShadows}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-near={1}
        shadow-camera-far={45}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={18}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0004}
      />

      <directionalLight
        ref={rimLightRef}
        position={[-12, 8, -10]}
        intensity={1.55}
        color="#7b96b8"
      />

      <directionalLight position={[0, -8, 6]} intensity={0.8} color="#c49a6c" />

      <Environment resolution={quality === 'high' ? 256 : quality === 'medium' ? 128 : 64} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#ffe3be"
          position={[8, 6, 8]}
          scale={[10, 18, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.8}
          color="#9ab2d4"
          position={[-10, 8, -6]}
          scale={[14, 14, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#d2b48c"
          position={[0, 14, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[16, 16, 1]}
        />
      </Environment>

      {quality !== 'low' && viewportMode !== 'mobile' && (
        <Sparkles
          count={quality === 'high' ? 42 : 20}
          scale={[18, 22, 12]}
          size={1.3}
          speed={0.16}
          opacity={0.25}
          color="#d5c8b8"
        />
      )}

      <VertexBuilding scrollState={scrollState} quality={quality} viewportMode={viewportMode} />
    </>
  )
}

interface VertexSceneProps {
  scrollState: React.MutableRefObject<ScrollState>
  paused?: boolean
}

function detectWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') ||
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl'))
    )
  } catch {
    return false
  }
}

function resolveViewportMode(width: number): ViewportMode {
  if (width < 640) return 'mobile'
  if (width < 1024) return 'tablet'
  if (width < 1366) return 'notebook'
  return 'desktop'
}

function resolveInitialQuality(width: number): QualityTier {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (prefersReduced) return 'low'

  const cores = navigator.hardwareConcurrency || 4
  const mem = (navigator as { deviceMemory?: number }).deviceMemory || 8

  if (width < 640) {
    return cores <= 4 || mem <= 4 ? 'low' : 'medium'
  }
  if (width < 1366) {
    return cores <= 4 || mem <= 4 ? 'low' : 'medium'
  }
  return cores >= 8 && mem >= 8 ? 'high' : 'medium'
}

export const VertexScene: React.FC<VertexSceneProps> = ({ scrollState, paused = false }) => {
  const [webglAvailable, setWebglAvailable] = useState(true)
  const [viewportMode, setViewportMode] = useState<ViewportMode>('desktop')
  const [quality, setQuality] = useState<QualityTier>('medium')
  const [tabHidden, setTabHidden] = useState(false)

  useEffect(() => {
    setWebglAvailable(detectWebGLSupport())

    const update = () => {
      const w = window.innerWidth
      setViewportMode(resolveViewportMode(w))
    }

    setQuality(resolveInitialQuality(window.innerWidth))
    update()

    const onVisibility = () => setTabHidden(document.hidden)

    window.addEventListener('resize', update, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('resize', update)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const handleDowngrade = () => {
    setQuality((prev) => (prev === 'high' ? 'medium' : 'low'))
  }

  const dpr: [number, number] =
    quality === 'low' ? [1, 1.15] : quality === 'medium' ? [1, 1.4] : [1, 1.75]

  const cameraFov =
    viewportMode === 'mobile'
      ? 48
      : viewportMode === 'tablet'
      ? 42
      : viewportMode === 'notebook'
      ? 38
      : 36

  if (!webglAvailable) {
    return (
      <div
        className="fixed inset-0 z-0 pointer-events-none flex items-center justify-center md:justify-end md:pr-[8vw] bg-[#0B0C0E]"
        aria-hidden="true"
      >
        <div className="relative w-[280px] sm:w-[340px] md:w-[440px] h-[72vh] border border-[#B89668]/25 bg-gradient-to-b from-[#17191E] via-[#0F1114] to-[#0B0C0E] shadow-2xl">
          <div className="absolute inset-4 border border-[#F4F3EF]/10" />
          <div className="absolute inset-y-0 left-1/3 w-px bg-[#B89668]/20" />
          <div className="absolute inset-y-0 right-1/3 w-px bg-[#B89668]/20" />
          {Array.from({ length: 18 }).map((_, idx) => (
            <div
              key={idx}
              className="absolute left-2 right-2 h-px bg-[#D5C8B8]/12"
              style={{ top: `${6 + idx * 5}%` }}
            />
          ))}
          <div className="absolute bottom-6 left-6 font-mono text-[10px] tracking-[0.28em] text-[#B89668] uppercase">
            VERTEX TOWER • MODO ESTRUTURAL
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
      <Canvas
        frameloop={tabHidden || paused ? 'demand' : 'always'}
        shadows={quality !== 'low' && viewportMode !== 'mobile'}
        dpr={dpr}
        camera={{ fov: cameraFov, near: 0.1, far: 120, position: [0.5, 2.8, 16.0] }}
        gl={{
          antialias: quality !== 'low',
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault()
          })
        }}
      >
        <SceneController
          scrollState={scrollState}
          quality={quality}
          viewportMode={viewportMode}
          onDowngradeQuality={handleDowngrade}
        />
      </Canvas>
    </div>
  )
}
