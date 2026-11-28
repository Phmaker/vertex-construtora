import React, { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { createArchitecturalTextures } from './proceduralTextures'

export type TourMode = 'planta' | 'walk'

export interface RoomTarget {
  id: string
  label: string
  walkPos: [number, number, number]
  walkYaw: number
  plantaPos: [number, number, number]
  plantaLook: [number, number, number]
}

export const FLOORPLAN_ROOMS: RoomTarget[] = [
  {
    id: 'living',
    label: 'Living 270°',
    walkPos: [0.3, 1.68, -0.4],
    walkYaw: 0.2,
    plantaPos: [8.5, 11.5, 12.5],
    plantaLook: [0, 0.8, 0.2],
  },
  {
    id: 'kitchen',
    label: 'Cozinha Gourmet',
    walkPos: [4.8, 1.68, 0.2],
    walkYaw: 0.85,
    plantaPos: [10.5, 9.5, 7.5],
    plantaLook: [4.8, 1.0, -1.5],
  },
  {
    id: 'terrace',
    label: 'Terraço Panorâmico',
    walkPos: [0.6, 1.68, 3.6],
    walkYaw: Math.PI,
    plantaPos: [5.5, 8.2, 12.2],
    plantaLook: [0.5, 1.0, 3.4],
  },
  {
    id: 'suite',
    label: 'Suíte Master',
    walkPos: [-4.6, 1.68, -0.4],
    walkYaw: -0.75,
    plantaPos: [-9.5, 9.5, 8.2],
    plantaLook: [-4.8, 1.0, -1.8],
  },
]

export interface MoveInput {
  forward: number // -1..1
  strafe: number // -1..1
}

interface PenthouseTour3DProps {
  mode: TourMode
  timeOfDay: number // 6 to 23.5
  activeRoom: RoomTarget
  zoomLevel: number // 0.75..1.35
  moveInput: React.MutableRefObject<MoveInput>
  lowQuality: boolean
}

function clampPlayerPosition(x: number, z: number): [number, number] {
  // Outer residence + terrace bounds
  let nx = THREE.MathUtils.clamp(x, -6.7, 6.7)
  let nz = THREE.MathUtils.clamp(z, -4.1, 4.75)

  // Partition wall between Master Suite (x < -2.4) and Living (x > -2.4) at x = -2.4
  // Portal open for z in [-1.15, 0.55]
  const wallX = -2.4
  if (Math.abs(nx - wallX) < 0.32 && (nz < -1.1 || nz > 0.5)) {
    nx = nx < wallX ? wallX - 0.32 : wallX + 0.32
  }

  // Facade glass wall at z = 2.0 separating interior & terrace
  // Sliding glass opening for x in [-1.15, 2.15]
  const glassZ = 2.0
  if (Math.abs(nz - glassZ) < 0.3 && (nx < -1.1 || nx > 2.1)) {
    nz = nz < glassZ ? glassZ - 0.3 : glassZ + 0.3
  }

  return [nx, nz]
}

interface LightingParams {
  skyTop: THREE.Color
  skyBot: THREE.Color
  sunColor: THREE.Color
  sunIntensity: number
  sunPos: THREE.Vector3
  ambientColor: THREE.Color
  ambientIntensity: number
  interiorPower: number
}

function computeSolarState(hour: number): LightingParams {
  // Map hour (6..23.5) to smooth Day / Golden Hour / Night parameters
  const skyTop = new THREE.Color()
  const skyBot = new THREE.Color()
  const sunColor = new THREE.Color()
  const ambientColor = new THREE.Color()

  let sunIntensity = 0
  let ambientIntensity = 0.45
  let interiorPower = 0.1

  // Sun angle from 6h (east) to 18.5h (west)
  const dayNorm = THREE.MathUtils.clamp((hour - 6) / 12.5, 0, 1)
  const elevation = Math.sin(dayNorm * Math.PI)
  const azimuth = THREE.MathUtils.lerp(-14, 14, dayNorm)
  const sunY = THREE.MathUtils.lerp(1.5, 18, Math.max(0, elevation))
  const sunPos = new THREE.Vector3(azimuth, sunY, 13)

  if (hour < 8.5) {
    // Dawn -> Morning
    const t = THREE.MathUtils.clamp((hour - 6) / 2.5, 0, 1)
    skyTop.lerpColors(new THREE.Color('#1a2744'), new THREE.Color('#4f7cb0'), t)
    skyBot.lerpColors(new THREE.Color('#c47d5a'), new THREE.Color('#c8dae8'), t)
    sunColor.lerpColors(new THREE.Color('#ffb178'), new THREE.Color('#fff5e6'), t)
    sunIntensity = THREE.MathUtils.lerp(1.2, 2.8, t)
    ambientColor.lerpColors(new THREE.Color('#8e9cb8'), new THREE.Color('#d7e2f0'), t)
    ambientIntensity = THREE.MathUtils.lerp(0.55, 0.95, t)
    interiorPower = THREE.MathUtils.lerp(0.65, 0.12, t)
  } else if (hour <= 15.5) {
    // Crisp Bright Daylight
    skyTop.set('#4675ad')
    skyBot.set('#cfe0ee')
    sunColor.set('#fff9ef')
    sunIntensity = 3.2
    ambientColor.set('#dce7f5')
    ambientIntensity = 1.05
    interiorPower = 0.06
  } else if (hour <= 18.75) {
    // Afternoon -> Golden Hour -> Dusk
    const t = (hour - 15.5) / 3.25
    if (t < 0.65) {
      const gt = t / 0.65
      skyTop.lerpColors(new THREE.Color('#4675ad'), new THREE.Color('#1d2a49'), gt)
      skyBot.lerpColors(new THREE.Color('#cfe0ee'), new THREE.Color('#df8752'), gt)
      sunColor.lerpColors(new THREE.Color('#fff9ef'), new THREE.Color('#ff9d54'), gt)
      sunIntensity = THREE.MathUtils.lerp(3.2, 2.5, gt)
      ambientColor.lerpColors(new THREE.Color('#dce7f5'), new THREE.Color('#bfa090'), gt)
      ambientIntensity = THREE.MathUtils.lerp(1.05, 0.68, gt)
      interiorPower = THREE.MathUtils.lerp(0.08, 0.72, gt)
    } else {
      const dt = (t - 0.65) / 0.35
      skyTop.lerpColors(new THREE.Color('#1d2a49'), new THREE.Color('#070b16'), dt)
      skyBot.lerpColors(new THREE.Color('#df8752'), new THREE.Color('#161f33'), dt)
      sunColor.lerpColors(new THREE.Color('#ff9d54'), new THREE.Color('#708ec2'), dt)
      sunIntensity = THREE.MathUtils.lerp(2.5, 0.55, dt)
      ambientColor.lerpColors(new THREE.Color('#bfa090'), new THREE.Color('#5a6f94'), dt)
      ambientIntensity = THREE.MathUtils.lerp(0.68, 0.32, dt)
      interiorPower = THREE.MathUtils.lerp(0.72, 1.45, dt)
    }
  } else {
    // Deep Architectural Night
    skyTop.set('#050812')
    skyBot.set('#121a2b')
    sunColor.set('#7596cc')
    sunIntensity = 0.52
    sunPos.set(-8, 12, 10)
    ambientColor.set('#4c6085')
    ambientIntensity = 0.28
    interiorPower = 1.6
  }

  return {
    skyTop,
    skyBot,
    sunColor,
    sunIntensity,
    sunPos,
    ambientColor,
    ambientIntensity,
    interiorPower,
  }
}

export const PenthouseTour3D: React.FC<PenthouseTour3DProps> = ({
  mode,
  timeOfDay,
  activeRoom,
  zoomLevel,
  moveInput,
  lowQuality,
}) => {
  const { camera, scene, gl } = useThree()
  const orbitRef = useRef<OrbitControlsImpl>(null)
  const sunLightRef = useRef<THREE.DirectionalLight>(null)
  const ambientRef = useRef<THREE.AmbientLight>(null)
  const livingLightRef = useRef<THREE.PointLight>(null)
  const kitchenLightRef = useRef<THREE.PointLight>(null)
  const suiteLightRef = useRef<THREE.PointLight>(null)

  // First-person camera state
  const walkState = useRef({
    pos: new THREE.Vector3(0.3, 1.68, -0.4),
    yaw: 0.2,
    pitch: -0.04,
    velForward: 0,
    velStrafe: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
  })
  const keys = useRef<Record<string, boolean>>({})

  const textures = useMemo(() => createArchitecturalTextures(lowQuality ? 256 : 512), [lowQuality])
  useEffect(() => () => textures.dispose(), [textures])

  // Procedural sky dome shader updated smoothly by timeOfDay
  const skyUniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color('#090f1d') },
      uBot: { value: new THREE.Color('#222e46') },
    }),
    []
  )

  const materials = useMemo(() => {
    const travertine = new THREE.MeshStandardMaterial({
      map: textures.travertineMap,
      color: '#d8cbb8',
      roughness: 0.56,
      metalness: 0.04,
    })
    const concrete = new THREE.MeshStandardMaterial({
      map: textures.concreteMap,
      color: '#2e3239',
      roughness: 0.82,
      metalness: 0.06,
    })
    const plaster = new THREE.MeshStandardMaterial({
      color: '#e5dfd5',
      roughness: 0.88,
      metalness: 0.02,
    })
    const walnut = new THREE.MeshStandardMaterial({
      color: '#463326',
      roughness: 0.52,
      metalness: 0.05,
    })
    const bronze = new THREE.MeshStandardMaterial({
      color: '#b89463',
      roughness: 0.3,
      metalness: 0.86,
    })
    const marble = new THREE.MeshStandardMaterial({
      color: '#1b1d21',
      roughness: 0.22,
      metalness: 0.14,
    })
    const boucle = new THREE.MeshStandardMaterial({
      color: '#ebe4d8',
      roughness: 0.94,
      metalness: 0.01,
    })
    const glass = new THREE.MeshStandardMaterial({
      color: '#8aaac7',
      roughness: 0.08,
      metalness: 0.35,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    })
    const water = new THREE.MeshStandardMaterial({
      color: '#0e1b26',
      roughness: 0.06,
      metalness: 0.65,
    })
    const coveGlow = new THREE.MeshStandardMaterial({
      color: '#ffe8c6',
      emissive: new THREE.Color('#ffb86c'),
      emissiveIntensity: 1.0,
      roughness: 0.3,
    })
    const skylineBody = new THREE.MeshStandardMaterial({
      color: '#12161e',
      roughness: 0.8,
    })
    const skylineWin = new THREE.MeshStandardMaterial({
      map: textures.interiorGlowMap,
      emissiveMap: textures.interiorGlowMap,
      emissive: new THREE.Color('#ffd093'),
      emissiveIntensity: 1.0,
    })
    const artwork = new THREE.MeshStandardMaterial({
      color: '#9b7b56',
      roughness: 0.65,
      metalness: 0.25,
    })
    const bedding = new THREE.MeshStandardMaterial({
      color: '#cfc5b7',
      roughness: 0.92,
    })

    return {
      travertine,
      concrete,
      plaster,
      walnut,
      bronze,
      marble,
      boucle,
      glass,
      water,
      coveGlow,
      skylineBody,
      skylineWin,
      artwork,
      bedding,
    }
  }, [textures])

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose())
    }
  }, [materials])

  // Sync room selection transitions & dynamic FOV between Maquete (42°) and Walk (62°)
  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = mode === 'walk' ? 62 : 42
      camera.updateProjectionMatrix()
    }
    if (mode === 'walk') {
      walkState.current.pos.set(...activeRoom.walkPos)
      walkState.current.yaw = activeRoom.walkYaw
      walkState.current.pitch = -0.04
      camera.position.copy(walkState.current.pos)
    } else {
      camera.position.set(...activeRoom.plantaPos)
      if (orbitRef.current) {
        orbitRef.current.target.set(...activeRoom.plantaLook)
        orbitRef.current.update()
      }
    }
  }, [activeRoom, mode, camera])

  // Apply zoomLevel in Planta 3D mode smoothly without wheel hijacking
  useEffect(() => {
    if (mode !== 'planta' || !orbitRef.current) return
    const target = orbitRef.current.target
    const dir = camera.position.clone().sub(target)
    const baseDist = new THREE.Vector3(...activeRoom.plantaPos)
      .sub(new THREE.Vector3(...activeRoom.plantaLook))
      .length()
    dir.setLength(baseDist / zoomLevel)
    camera.position.copy(target).add(dir)
    orbitRef.current.update()
  }, [zoomLevel, mode, activeRoom, camera])

  // Keyboard (WASD / Arrows) + pointer drag look inside canvas when in walk mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        keys.current[code] = true
        // Prevent arrow keys from scrolling page while walking
        if (mode === 'walk' && code.startsWith('Arrow')) {
          e.preventDefault()
        }
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      keys.current[e.code] = false
    }

    const dom = gl.domElement
    const onPointerDown = (e: PointerEvent) => {
      if (mode !== 'walk') return
      walkState.current.dragging = true
      walkState.current.lastX = e.clientX
      walkState.current.lastY = e.clientY
    }
    const onPointerMove = (e: PointerEvent) => {
      if (mode !== 'walk' || !walkState.current.dragging) return
      const dx = e.clientX - walkState.current.lastX
      const dy = e.clientY - walkState.current.lastY
      walkState.current.lastX = e.clientX
      walkState.current.lastY = e.clientY
      walkState.current.yaw -= dx * 0.0045
      walkState.current.pitch = THREE.MathUtils.clamp(
        walkState.current.pitch - dy * 0.0038,
        -0.75,
        0.75
      )
    }
    const onPointerUp = () => {
      walkState.current.dragging = false
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    dom.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      dom.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
    }
  }, [mode, gl])

  const forwardVec = useMemo(() => new THREE.Vector3(), [])
  const rightVec = useMemo(() => new THREE.Vector3(), [])
  const euler = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), [])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const damp = 1 - Math.exp(-8 * dt)

    // 1. Update Solar & Interior Lighting smoothly
    const solar = computeSolarState(timeOfDay)
    skyUniforms.uTop.value.lerp(solar.skyTop, damp)
    skyUniforms.uBot.value.lerp(solar.skyBot, damp)

    if (scene.fog && scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.lerp(solar.skyBot, damp)
    }

    if (sunLightRef.current) {
      sunLightRef.current.position.lerp(solar.sunPos, damp)
      sunLightRef.current.color.lerp(solar.sunColor, damp)
      sunLightRef.current.intensity = THREE.MathUtils.lerp(
        sunLightRef.current.intensity,
        solar.sunIntensity,
        damp
      )
    }

    if (ambientRef.current) {
      ambientRef.current.color.lerp(solar.ambientColor, damp)
      ambientRef.current.intensity = THREE.MathUtils.lerp(
        ambientRef.current.intensity,
        solar.ambientIntensity,
        damp
      )
    }

    // Artificial interior lights ramp up dramatically from Dusk -> Night
    materials.coveGlow.emissiveIntensity = THREE.MathUtils.lerp(
      materials.coveGlow.emissiveIntensity,
      0.25 + solar.interiorPower * 1.4,
      damp
    )
    materials.skylineWin.emissiveIntensity = THREE.MathUtils.lerp(
      materials.skylineWin.emissiveIntensity,
      solar.interiorPower * 0.95,
      damp
    )

    const ptIntensity = solar.interiorPower * 9.5
    if (livingLightRef.current) {
      livingLightRef.current.intensity = THREE.MathUtils.lerp(
        livingLightRef.current.intensity,
        ptIntensity,
        damp
      )
    }
    if (kitchenLightRef.current) {
      kitchenLightRef.current.intensity = THREE.MathUtils.lerp(
        kitchenLightRef.current.intensity,
        ptIntensity * 0.85,
        damp
      )
    }
    if (suiteLightRef.current) {
      suiteLightRef.current.intensity = THREE.MathUtils.lerp(
        suiteLightRef.current.intensity,
        ptIntensity * 0.75,
        damp
      )
    }

    // 2. First-Person Walkthrough movement & look
    if (mode === 'walk') {
      const ws = walkState.current
      const k = keys.current
      const fInput =
        (k.KeyW || k.ArrowUp ? 1 : 0) -
        (k.KeyS || k.ArrowDown ? 1 : 0) +
        moveInput.current.forward
      const sInput =
        (k.KeyD || k.ArrowRight ? 1 : 0) -
        (k.KeyA || k.ArrowLeft ? 1 : 0) +
        moveInput.current.strafe

      const speed = 3.4
      ws.velForward = THREE.MathUtils.lerp(ws.velForward, THREE.MathUtils.clamp(fInput, -1, 1) * speed, damp)
      ws.velStrafe = THREE.MathUtils.lerp(ws.velStrafe, THREE.MathUtils.clamp(sInput, -1, 1) * speed, damp)

      forwardVec.set(-Math.sin(ws.yaw), 0, -Math.cos(ws.yaw))
      rightVec.set(Math.cos(ws.yaw), 0, -Math.sin(ws.yaw))

      const nextX = ws.pos.x + (forwardVec.x * ws.velForward + rightVec.x * ws.velStrafe) * dt
      const nextZ = ws.pos.z + (forwardVec.z * ws.velForward + rightVec.z * ws.velStrafe) * dt
      const [clampedX, clampedZ] = clampPlayerPosition(nextX, nextZ)
      ws.pos.set(clampedX, 1.68, clampedZ)

      camera.position.lerp(ws.pos, 0.65)
      euler.set(ws.pitch, ws.yaw, 0, 'YXZ')
      camera.quaternion.setFromEuler(euler)
    }
  })

  // Distant city towers surrounding the penthouse for realistic skyline context
  const skylineTowers = useMemo(
    () => [
      { x: -16, z: 22, w: 3.4, h: 14, d: 3.4 },
      { x: -9, z: 26, w: 4.0, h: 19, d: 3.8 },
      { x: -2, z: 24, w: 3.2, h: 12, d: 3.2 },
      { x: 5, z: 28, w: 4.4, h: 22, d: 4.0 },
      { x: 13, z: 23, w: 3.6, h: 15, d: 3.6 },
      { x: 20, z: 27, w: 3.8, h: 17, d: 3.6 },
    ],
    []
  )

  return (
    <>
      <fogExp2 attach="fog" args={['#121a2b', 0.015]} />

      {/* Dynamic Day/Night Atmospheric Sky Dome */}
      <mesh scale={80}>
        <sphereGeometry args={[1, 24, 16]} />
        <shaderMaterial
          side={THREE.BackSide}
          depthWrite={false}
          uniforms={skyUniforms}
          vertexShader={`
            varying vec3 vWorld;
            void main() {
              vec4 wp = modelMatrix * vec4(position, 1.0);
              vWorld = normalize(wp.xyz);
              gl_Position = projectionMatrix * viewMatrix * wp;
            }
          `}
          fragmentShader={`
            uniform vec3 uTop;
            uniform vec3 uBot;
            varying vec3 vWorld;
            void main() {
              float h = clamp(vWorld.y * 1.4 + 0.15, 0.0, 1.0);
              vec3 col = mix(uBot, uTop, pow(h, 0.7));
              gl_FragColor = vec4(col, 1.0);
            }
          `}
        />
      </mesh>

      <ambientLight ref={ambientRef} intensity={0.45} color="#7589ad" />

      <directionalLight
        ref={sunLightRef}
        position={[8, 12, 13]}
        intensity={2.4}
        color="#ffd09b"
        castShadow={!lowQuality}
        shadow-mapSize-width={lowQuality ? 512 : 1024}
        shadow-mapSize-height={lowQuality ? 512 : 1024}
        shadow-camera-near={1}
        shadow-camera-far={45}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-bias={-0.0005}
      />

      {/* Interior Warm Architectural Light Sources (active Dusk -> Night) */}
      <pointLight ref={livingLightRef} position={[0.2, 3.0, -0.8]} color="#ffcb8e" intensity={6} distance={11} decay={2} />
      <pointLight ref={kitchenLightRef} position={[4.8, 2.8, -1.6]} color="#ffc885" intensity={5} distance={9} decay={2} />
      <pointLight ref={suiteLightRef} position={[-4.8, 2.9, -1.5]} color="#ffbf7a" intensity={4.5} distance={9} decay={2} />

      {mode === 'planta' && (
        <OrbitControls
          ref={orbitRef}
          enablePan={false}
          enableZoom={false}
          minPolarAngle={0.25}
          maxPolarAngle={Math.PI * 0.45}
          dampingFactor={0.07}
          enableDamping
        />
      )}

      {/* ================================================================
          PENTHOUSE ARCHITECTURAL STRUCTURE (380 m² RESIDENCE)
      ================================================================ */}
      <group>
        {/* Main Travertine Floor Slab (Interior + Terrace) */}
        <mesh receiveShadow position={[0, -0.15, 0.35]} material={materials.travertine}>
          <boxGeometry args={[14.8, 0.3, 10.3]} />
        </mesh>

        {/* Exterior Structural Concrete Perimeter Base */}
        <mesh position={[0, -0.35, 0.35]} material={materials.concrete}>
          <boxGeometry args={[15.1, 0.14, 10.6]} />
        </mesh>

        {/* Back Concrete Wall (Z = -4.6) */}
        <mesh castShadow receiveShadow position={[0, 1.65, -4.65]} material={materials.concrete}>
          <boxGeometry args={[14.6, 3.3, 0.25]} />
        </mesh>

        {/* Left & Right Perimeter Walls */}
        <mesh castShadow receiveShadow position={[-7.25, 1.65, -1.3]} material={materials.plaster}>
          <boxGeometry args={[0.25, 3.3, 6.7]} />
        </mesh>
        <mesh castShadow receiveShadow position={[7.25, 1.65, -1.3]} material={materials.plaster}>
          <boxGeometry args={[0.25, 3.3, 6.7]} />
        </mesh>

        {/* Architectural Partition Wall between Master Suite & Living (with 1.8m walk-through portal!) */}
        <mesh castShadow receiveShadow position={[-2.4, 1.65, -2.9]} material={materials.plaster}>
          <boxGeometry args={[0.2, 3.3, 3.4]} />
        </mesh>
        <mesh castShadow receiveShadow position={[-2.4, 1.65, 1.3]} material={materials.plaster}>
          <boxGeometry args={[0.2, 3.3, 1.4]} />
        </mesh>
        {/* Doorway Bronze Lintels */}
        <mesh position={[-2.4, 2.95, -0.3]} material={materials.walnut}>
          <boxGeometry args={[0.22, 0.7, 1.85]} />
        </mesh>

        {/* Front Glass Curtain Wall & Bronze Mullions (Z = +2.0) with 3.4m Open Terrace Portal */}
        <mesh position={[-4.2, 1.65, 2.0]} material={materials.glass}>
          <boxGeometry args={[5.8, 3.2, 0.05]} />
        </mesh>
        <mesh position={[4.7, 1.65, 2.0]} material={materials.glass}>
          <boxGeometry args={[4.9, 3.2, 0.05]} />
        </mesh>
        {[-7.0, -5.2, -3.4, -1.3, 2.25, 4.0, 5.6, 7.1].map((mx, idx) => (
          <mesh key={`m-${idx}`} castShadow position={[mx, 1.65, 2.0]} material={materials.bronze}>
            <boxGeometry args={[0.08, 3.3, 0.14]} />
          </mesh>
        ))}

        {/* Ceiling Slab + Warm Architectural Light Coves (hidden in Planta 3D cutaway mode!) */}
        <group visible={mode === 'walk'}>
          <mesh position={[0, 3.38, -1.3]} material={materials.concrete}>
            <boxGeometry args={[14.8, 0.22, 6.9]} />
          </mesh>
          {/* Living Ceiling Cove Light */}
          <mesh position={[0.2, 3.26, -1.2]} material={materials.coveGlow}>
            <boxGeometry args={[4.2, 0.04, 0.12]} />
          </mesh>
          {/* Suite Ceiling Cove Light */}
          <mesh position={[-4.8, 3.26, -2.2]} material={materials.coveGlow}>
            <boxGeometry args={[3.2, 0.04, 0.1]} />
          </mesh>
        </group>

        {/* ================================================================
            FURNITURE & INTERIOR ARCHITECTURE
        ================================================================ */}
        {/* LIVING 270° */}
        <group position={[0.2, 0, -1.2]}>
          {/* Minimalist Wool Area Rug */}
          <mesh receiveShadow position={[0, 0.015, 0.2]} material={materials.bedding}>
            <boxGeometry args={[4.2, 0.025, 3.2]} />
          </mesh>
          {/* Modular Designer Sofa */}
          <mesh castShadow receiveShadow position={[0, 0.22, -1.2]} material={materials.walnut}>
            <boxGeometry args={[3.4, 0.2, 1.05]} />
          </mesh>
          <mesh castShadow receiveShadow position={[0, 0.42, -1.16]} material={materials.boucle}>
            <boxGeometry args={[3.32, 0.22, 0.96]} />
          </mesh>
          <mesh castShadow position={[0, 0.68, -1.56]} material={materials.boucle}>
            <boxGeometry args={[3.32, 0.42, 0.24]} />
          </mesh>
          {/* Chaise Return */}
          <mesh castShadow receiveShadow position={[-1.25, 0.42, -0.35]} material={materials.boucle}>
            <boxGeometry args={[0.92, 0.22, 1.1]} />
          </mesh>
          {/* Round Nero Basalt Coffee Table */}
          <mesh castShadow receiveShadow position={[0.2, 0.21, 0.25]} material={materials.marble}>
            <cylinderGeometry args={[0.72, 0.72, 0.36, 28]} />
          </mesh>
          {/* Gallery Wall Artwork & Warm Linear Accent behind Sofa */}
          <mesh position={[0, 1.75, -3.28]} material={materials.artwork}>
            <boxGeometry args={[2.2, 1.35, 0.05]} />
          </mesh>
          <mesh position={[0, 2.52, -3.28]} material={materials.coveGlow}>
            <boxGeometry args={[2.6, 0.03, 0.05]} />
          </mesh>
          {/* Sculptural Floor Lamp */}
          <mesh position={[1.95, 0.85, -1.35]} material={materials.bronze}>
            <cylinderGeometry args={[0.025, 0.035, 1.7, 10]} />
          </mesh>
          <mesh position={[1.95, 1.65, -1.35]} material={materials.coveGlow}>
            <cylinderGeometry args={[0.18, 0.22, 0.24, 16]} />
          </mesh>
        </group>

        {/* COZINHA GOURMET & JANTAR */}
        <group position={[4.8, 0, -1.5]}>
          {/* Back Walnut Cabinetry */}
          <mesh castShadow receiveShadow position={[0, 1.45, -2.7]} material={materials.walnut}>
            <boxGeometry args={[4.2, 2.9, 0.65]} />
          </mesh>
          {/* Monolithic Nero Marble Island */}
          <mesh castShadow receiveShadow position={[0, 0.48, -0.7]} material={materials.marble}>
            <boxGeometry args={[3.5, 0.94, 1.05]} />
          </mesh>
          {/* Suspended Bronze Linear Pendant */}
          <mesh position={[0, 2.25, -0.7]} material={materials.bronze}>
            <boxGeometry args={[2.8, 0.05, 0.08]} />
          </mesh>
          <mesh position={[0, 2.21, -0.7]} material={materials.coveGlow}>
            <boxGeometry args={[2.65, 0.025, 0.05]} />
          </mesh>
          {/* Dining Table & Minimalist Seating */}
          <mesh castShadow receiveShadow position={[0, 0.39, 1.35]} material={materials.walnut}>
            <boxGeometry args={[2.6, 0.08, 1.1]} />
          </mesh>
          <mesh castShadow position={[-0.9, 0.19, 1.35]} material={materials.bronze}>
            <boxGeometry args={[0.08, 0.38, 0.85]} />
          </mesh>
          <mesh castShadow position={[0.9, 0.19, 1.35]} material={materials.bronze}>
            <boxGeometry args={[0.08, 0.38, 0.85]} />
          </mesh>
        </group>

        {/* SUÍTE MASTER */}
        <group position={[-4.8, 0, -1.8]}>
          {/* Walnut Bed Platform & Headboard */}
          <mesh castShadow receiveShadow position={[0, 0.18, -0.9]} material={materials.walnut}>
            <boxGeometry args={[2.4, 0.34, 2.3]} />
          </mesh>
          <mesh castShadow receiveShadow position={[0, 0.44, -0.85]} material={materials.bedding}>
            <boxGeometry args={[2.1, 0.28, 2.05]} />
          </mesh>
          <mesh castShadow position={[0, 0.85, -2.1]} material={materials.walnut}>
            <boxGeometry args={[3.4, 1.5, 0.12]} />
          </mesh>
          {/* Warm Bedside Sconces */}
          <mesh position={[-1.45, 1.05, -2.0]} material={materials.coveGlow}>
            <boxGeometry args={[0.06, 0.42, 0.06]} />
          </mesh>
          <mesh position={[1.45, 1.05, -2.0]} material={materials.coveGlow}>
            <boxGeometry args={[0.06, 0.42, 0.06]} />
          </mesh>
          {/* Wardrobe Wall */}
          <mesh castShadow receiveShadow position={[-2.15, 1.5, 0.4]} material={materials.walnut}>
            <boxGeometry args={[0.55, 3.0, 3.2]} />
          </mesh>
        </group>

        {/* TERRAÇO PANORÂMICO & ESPELHO D'ÁGUA */}
        <group position={[0, 0, 3.6]}>
          {/* Infinity Reflecting Water Edge */}
          <mesh receiveShadow position={[3.6, 0.03, 0.4]} material={materials.water}>
            <boxGeometry args={[6.2, 0.08, 2.2]} />
          </mesh>
          {/* Architectural Outdoor Loungers */}
          <mesh castShadow receiveShadow position={[-3.2, 0.18, -0.1]} material={materials.boucle}>
            <boxGeometry args={[1.0, 0.3, 1.95]} />
          </mesh>
          <mesh castShadow receiveShadow position={[-1.8, 0.18, -0.1]} material={materials.boucle}>
            <boxGeometry args={[1.0, 0.3, 1.95]} />
          </mesh>
          {/* Warm Terrace Perimeter Light Strip */}
          <mesh position={[0, 0.06, 1.6]} material={materials.coveGlow}>
            <boxGeometry args={[14.2, 0.04, 0.04]} />
          </mesh>
          {/* Glass Safety Balustrade */}
          <mesh position={[0, 0.58, 1.72]} material={materials.glass}>
            <boxGeometry args={[14.4, 1.1, 0.04]} />
          </mesh>
          <mesh position={[0, 1.13, 1.72]} material={materials.bronze}>
            <boxGeometry args={[14.45, 0.03, 0.06]} />
          </mesh>
        </group>

        {/* Distant Skyline Context outside Terrace */}
        {skylineTowers.map((tw, idx) => (
          <group key={`sky-${idx}`} position={[tw.x, tw.h * 0.5 - 6, tw.z]}>
            <mesh material={materials.skylineBody}>
              <boxGeometry args={[tw.w, tw.h, tw.d]} />
            </mesh>
            <mesh material={materials.skylineWin}>
              <boxGeometry args={[tw.w + 0.03, tw.h * 0.85, tw.d + 0.03]} />
            </mesh>
          </group>
        ))}
      </group>
    </>
  )
}
