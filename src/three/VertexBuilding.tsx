import React, { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { createArchitecturalTextures } from './proceduralTextures'

export type QualityTier = 'low' | 'medium' | 'high'
export type ViewportMode = 'mobile' | 'tablet' | 'notebook' | 'desktop'

export interface ScrollState {
  progress: number
  velocity: number
}

interface VertexBuildingProps {
  scrollState: React.MutableRefObject<ScrollState>
  quality: QualityTier
  viewportMode: ViewportMode
}

const TOTAL_FLOORS = 30
const FLOOR_HEIGHT = 0.46
const SKY_GARDEN_FLOOR = 17

export const VertexBuilding: React.FC<VertexBuildingProps> = ({
  scrollState,
  quality,
  viewportMode,
}) => {
  const buildingGroupRef = useRef<THREE.Group>(null)
  const auraLightRef = useRef<THREE.PointLight>(null)

  const isLow = quality === 'low'
  const isHigh = quality === 'high'
  const isMobile = viewportMode === 'mobile'

  const textures = useMemo(() => createArchitecturalTextures(isHigh ? 512 : 256), [isHigh])

  useEffect(() => {
    return () => {
      textures.dispose()
    }
  }, [textures])

  // Single shared unit box geometry for all instanced architectural components
  const unitBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), [])
  useEffect(() => {
    return () => unitBox.dispose()
  }, [unitBox])

  // Tier-adaptive PBR materials: avoid expensive MeshPhysicalMaterial clearcoat on low/medium GPUs
  const materials = useMemo(() => {
    const concrete = new THREE.MeshStandardMaterial({
      map: textures.concreteMap,
      bumpMap: isLow ? null : textures.concreteBump,
      bumpScale: isLow ? 0 : 0.025,
      color: new THREE.Color('#2c3037'),
      roughness: 0.82,
      metalness: 0.08,
    })

    const travertine = new THREE.MeshStandardMaterial({
      map: textures.travertineMap,
      color: new THREE.Color('#d7cbb9'),
      roughness: 0.62,
      metalness: 0.04,
    })

    const bronze = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#b69262'),
      roughness: 0.34,
      metalness: 0.86,
    })

    const darkSteel = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#14171c'),
      roughness: 0.42,
      metalness: 0.72,
    })

    const glass = isHigh
      ? new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#1b2634'),
          roughness: 0.08,
          metalness: 0.15,
          reflectivity: 0.95,
          clearcoat: 1.0,
          clearcoatRoughness: 0.06,
          transparent: true,
          opacity: 0.78,
        })
      : new THREE.MeshStandardMaterial({
          color: new THREE.Color('#1d2a3a'),
          roughness: 0.12,
          metalness: 0.6,
          envMapIntensity: 1.4,
          transparent: true,
          opacity: 0.8,
        })

    const interiorGlow = new THREE.MeshStandardMaterial({
      map: textures.interiorGlowMap,
      emissiveMap: textures.interiorGlowMap,
      emissive: new THREE.Color('#ffcf91'),
      emissiveIntensity: 1.15,
      roughness: 0.85,
    })

    const warmStrip = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ffe2b8'),
      emissive: new THREE.Color('#ffb86b'),
      emissiveIntensity: 1.85,
      roughness: 0.3,
    })

    const water = isHigh
      ? new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#090d12'),
          roughness: 0.04,
          metalness: 0.25,
          clearcoat: 1.0,
          clearcoatRoughness: 0.03,
        })
      : new THREE.MeshStandardMaterial({
          color: new THREE.Color('#090d12'),
          roughness: 0.08,
          metalness: 0.75,
          envMapIntensity: 1.5,
        })

    const foliage = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#2b3b2c'),
      roughness: 0.9,
      metalness: 0.02,
    })

    return {
      concrete,
      travertine,
      bronze,
      darkSteel,
      glass,
      interiorGlow,
      warmStrip,
      water,
      foliage,
    }
  }, [textures, isLow, isHigh])

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose())
    }
  }, [materials])

  // Compute staggered floor parameters
  const { regularFloors, skyGarden } = useMemo(() => {
    const step = isLow ? 2 : 1
    const regular: Array<{
      index: number
      y: number
      w: number
      d: number
      offsetX: number
      offsetZ: number
      balconyExtraW: number
      balconyExtraD: number
    }> = []
    let sky: {
      y: number
      w: number
      d: number
      offsetX: number
      offsetZ: number
    } = { y: 1.35 + SKY_GARDEN_FLOOR * FLOOR_HEIGHT, w: 3.9, d: 3.2, offsetX: 0.1, offsetZ: 0.1 }

    for (let i = 0; i < TOTAL_FLOORS; i += step) {
      const t = i / TOTAL_FLOORS
      const taper = 1 - Math.pow(t, 1.35) * 0.28
      const baseW = 4.6 * taper
      const baseD = 3.8 * taper

      const cluster = Math.floor(i / 4)
      const shiftSign = cluster % 2 === 0 ? 1 : -1
      const offsetX = shiftSign * 0.14 * (1 - t * 0.4)
      const offsetZ = (cluster % 3 === 0 ? 0.12 : -0.08) * (1 - t * 0.3)

      const isSkyGarden = i === SKY_GARDEN_FLOOR || (isLow && i === SKY_GARDEN_FLOOR - 1)
      if (isSkyGarden) {
        sky = { y: 1.35 + i * FLOOR_HEIGHT, w: baseW, d: baseD, offsetX, offsetZ }
        continue
      }

      regular.push({
        index: i,
        y: 1.35 + i * FLOOR_HEIGHT,
        w: baseW,
        d: baseD,
        offsetX,
        offsetZ,
        balconyExtraW: i % 2 === 0 ? 0.46 : 0.22,
        balconyExtraD: i % 3 === 0 ? 0.42 : 0.2,
      })
    }
    return { regularFloors: regular, skyGarden: sky }
  }, [isLow])

  // InstancedMesh refs — reduces ~190 individual draw calls down to 6 batched draw calls!
  const slabsRef = useRef<THREE.InstancedMesh>(null)
  const trimsRef = useRef<THREE.InstancedMesh>(null)
  const glassRef = useRef<THREE.InstancedMesh>(null)
  const interiorRef = useRef<THREE.InstancedMesh>(null)
  const stripsRef = useRef<THREE.InstancedMesh>(null)
  const mullionsRef = useRef<THREE.InstancedMesh>(null)
  const balustradesRef = useRef<THREE.InstancedMesh>(null)

  const floorCount = regularFloors.length
  const stripCount = useMemo(() => regularFloors.filter((f) => f.index % 3 === 0).length, [regularFloors])
  const perSideFront = isLow ? 2 : isHigh ? 4 : 3
  const perSideSide = isLow ? 1 : isHigh ? 3 : 2
  const mullionsPerFloor = perSideFront * 2 + perSideSide * 2
  const maxMullions = floorCount * mullionsPerFloor

  useEffect(() => {
    const dummy = new THREE.Object3D()
    const slabH = isLow ? 0.14 : 0.09
    const floorSpan = isLow ? FLOOR_HEIGHT * 1.9 : FLOOR_HEIGHT - 0.09
    const mullionH = isLow ? FLOOR_HEIGHT * 1.85 : FLOOR_HEIGHT * 0.88

    let stripIdx = 0
    let mulIdx = 0

    regularFloors.forEach((f, i) => {
      // 1. Travertine cantilevered slab
      if (slabsRef.current) {
        dummy.position.set(f.offsetX, f.y, f.offsetZ)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(f.w + f.balconyExtraW, slabH, f.d + f.balconyExtraD)
        dummy.updateMatrix()
        slabsRef.current.setMatrixAt(i, dummy.matrix)
      }

      // 2. Bronze fascia trim
      if (trimsRef.current) {
        dummy.position.set(f.offsetX, f.y - 0.02, f.offsetZ)
        dummy.scale.set(f.w + f.balconyExtraW + 0.03, 0.035, f.d + f.balconyExtraD + 0.03)
        dummy.updateMatrix()
        trimsRef.current.setMatrixAt(i, dummy.matrix)
      }

      // 3. Glass curtain wall
      if (glassRef.current) {
        dummy.position.set(f.offsetX, f.y + floorSpan * 0.5 + 0.04, f.offsetZ)
        dummy.scale.set(f.w, floorSpan, f.d)
        dummy.updateMatrix()
        glassRef.current.setMatrixAt(i, dummy.matrix)
      }

      // 4. Interior lit core
      if (interiorRef.current) {
        dummy.position.set(f.offsetX, f.y + floorSpan * 0.5 + 0.04, f.offsetZ)
        dummy.scale.set(f.w - 0.16, floorSpan - 0.08, f.d - 0.16)
        dummy.updateMatrix()
        interiorRef.current.setMatrixAt(i, dummy.matrix)
      }

      // 5. Warm architectural soffit strip every 3 floors
      if (stripsRef.current && f.index % 3 === 0 && stripIdx < stripCount) {
        dummy.position.set(f.offsetX, f.y - 0.045, f.offsetZ + (f.d + f.balconyExtraD) * 0.46)
        dummy.scale.set(f.w * 0.85, 0.015, 0.03)
        dummy.updateMatrix()
        stripsRef.current.setMatrixAt(stripIdx++, dummy.matrix)
      }

      // 6. Glass balustrade (high tier)
      if (balustradesRef.current && isHigh) {
        dummy.position.set(f.offsetX, f.y + 0.12, f.offsetZ + (f.d + f.balconyExtraD) * 0.5 - 0.02)
        dummy.scale.set(f.w + f.balconyExtraW - 0.06, 0.14, 0.02)
        dummy.updateMatrix()
        balustradesRef.current.setMatrixAt(i, dummy.matrix)
      }

      // 7. Vertical bronze mullions
      if (mullionsRef.current) {
        for (let s = 0; s < perSideFront; s++) {
          const frac = (s + 0.5) / perSideFront - 0.5
          const mx = f.offsetX + frac * (f.w - 0.3)

          dummy.position.set(mx, f.y + mullionH * 0.5, f.offsetZ + f.d * 0.5 + 0.02)
          dummy.scale.set(0.035, mullionH, 0.06)
          dummy.updateMatrix()
          if (mulIdx < maxMullions) mullionsRef.current.setMatrixAt(mulIdx++, dummy.matrix)

          dummy.position.set(mx, f.y + mullionH * 0.5, f.offsetZ - f.d * 0.5 - 0.02)
          dummy.updateMatrix()
          if (mulIdx < maxMullions) mullionsRef.current.setMatrixAt(mulIdx++, dummy.matrix)
        }

        for (let s = 0; s < perSideSide; s++) {
          const frac = (s + 0.5) / perSideSide - 0.5
          const mz = f.offsetZ + frac * (f.d - 0.3)

          dummy.position.set(f.offsetX + f.w * 0.5 + 0.02, f.y + mullionH * 0.5, mz)
          dummy.scale.set(0.06, mullionH, 0.035)
          dummy.updateMatrix()
          if (mulIdx < maxMullions) mullionsRef.current.setMatrixAt(mulIdx++, dummy.matrix)

          dummy.position.set(f.offsetX - f.w * 0.5 - 0.02, f.y + mullionH * 0.5, mz)
          dummy.updateMatrix()
          if (mulIdx < maxMullions) mullionsRef.current.setMatrixAt(mulIdx++, dummy.matrix)
        }
      }
    })

    ;[slabsRef, trimsRef, glassRef, interiorRef, stripsRef, mullionsRef, balustradesRef].forEach((ref) => {
      if (ref.current) ref.current.instanceMatrix.needsUpdate = true
    })
  }, [regularFloors, isLow, isHigh, stripCount, perSideFront, perSideSide, maxMullions])

  const totalTowerHeight = 1.35 + TOTAL_FLOORS * FLOOR_HEIGHT

  // Scale & initial X adapted per viewport breakpoint
  const towerScale =
    viewportMode === 'mobile'
      ? 0.78
      : viewportMode === 'tablet'
      ? 0.86
      : viewportMode === 'notebook'
      ? 0.92
      : 1.0

  // Scroll-synchronized rotation, descent, and horizontal composition
  useFrame((state, delta) => {
    const g = buildingGroupRef.current
    if (!g) return

    const p = THREE.MathUtils.clamp(scrollState.current.progress, 0, 1)
    const time = state.clock.elapsedTime
    const damp = 1 - Math.exp(-6.5 * Math.min(delta, 0.05))

    const targetRotY = -0.45 + p * Math.PI * 3.1 + Math.sin(time * 0.25) * 0.03
    const targetRotX =
      p < 0.25
        ? THREE.MathUtils.lerp(0.04, 0.11, p / 0.25)
        : p < 0.7
        ? THREE.MathUtils.lerp(0.11, -0.04, (p - 0.25) / 0.45)
        : THREE.MathUtils.lerp(-0.04, 0.06, (p - 0.7) / 0.3)

    const startY = isMobile ? -4.2 : viewportMode === 'tablet' ? -4.5 : -5.0
    const endY = isMobile ? -10.2 : viewportMode === 'tablet' ? -10.5 : -10.8
    const targetY =
      THREE.MathUtils.lerp(startY, endY, Math.pow(p, 0.92)) + Math.sin(time * 0.5) * 0.035

    let targetX = 0
    if (viewportMode === 'mobile') {
      targetX = Math.sin(p * Math.PI * 2) * 0.25
    } else if (viewportMode === 'tablet') {
      targetX = Math.cos(p * Math.PI * 2.2) * 0.75
    } else {
      const amp = viewportMode === 'notebook' ? 0.85 : 1.0
      if (p < 0.18) {
        targetX = THREE.MathUtils.lerp(1.75, 1.4, p / 0.18) * amp
      } else if (p < 0.38) {
        targetX = THREE.MathUtils.lerp(1.4, -1.55, (p - 0.18) / 0.2) * amp
      } else if (p < 0.62) {
        targetX = THREE.MathUtils.lerp(-1.55, 1.5, (p - 0.38) / 0.24) * amp
      } else if (p < 0.84) {
        targetX = THREE.MathUtils.lerp(1.5, -1.2, (p - 0.62) / 0.22) * amp
      } else {
        targetX = THREE.MathUtils.lerp(-1.2, 1.35, (p - 0.84) / 0.16) * amp
      }
    }

    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, targetRotY, damp)
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, targetRotX, damp)
    g.position.y = THREE.MathUtils.lerp(g.position.y, targetY, damp)
    g.position.x = THREE.MathUtils.lerp(g.position.x, targetX, damp)

    if (auraLightRef.current) {
      auraLightRef.current.intensity = 3.0 + Math.sin(time * 0.8) * 0.35
    }
  })

  const initialX =
    viewportMode === 'mobile'
      ? 0
      : viewportMode === 'tablet'
      ? 0.75
      : viewportMode === 'notebook'
      ? 1.48
      : 1.75

  return (
    <group
      ref={buildingGroupRef}
      position={[initialX, isMobile ? -4.2 : -5.0, 0]}
      rotation={[0.04, -0.45, 0]}
      scale={towerScale}
    >
      {/* MONUMENTAL BASE PLAZA & REFLECTING BASIN */}
      <group position={[0, 0, 0]}>
        <mesh receiveShadow={!isLow} position={[0, -0.25, 0]} material={materials.darkSteel}>
          <boxGeometry args={[10.5, 0.5, 9.5]} />
        </mesh>
        <mesh receiveShadow={!isLow} position={[0, 0.02, 0]} material={materials.water}>
          <boxGeometry args={[9.4, 0.06, 8.4]} />
        </mesh>
        <mesh castShadow={!isLow} receiveShadow={!isLow} position={[0, 0.28, 0]} material={materials.travertine}>
          <boxGeometry args={[6.8, 0.48, 5.8]} />
        </mesh>
        <mesh position={[0, 0.92, 0]} material={materials.glass}>
          <boxGeometry args={[5.5, 0.92, 4.6]} />
        </mesh>
        <mesh position={[0, 0.92, 0]} material={materials.interiorGlow}>
          <boxGeometry args={[4.9, 0.82, 4.0]} />
        </mesh>
        <mesh castShadow={!isLow} position={[0, 1.38, 0.7]} material={materials.concrete}>
          <boxGeometry args={[6.1, 0.14, 5.2]} />
        </mesh>
        <mesh position={[0, 1.32, 3.31]} material={materials.warmStrip}>
          <boxGeometry args={[5.6, 0.03, 0.04]} />
        </mesh>

        {[-2.4, -1.2, 1.2, 2.4].map((cx, i) => (
          <mesh key={`col-f-${i}`} position={[cx, 0.92, 2.45]} material={materials.concrete}>
            <boxGeometry args={[0.18, 0.95, 0.24]} />
          </mesh>
        ))}

        {!isLow && (
          <>
            <group position={[-3.6, 0.25, 2.6]}>
              <mesh position={[0, 0.35, 0]} material={materials.darkSteel}>
                <cylinderGeometry args={[0.04, 0.07, 0.7, 6]} />
              </mesh>
              <mesh position={[0, 0.8, 0]} material={materials.foliage}>
                <dodecahedronGeometry args={[0.45, 0]} />
              </mesh>
            </group>
            <group position={[3.6, 0.25, -2.2]}>
              <mesh position={[0, 0.35, 0]} material={materials.darkSteel}>
                <cylinderGeometry args={[0.04, 0.07, 0.7, 6]} />
              </mesh>
              <mesh position={[0, 0.85, 0]} material={materials.foliage}>
                <dodecahedronGeometry args={[0.5, 0]} />
              </mesh>
            </group>
          </>
        )}
      </group>

      {/* CENTRAL OFFSET CONCRETE STRUCTURAL CORE & EXOSKELETON FINS */}
      <mesh
        castShadow={!isLow}
        receiveShadow={!isLow}
        position={[-0.35, totalTowerHeight * 0.5 + 0.65, -0.25]}
        material={materials.concrete}
      >
        <boxGeometry args={[2.1, totalTowerHeight - 0.8, 1.9]} />
      </mesh>
      <mesh
        castShadow={!isLow}
        receiveShadow={!isLow}
        position={[-2.28, totalTowerHeight * 0.5 + 0.65, 0.4]}
        material={materials.concrete}
      >
        <boxGeometry args={[0.24, totalTowerHeight - 0.5, 2.2]} />
      </mesh>
      <mesh
        castShadow={!isLow}
        receiveShadow={!isLow}
        position={[2.15, totalTowerHeight * 0.44 + 0.65, -0.8]}
        material={materials.concrete}
      >
        <boxGeometry args={[0.22, totalTowerHeight * 0.84, 1.8]} />
      </mesh>
      <mesh position={[1.9, totalTowerHeight * 0.5 + 0.7, 1.82]} material={materials.bronze}>
        <boxGeometry args={[0.08, totalTowerHeight - 0.4, 0.14]} />
      </mesh>

      {/* SKY GARDEN DOUBLE-HEIGHT TERRACE */}
      <group position={[skyGarden.offsetX, skyGarden.y, skyGarden.offsetZ]}>
        <mesh castShadow={!isLow} receiveShadow={!isLow} material={materials.travertine}>
          <boxGeometry args={[skyGarden.w + 0.85, 0.14, skyGarden.d + 0.85]} />
        </mesh>
        <mesh position={[0, 0.35, 0]} material={materials.warmStrip}>
          <boxGeometry args={[skyGarden.w * 0.6, 0.04, skyGarden.d * 0.6]} />
        </mesh>
        <mesh position={[0, 0.28, 0]} material={materials.interiorGlow}>
          <boxGeometry args={[skyGarden.w * 0.58, 0.52, skyGarden.d * 0.58]} />
        </mesh>
        <mesh position={[skyGarden.w * 0.42, 0.24, skyGarden.d * 0.35]} material={materials.foliage}>
          <boxGeometry args={[0.65, 0.32, 0.75]} />
        </mesh>
        <mesh position={[-skyGarden.w * 0.42, 0.24, -skyGarden.d * 0.32]} material={materials.foliage}>
          <boxGeometry args={[0.7, 0.32, 0.7]} />
        </mesh>
      </group>

      {/* INSTANCED BATCHES FOR ALL REGULAR FLOORS */}
      <instancedMesh
        ref={slabsRef}
        args={[unitBox, materials.travertine, floorCount]}
        castShadow={!isLow}
        receiveShadow={!isLow}
      />
      <instancedMesh ref={trimsRef} args={[unitBox, materials.bronze, floorCount]} />
      <instancedMesh ref={interiorRef} args={[unitBox, materials.interiorGlow, floorCount]} />
      <instancedMesh ref={glassRef} args={[unitBox, materials.glass, floorCount]} />
      <instancedMesh ref={stripsRef} args={[unitBox, materials.warmStrip, stripCount]} />
      <instancedMesh ref={mullionsRef} args={[unitBox, materials.bronze, maxMullions]} />
      {isHigh && (
        <instancedMesh ref={balustradesRef} args={[unitBox, materials.glass, floorCount]} />
      )}

      {/* SCULPTURAL ROOFTOP CROWN */}
      <group position={[0, totalTowerHeight + 0.25, 0]}>
        <mesh castShadow={!isLow} position={[0, 0.15, 0]} material={materials.concrete}>
          <boxGeometry args={[3.4, 0.28, 2.8]} />
        </mesh>
        <mesh position={[0.15, 0.72, 0]} rotation={[0, 0, -0.06]} material={materials.darkSteel}>
          <boxGeometry args={[3.6, 0.16, 2.9]} />
        </mesh>
        <mesh position={[0.15, 0.82, 0]} rotation={[0, 0, -0.06]} material={materials.bronze}>
          <boxGeometry args={[3.64, 0.04, 2.94]} />
        </mesh>
        <mesh position={[0.15, 0.63, 1.44]} rotation={[0, 0, -0.06]} material={materials.warmStrip}>
          <boxGeometry args={[3.3, 0.03, 0.04]} />
        </mesh>
        <mesh position={[-1.4, 0.65, -0.4]} material={materials.concrete}>
          <boxGeometry args={[0.22, 1.35, 1.6]} />
        </mesh>
      </group>

      {isHigh && (
        <pointLight
          ref={auraLightRef}
          position={[2.5, 4.5, 3.5]}
          color="#ffcf96"
          intensity={3.0}
          distance={14}
          decay={2}
        />
      )}
    </group>
  )
}
