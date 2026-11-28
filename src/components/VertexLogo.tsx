import React from 'react'

interface VertexLogoProps {
  className?: string
  showSubtitle?: boolean
  inverted?: boolean
}

export const VertexLogo: React.FC<VertexLogoProps> = ({
  className = '',
  showSubtitle = false,
  inverted = false,
}) => {
  const primaryText = inverted ? 'text-[#0B0C0E]' : 'text-[#F4F3EF]'
  const strokeColor = inverted ? '#0B0C0E' : '#F4F3EF'
  const accentColor = '#B89668'

  return (
    <div className={`inline-flex items-center gap-3.5 select-none ${className}`}>
      {/* Architectural isometric V-prism geometric monogram */}
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M6 6L18 30L30 6"
          stroke={strokeColor}
          strokeWidth="1.5"
          strokeLinecap="square"
        />
        <path
          d="M12.5 6L18 17.5L23.5 6"
          stroke={accentColor}
          strokeWidth="1.5"
          strokeLinecap="square"
        />
        <line x1="18" y1="17.5" x2="18" y2="30" stroke={accentColor} strokeWidth="1" />
        <line x1="3" y1="6" x2="9" y2="6" stroke={strokeColor} strokeWidth="1" opacity="0.5" />
        <line x1="27" y1="6" x2="33" y2="6" stroke={strokeColor} strokeWidth="1" opacity="0.5" />
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className={`font-display text-[15px] md:text-[17px] tracking-[0.28em] font-semibold uppercase ${primaryText}`}
        >
          VERTEX
        </span>
        {showSubtitle && (
          <span className="font-mono text-[9px] tracking-[0.34em] uppercase text-[#B89668] mt-1">
            Construtora
          </span>
        )}
      </div>
    </div>
  )
}
