import React, { useEffect, useRef, useState } from 'react'

export const CustomCursor: React.FC = () => {
  const cursorRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const [label, setLabel] = useState<string>('')
  const [active, setActive] = useState(false)
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine)')
    setEnabled(mq.matches)
    if (!mq.matches) return

    let mouseX = window.innerWidth / 2
    let mouseY = window.innerHeight / 2
    let ringX = mouseX
    let ringY = mouseY
    let rafId = 0

    const onMove = (e: MouseEvent) => {
      mouseX = e.clientX
      mouseY = e.clientY
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`
      }

      const target = (e.target as HTMLElement | null)?.closest('[data-cursor]') as HTMLElement | null
      if (target) {
        setActive(true)
        setLabel(target.getAttribute('data-cursor') || '')
      } else {
        setActive(false)
        setLabel('')
      }
    }

    const clearCursor = () => {
      setActive(false)
      setLabel('')
    }

    const animate = () => {
      ringX += (mouseX - ringX) * 0.14
      ringY += (mouseY - ringY) * 0.14
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`
      }
      rafId = requestAnimationFrame(animate)
    }

    window.addEventListener('mousemove', onMove, { passive: true })
    window.addEventListener('click', clearCursor, { passive: true })
    window.addEventListener('scroll', clearCursor, { passive: true })
    window.addEventListener('blur', clearCursor)
    rafId = requestAnimationFrame(animate)

    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('click', clearCursor)
      window.removeEventListener('scroll', clearCursor)
      window.removeEventListener('blur', clearCursor)
      cancelAnimationFrame(rafId)
    }
  }, [])

  if (!enabled) return null

  return (
    <div className="fixed inset-0 z-50 pointer-events-none hidden md:block" aria-hidden="true">
      {/* Precision center point */}
      <div
        ref={cursorRef}
        className="fixed top-0 left-0 -ml-1 -mt-1 w-2 h-2 bg-[#B89668] transition-opacity duration-200"
        style={{ opacity: active ? 0 : 0.9 }}
      />
      {/* Architectural outer reticle */}
      <div
        ref={ringRef}
        className={`fixed top-0 left-0 flex items-center justify-center border transition-all duration-300 ease-out ${
          active
            ? '-ml-10 -mt-10 w-20 h-20 border-[#B89668] bg-[#0B0C0E]/75 backdrop-blur-sm'
            : '-ml-4 -mt-4 w-8 h-8 border-[#F4F3EF]/25 bg-transparent'
        }`}
      >
        {active && label && (
          <span className="font-mono text-[9px] tracking-[0.22em] text-[#F4F3EF] uppercase">
            {label}
          </span>
        )}
      </div>
    </div>
  )
}
