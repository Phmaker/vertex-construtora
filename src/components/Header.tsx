import React, { useEffect, useState } from 'react'
import { VertexLogo } from './VertexLogo'

interface HeaderProps {
  onNavigate: (sectionId: string) => void
  onOpenInquiry: () => void
  activeSection: number
}

const NAV_ITEMS = [
  { id: 'hero', index: '01', label: 'Início', note: 'Visão Geral' },
  { id: 'arquitetura', index: '02', label: 'Arquitetura', note: 'Forma & Matéria' },
  { id: 'engenharia', index: '03', label: 'Engenharia', note: 'Precisão & Escala' },
  { id: 'detalhes', index: '04', label: 'Detalhes', note: 'Curadoria Construtiva' },
  { id: 'planta-3d', index: '05', label: 'Planta 3D', note: 'Tour & Estudo Solar' },
  { id: 'visao', index: '06', label: 'Nossa Visão', note: 'Manifesto' },
  { id: 'projetos', index: '07', label: 'Empreendimentos', note: 'Portfólio Selecionado' },
  { id: 'contato', index: '08', label: 'Contato', note: 'Iniciar Projeto' },
]

export const Header: React.FC<HeaderProps> = ({
  onNavigate,
  onOpenInquiry,
  activeSection,
}) => {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const handleLinkClick = (id: string) => {
    setMenuOpen(false)
    onNavigate(id)
  }

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          scrolled && !menuOpen
            ? 'bg-[#0B0C0E]/92 md:backdrop-blur-md border-b border-[#F4F3EF]/8 py-3.5 md:py-4'
            : 'bg-gradient-to-b from-[#0B0C0E]/85 via-[#0B0C0E]/40 to-transparent py-5 md:py-7'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-6 md:px-12 flex items-center justify-between">
          <button
            type="button"
            onClick={() => handleLinkClick('hero')}
            className="text-left focus:outline-none group"
            data-cursor="TOPO"
            aria-label="Voltar ao topo — Vertex Construtora"
          >
            <VertexLogo showSubtitle />
          </button>

          <div className="flex items-center gap-6 md:gap-10">
            <button
              type="button"
              onClick={() => handleLinkClick('projetos')}
              className="hidden sm:inline-block font-mono text-[11px] tracking-[0.24em] uppercase text-[#F4F3EF]/75 hover:text-[#B89668] transition-colors"
              data-cursor="VER"
            >
              Empreendimentos
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="group flex items-center gap-3.5 py-2 focus:outline-none"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
              data-cursor={menuOpen ? 'FECHAR' : 'MENU'}
            >
              <span className="font-mono text-[11px] tracking-[0.26em] uppercase text-[#F4F3EF] group-hover:text-[#B89668] transition-colors">
                {menuOpen ? 'Fechar' : 'Menu'}
              </span>
              <span className="relative w-7 h-3 flex flex-col justify-between items-end">
                <span
                  className={`block h-[1px] bg-[#F4F3EF] group-hover:bg-[#B89668] transition-all duration-300 ${
                    menuOpen ? 'w-7 translate-y-[5.5px] rotate-45' : 'w-7'
                  }`}
                />
                <span
                  className={`block h-[1px] bg-[#B89668] transition-all duration-300 ${
                    menuOpen ? 'w-7 -translate-y-[5.5px] -rotate-45' : 'w-4 group-hover:w-7'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Fullscreen Architectural Navigation Drawer */}
      <div
        className={`fixed inset-0 z-30 bg-[#0B0C0E]/96 lg:backdrop-blur-xl overflow-y-auto transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          menuOpen
            ? 'opacity-100 pointer-events-auto translate-y-0'
            : 'opacity-0 pointer-events-none -translate-y-4'
        }`}
        aria-hidden={!menuOpen}
      >
        <div className="max-w-[1440px] mx-auto min-h-full px-6 md:px-12 pt-20 sm:pt-24 pb-8 flex flex-col justify-between">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end my-auto">
            <nav className="lg:col-span-7 flex flex-col divide-y divide-[#F4F3EF]/8" aria-label="Navegação principal">
              {NAV_ITEMS.map((item, idx) => {
                const isCurrent = activeSection === idx + 1
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleLinkClick(item.id)}
                    className="group py-2.5 sm:py-3.5 flex items-baseline justify-between gap-6 text-left transition-all"
                    data-cursor="IR"
                  >
                    <div className="flex items-baseline gap-4 md:gap-8 min-w-0">
                      <span className="font-mono text-[11px] tracking-[0.2em] text-[#B89668] shrink-0">
                        {item.index}
                      </span>
                      <span
                        className={`font-display text-xl sm:text-3xl xl:text-5xl tracking-tight transition-all duration-300 group-hover:translate-x-3 ${
                          isCurrent
                            ? 'text-[#B89668]'
                            : 'text-[#F4F3EF] group-hover:text-[#D5C8B8]'
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>
                    <span className="hidden sm:block font-mono text-[10px] tracking-[0.22em] uppercase text-[#7B7E85] group-hover:text-[#F4F3EF] transition-colors shrink-0 whitespace-nowrap">
                      {item.note}
                    </span>
                  </button>
                )
              })}
            </nav>

            <div className="lg:col-span-5 lg:pl-12 border-t lg:border-t-0 lg:border-l border-[#F4F3EF]/10 pt-6 lg:pt-0 flex flex-col justify-between gap-6">
              <div>
                <p className="font-mono text-[10px] tracking-[0.28em] uppercase text-[#B89668] mb-2">
                  Atendimento Privativo
                </p>
                <p className="font-serif italic text-xl md:text-3xl text-[#F4F3EF]/90 leading-snug mb-5">
                  Arquitetura pensada como patrimônio permanente.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onOpenInquiry()
                  }}
                  className="inline-flex items-center gap-4 border border-[#B89668]/60 px-6 py-3 font-mono text-[11px] tracking-[0.26em] uppercase text-[#F4F3EF] hover:bg-[#B89668] hover:text-[#0B0C0E] transition-colors"
                  data-cursor="ABRIR"
                >
                  Iniciar um Projeto
                  <span aria-hidden="true">→</span>
                </button>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 xl:gap-6 font-mono text-[11px] text-[#7B7E85]">
                <div>
                  <p className="text-[#F4F3EF]/70 uppercase tracking-[0.2em] mb-1">Sede São Paulo</p>
                  <p>Av. Brig. Faria Lima, 4200</p>
                  <p>Itaim Bibi • 04538-132</p>
                </div>
                <div>
                  <p className="text-[#F4F3EF]/70 uppercase tracking-[0.2em] mb-1">Contato Direto</p>
                  <p className="whitespace-nowrap">contato@vertexconstrutora.com.br</p>
                  <p>+55 11 3090-4800</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#F4F3EF]/10 pt-5 font-mono text-[10px] tracking-[0.22em] uppercase text-[#7B7E85]">
            <span>PORTFÓLIO • PEDRO HENRIQUE CADETE</span>
            <span>ESC PARA FECHAR</span>
          </div>
        </div>
      </div>
    </>
  )
}
