import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Canvas } from '@react-three/fiber'
import {
  FLOORPLAN_ROOMS,
  PenthouseTour3D,
  type MoveInput,
  type RoomTarget,
  type TourMode,
} from '../three/PenthouseTour3D'

interface FloorPlanExperienceProps {
  onVisibilityChange?: (inView: boolean) => void
}

function formatHour(hour: number): string {
  const h = Math.floor(hour)
  const m = Math.round((hour - h) * 60)
  return `${String(h).padStart(2, '0')}:${String(m === 60 ? 0 : m).padStart(2, '0')}`
}

function getTimeLabel(hour: number): string {
  if (hour < 8.5) return 'Amanhecer'
  if (hour <= 15.5) return 'Pleno Dia'
  if (hour <= 18.75) return 'Golden Hour'
  return 'Noturno'
}

export const FloorPlanExperience: React.FC<FloorPlanExperienceProps> = ({
  onVisibilityChange,
}) => {
  const sectionRef = useRef<HTMLDivElement>(null)
  const [shouldMountCanvas, setShouldMountCanvas] = useState(false)
  const [isVisible, setIsVisible] = useState(false)

  const [mode, setMode] = useState<TourMode>('planta')
  const [timeOfDay, setTimeOfDay] = useState<number>(17.6) // Start at dramatic Golden Hour
  const [autoCycle, setAutoCycle] = useState(false)
  const [activeRoom, setActiveRoom] = useState<RoomTarget>(FLOORPLAN_ROOMS[0])
  const [zoomLevel, setZoomLevel] = useState(1.0)
  const [lowQuality, setLowQuality] = useState(false)

  const moveInput = useRef<MoveInput>({ forward: 0, strafe: 0 })

  // Progressive lazy mount + pause background hero canvas when walkthrough is visible
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return

    const cores = navigator.hardwareConcurrency || 4
    const mobile = window.innerWidth < 768
    setLowQuality(mobile || cores <= 4)

    const mountObs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldMountCanvas(true)
        }
      },
      { rootMargin: '500px 0px' }
    )

    const activeObs = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting
        setIsVisible(visible)
        onVisibilityChange?.(visible)
      },
      { threshold: 0.15 }
    )

    mountObs.observe(el)
    activeObs.observe(el)

    return () => {
      mountObs.disconnect()
      activeObs.disconnect()
      onVisibilityChange?.(false)
    }
  }, [onVisibilityChange])

  // Optional automatic Day -> Golden Hour -> Night solar cycle
  useEffect(() => {
    if (!autoCycle) return
    let raf = 0
    let last = performance.now()

    const step = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      setTimeOfDay((prev) => {
        const next = prev + dt * 1.45
        return next > 23.2 ? 6.5 : next
      })
      raf = requestAnimationFrame(step)
    }

    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [autoCycle])

  const setMove = (forward: number, strafe: number) => {
    moveInput.current.forward = forward
    moveInput.current.strafe = strafe
  }

  return (
    <div ref={sectionRef} className="w-full">
      {/* Top Interactive Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 border border-[#F4F3EF]/12 bg-[#111317] p-4 sm:p-5">
        {/* Mode Switcher: Planta 3D vs Caminhar por Dentro */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setMode('planta')}
            className={`px-4 py-2.5 font-mono text-[10px] sm:text-[11px] tracking-[0.2em] uppercase transition-colors border ${
              mode === 'planta'
                ? 'bg-[#B89668] text-[#0B0C0E] border-[#B89668] font-semibold'
                : 'bg-transparent text-[#F4F3EF]/80 border-[#F4F3EF]/18 hover:border-[#B89668]'
            }`}
            data-cursor="PLANTA"
          >
            Planta 3D (Maquete)
          </button>

          <button
            type="button"
            onClick={() => setMode('walk')}
            className={`px-4 py-2.5 font-mono text-[10px] sm:text-[11px] tracking-[0.2em] uppercase transition-colors border ${
              mode === 'walk'
                ? 'bg-[#B89668] text-[#0B0C0E] border-[#B89668] font-semibold'
                : 'bg-transparent text-[#F4F3EF]/80 border-[#F4F3EF]/18 hover:border-[#B89668]'
            }`}
            data-cursor="CAMINHAR"
          >
            Caminhar por Dentro (1ª Pessoa)
          </button>
        </div>

        {/* Day / Golden Hour / Night Solar Simulator */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          <div className="flex items-center gap-1.5">
            {[
              { label: 'Dia', hour: 12.5 },
              { label: 'Entardecer', hour: 17.6 },
              { label: 'Noite', hour: 22.0 },
            ].map((preset) => {
              const active = Math.abs(timeOfDay - preset.hour) < 1.2
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setAutoCycle(false)
                    setTimeOfDay(preset.hour)
                  }}
                  className={`px-3 py-1.5 font-mono text-[10px] tracking-[0.18em] uppercase border transition-colors ${
                    active
                      ? 'border-[#B89668] text-[#B89668] bg-[#B89668]/10'
                      : 'border-[#F4F3EF]/15 text-[#9C9FA6] hover:text-[#F4F3EF]'
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}

            <button
              type="button"
              onClick={() => setAutoCycle((p) => !p)}
              className={`px-3 py-1.5 font-mono text-[10px] tracking-[0.18em] uppercase border transition-colors ${
                autoCycle
                  ? 'border-[#B89668] bg-[#B89668] text-[#0B0C0E] font-semibold'
                  : 'border-[#F4F3EF]/15 text-[#9C9FA6] hover:text-[#F4F3EF]'
              }`}
              title="Alternar ciclo automático Dia e Noite"
            >
              {autoCycle ? '❚❚ Ciclo' : '▶ Ciclo Solar'}
            </button>
          </div>

          <div className="flex items-center gap-3 min-w-[200px] flex-1 sm:flex-initial">
            <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#B89668] whitespace-nowrap">
              {formatHour(timeOfDay)} • {getTimeLabel(timeOfDay)}
            </span>
            <input
              type="range"
              min={6.5}
              max={23.2}
              step={0.1}
              value={timeOfDay}
              onChange={(e) => {
                setAutoCycle(false)
                setTimeOfDay(Number(e.target.value))
              }}
              aria-label="Simulador de horário solar Dia e Noite"
              className="w-full sm:w-28 accent-[#B89668] cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Main Interactive 3D Viewport */}
      <div className="relative w-full h-[460px] sm:h-[540px] lg:h-[620px] border-x border-b border-[#F4F3EF]/12 bg-[#090B0E] overflow-hidden">
        {shouldMountCanvas ? (
          <Canvas
            frameloop={isVisible ? 'always' : 'demand'}
            shadows={!lowQuality}
            dpr={lowQuality ? [1, 1.2] : [1, 1.6]}
            camera={{
              fov: mode === 'walk' ? 62 : 42,
              near: 0.1,
              far: 120,
              position: activeRoom.plantaPos,
            }}
            gl={{
              antialias: !lowQuality,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.12,
            }}
          >
            <PenthouseTour3D
              mode={mode}
              timeOfDay={timeOfDay}
              activeRoom={activeRoom}
              zoomLevel={zoomLevel}
              moveInput={moveInput}
              lowQuality={lowQuality}
            />
          </Canvas>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-3">
            <span className="w-8 h-px bg-[#B89668] animate-pulse" />
            <span className="font-mono text-[10px] tracking-[0.28em] uppercase text-[#7B7E85]">
              Carregando Maquete 3D...
            </span>
          </div>
        )}

        {/* Top-left Mode Status Badge */}
        <div className="pointer-events-none absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
          <div className="bg-[#0B0C0E]/82 border border-[#F4F3EF]/12 px-3.5 py-2 font-mono text-[9px] sm:text-[10px] tracking-[0.2em] uppercase text-[#F4F3EF]/90">
            {mode === 'planta'
              ? 'Planta 3D • Arraste para orbitar • Clique nos ambientes'
              : '1ª Pessoa • WASD / Setas ou botões abaixo para caminhar • Arraste para olhar'}
          </div>

          {mode === 'planta' && (
            <div className="pointer-events-auto flex items-center gap-1 bg-[#0B0C0E]/85 border border-[#F4F3EF]/15 p-1">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
                className="w-7 h-7 font-mono text-sm text-[#F4F3EF] hover:text-[#B89668]"
                aria-label="Afastar zoom da planta 3D"
              >
                −
              </button>
              <span className="font-mono text-[9px] text-[#8A8E96] px-1.5">ZOOM</span>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(1.4, Number((z + 0.15).toFixed(2))))}
                className="w-7 h-7 font-mono text-sm text-[#F4F3EF] hover:text-[#B89668]"
                aria-label="Aproximar zoom da planta 3D"
              >
                +
              </button>
            </div>
          )}
        </div>

        {/* Bottom-right On-screen Walk Pad (works seamlessly on Mobile Touch + Desktop click!) */}
        {mode === 'walk' && (
          <div
            className="absolute bottom-4 right-4 grid grid-cols-3 gap-1.5 bg-[#0B0C0E]/82 border border-[#F4F3EF]/15 p-2 select-none"
            aria-label="Controles de caminhada em primeira pessoa"
          >
            <div />
            <button
              type="button"
              onPointerDown={() => setMove(1, 0)}
              onPointerUp={() => setMove(0, 0)}
              onPointerLeave={() => setMove(0, 0)}
              className="w-9 h-9 bg-[#1A1D24] active:bg-[#B89668] active:text-[#0B0C0E] text-[#F4F3EF] font-mono text-xs border border-[#F4F3EF]/10"
              aria-label="Andar para frente"
            >
              ↑
            </button>
            <div />
            <button
              type="button"
              onPointerDown={() => setMove(0, -1)}
              onPointerUp={() => setMove(0, 0)}
              onPointerLeave={() => setMove(0, 0)}
              className="w-9 h-9 bg-[#1A1D24] active:bg-[#B89668] active:text-[#0B0C0E] text-[#F4F3EF] font-mono text-xs border border-[#F4F3EF]/10"
              aria-label="Andar para esquerda"
            >
              ←
            </button>
            <button
              type="button"
              onPointerDown={() => setMove(-1, 0)}
              onPointerUp={() => setMove(0, 0)}
              onPointerLeave={() => setMove(0, 0)}
              className="w-9 h-9 bg-[#1A1D24] active:bg-[#B89668] active:text-[#0B0C0E] text-[#F4F3EF] font-mono text-xs border border-[#F4F3EF]/10"
              aria-label="Andar para trás"
            >
              ↓
            </button>
            <button
              type="button"
              onPointerDown={() => setMove(0, 1)}
              onPointerUp={() => setMove(0, 0)}
              onPointerLeave={() => setMove(0, 0)}
              className="w-9 h-9 bg-[#1A1D24] active:bg-[#B89668] active:text-[#0B0C0E] text-[#F4F3EF] font-mono text-xs border border-[#F4F3EF]/10"
              aria-label="Andar para direita"
            >
              →
            </button>
          </div>
        )}

        {/* Desktop bottom-left Quick Room Teleport Pills */}
        <div className="hidden sm:flex absolute bottom-4 left-4 flex-wrap gap-2 max-w-[calc(100%-175px)]">
          {FLOORPLAN_ROOMS.map((room) => {
            const isSelected = activeRoom.id === room.id
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => setActiveRoom(room)}
                className={`px-3 py-1.5 font-mono text-[10px] tracking-[0.18em] uppercase border transition-colors ${
                  isSelected
                    ? 'bg-[#F4F3EF] text-[#0B0C0E] border-[#F4F3EF] font-semibold'
                    : 'bg-[#0B0C0E]/82 text-[#F4F3EF]/85 border-[#F4F3EF]/15 hover:border-[#B89668]'
                }`}
              >
                {room.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Mobile dedicated Room Teleport Bar below viewport (zero overlap with 3D D-pad) */}
      <div className="flex sm:hidden flex-wrap gap-2 border-x border-b border-[#F4F3EF]/12 bg-[#111317] p-3">
        {FLOORPLAN_ROOMS.map((room) => {
          const isSelected = activeRoom.id === room.id
          return (
            <button
              key={`mob-${room.id}`}
              type="button"
              onClick={() => setActiveRoom(room)}
              className={`px-2.5 py-1.5 font-mono text-[9px] tracking-[0.16em] uppercase border transition-colors ${
                isSelected
                  ? 'bg-[#F4F3EF] text-[#0B0C0E] border-[#F4F3EF] font-semibold'
                  : 'bg-[#0B0C0E]/82 text-[#F4F3EF]/85 border-[#F4F3EF]/15 hover:border-[#B89668]'
              }`}
            >
              {room.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
