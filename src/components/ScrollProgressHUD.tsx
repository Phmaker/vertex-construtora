import React from 'react'

interface ScrollProgressHUDProps {
  progress: number
  activeSection: number
  hidden?: boolean
}

const SECTION_NAMES = [
  'IMPACTO INICIAL',
  'ARQUITETURA EM MOVIMENTO',
  'ENGENHARIA & PRECISÃO',
  'DETALHES CONSTRUTIVOS',
  'PLANTA 3D & ESTUDO SOLAR',
  'NOSSA VISÃO',
  'EMPREENDIMENTOS',
  'ENCERRAMENTO',
]

export const ScrollProgressHUD: React.FC<ScrollProgressHUDProps> = ({
  progress,
  activeSection,
  hidden = false,
}) => {
  const clamped = Math.min(1, Math.max(0, progress))
  const elevation = (148 * (1 - clamped)).toFixed(1)
  const indexStr = String(activeSection).padStart(2, '0')
  const sectionName = SECTION_NAMES[activeSection - 1] || SECTION_NAMES[0]

  const visible = !hidden && clamped > 0.015 && clamped < 0.965

  return (
    <aside
      className={`fixed right-3 md:right-7 bottom-4 md:bottom-8 z-20 pointer-events-none flex items-center gap-3 md:gap-4 transition-opacity duration-500 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
      aria-hidden="true"
    >
      <div className="hidden lg:flex flex-col items-end text-right font-mono text-[9px] tracking-[0.24em] uppercase bg-[#0B0C0E]/75 px-3 py-1.5 border border-[#F4F3EF]/8">
        <span className="text-[#B89668]">
          {indexStr} / 08 — {sectionName}
        </span>
        <span className="text-[#F4F3EF]/55 mt-0.5">
          COTA +{elevation}M • ROT {(clamped * 558).toFixed(0)}°
        </span>
      </div>

      {/* Vertical Hairline Gauge */}
      <div className="relative w-[2px] h-12 md:h-20 bg-[#F4F3EF]/14 overflow-hidden">
        <div
          className="absolute top-0 left-0 right-0 bg-[#B89668] transition-all duration-150"
          style={{ height: `${Math.max(8, clamped * 100)}%` }}
        />
      </div>
    </aside>
  )
}
