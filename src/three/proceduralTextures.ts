import * as THREE from 'three'

/**
 * Generates deterministic procedural textures for architectural materials
 * with configurable resolution for low/medium/high GPU tiers.
 */
export interface ArchitecturalTextureSet {
  concreteMap: THREE.CanvasTexture
  concreteBump: THREE.CanvasTexture
  travertineMap: THREE.CanvasTexture
  interiorGlowMap: THREE.CanvasTexture
  dispose: () => void
}

function seededNoise(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123
  return n - Math.floor(n)
}

export function createArchitecturalTextures(size: 256 | 512 = 512): ArchitecturalTextureSet {
  const scale = size / 512

  // 1. Board-formed graphite concrete albedo + bump
  const concreteCanvas = document.createElement('canvas')
  concreteCanvas.width = size
  concreteCanvas.height = size
  const cCtx = concreteCanvas.getContext('2d')!

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bCtx = bumpCanvas.getContext('2d')!

  cCtx.fillStyle = '#25282e'
  cCtx.fillRect(0, 0, size, size)
  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, size, size)

  const plankCount = 16
  const plankH = size / plankCount
  for (let i = 0; i < plankCount; i++) {
    const shade = 34 + Math.floor(seededNoise(i, 1.3) * 14)
    cCtx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 6})`
    cCtx.fillRect(0, i * plankH, size, plankH - 1)

    cCtx.fillStyle = 'rgba(12, 13, 16, 0.55)'
    cCtx.fillRect(0, (i + 1) * plankH - 1.5, size, 1.5)

    const bShade = 110 + Math.floor(seededNoise(i, 4.7) * 35)
    bCtx.fillStyle = `rgb(${bShade}, ${bShade}, ${bShade})`
    bCtx.fillRect(0, i * plankH, size, plankH - 2)
    bCtx.fillStyle = '#383838'
    bCtx.fillRect(0, (i + 1) * plankH - 2, size, 2)
  }

  const speckleCount = size === 256 ? 1200 : 3800
  for (let i = 0; i < speckleCount; i++) {
    const x = seededNoise(i, 0.1) * size
    const y = seededNoise(i, 0.9) * size
    const r = (0.6 + seededNoise(i, 2.4) * 1.3) * scale
    const alpha = 0.03 + seededNoise(i, 5.1) * 0.06
    cCtx.fillStyle =
      seededNoise(i, 3.2) > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 1.6})`
    cCtx.fillRect(x, y, Math.max(1, r), Math.max(1, r))
    bCtx.fillStyle = seededNoise(i, 7.1) > 0.5 ? 'rgba(200,200,200,0.08)' : 'rgba(40,40,40,0.12)'
    bCtx.fillRect(x, y, Math.max(1, r), Math.max(1, r))
  }

  const step = size / 4
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const tx = col * step + step * 0.5
      const ty = row * step + step * 0.5
      cCtx.fillStyle = 'rgba(12, 13, 16, 0.65)'
      cCtx.beginPath()
      cCtx.arc(tx, ty, 3 * scale, 0, Math.PI * 2)
      cCtx.fill()
      bCtx.fillStyle = '#202020'
      bCtx.beginPath()
      bCtx.arc(tx, ty, 3.5 * scale, 0, Math.PI * 2)
      bCtx.fill()
    }
  }

  const concreteMap = new THREE.CanvasTexture(concreteCanvas)
  concreteMap.wrapS = concreteMap.wrapT = THREE.RepeatWrapping
  concreteMap.repeat.set(2, 6)
  concreteMap.colorSpace = THREE.SRGBColorSpace
  concreteMap.anisotropy = size === 512 ? 4 : 2

  const concreteBump = new THREE.CanvasTexture(bumpCanvas)
  concreteBump.wrapS = concreteBump.wrapT = THREE.RepeatWrapping
  concreteBump.repeat.set(2, 6)

  // 2. Warm sand travertine texture
  const travCanvas = document.createElement('canvas')
  travCanvas.width = size
  travCanvas.height = size
  const tCtx = travCanvas.getContext('2d')!
  tCtx.fillStyle = '#c8baa6'
  tCtx.fillRect(0, 0, size, size)

  for (let y = 0; y < size; y += 3) {
    const v = seededNoise(y, 8.3)
    tCtx.fillStyle = v > 0.5 ? 'rgba(235, 224, 208, 0.14)' : 'rgba(140, 124, 104, 0.12)'
    tCtx.fillRect(0, y, size, 2 + v * 2)
  }
  tCtx.strokeStyle = 'rgba(60, 52, 42, 0.25)'
  tCtx.lineWidth = 1
  for (let x = 0; x < size; x += step) {
    tCtx.beginPath()
    tCtx.moveTo(x, 0)
    tCtx.lineTo(x, size)
    tCtx.stroke()
  }

  const travertineMap = new THREE.CanvasTexture(travCanvas)
  travertineMap.wrapS = travertineMap.wrapT = THREE.RepeatWrapping
  travertineMap.repeat.set(3, 1)
  travertineMap.colorSpace = THREE.SRGBColorSpace
  travertineMap.anisotropy = size === 512 ? 4 : 2

  // 3. Warm architectural interior glow map
  const glowW = size
  const glowH = size / 2
  const glowCanvas = document.createElement('canvas')
  glowCanvas.width = glowW
  glowCanvas.height = glowH
  const gCtx = glowCanvas.getContext('2d')!
  gCtx.fillStyle = '#0e1116'
  gCtx.fillRect(0, 0, glowW, glowH)

  const bays = 8
  const bayW = glowW / bays
  for (let b = 0; b < bays; b++) {
    const lit = seededNoise(b, 14.2) > 0.28
    if (lit) {
      const grad = gCtx.createLinearGradient(0, glowH * 0.08, 0, glowH * 0.92)
      const intensity = 0.25 + seededNoise(b, 21.7) * 0.55
      grad.addColorStop(0, `rgba(255, 214, 158, ${intensity * 0.9})`)
      grad.addColorStop(0.35, `rgba(232, 184, 122, ${intensity * 0.45})`)
      grad.addColorStop(1, `rgba(42, 34, 26, ${intensity * 0.2})`)
      gCtx.fillStyle = grad
      gCtx.fillRect(b * bayW + 6 * scale, 18 * scale, bayW - 12 * scale, glowH - 36 * scale)

      gCtx.fillStyle = `rgba(255, 232, 194, ${intensity})`
      gCtx.fillRect(b * bayW + 10 * scale, 22 * scale, bayW - 20 * scale, Math.max(2, 4 * scale))
    }
    gCtx.fillStyle = '#090b0e'
    gCtx.fillRect(b * bayW, 0, Math.max(2, 5 * scale), glowH)
  }

  const interiorGlowMap = new THREE.CanvasTexture(glowCanvas)
  interiorGlowMap.wrapS = THREE.RepeatWrapping
  interiorGlowMap.wrapT = THREE.ClampToEdgeWrapping
  interiorGlowMap.colorSpace = THREE.SRGBColorSpace

  return {
    concreteMap,
    concreteBump,
    travertineMap,
    interiorGlowMap,
    dispose: () => {
      concreteMap.dispose()
      concreteBump.dispose()
      travertineMap.dispose()
      interiorGlowMap.dispose()
    },
  }
}
