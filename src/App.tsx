import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { type ScrollState } from './three/VertexBuilding'
import { Header } from './components/Header'
import { CustomCursor } from './components/CustomCursor'
import { ScrollProgressHUD } from './components/ScrollProgressHUD'
import { ProjectModal } from './components/ProjectModal'
import { VertexLogo } from './components/VertexLogo'
import { ARCHITECTURAL_DETAILS, DEVELOPMENTS, METRICS } from './data/projects'

const VertexScene = lazy(() =>
  import('./three/VertexScene').then((m) => ({ default: m.VertexScene }))
)
const FloorPlanExperience = lazy(() =>
  import('./components/FloorPlanExperience').then((m) => ({
    default: m.FloorPlanExperience,
  }))
)

gsap.registerPlugin(ScrollTrigger)

export function App() {
  const containerRef = useRef<HTMLDivElement>(null)
  const lenisRef = useRef<Lenis | null>(null)
  const scrollState = useRef<ScrollState>({ progress: 0, velocity: 0 })

  const [hudProgress, setHudProgress] = useState(0)
  const [activeSection, setActiveSection] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedProject, setSelectedProject] = useState<string>('')
  const [hoveredDev, setHoveredDev] = useState<string>(DEVELOPMENTS[0].id)
  const [sceneReady, setSceneReady] = useState(false)
  const [tourInView, setTourInView] = useState(false)

  // Progressive 3D mount: paint Hero typography first, then stream WebGL seamlessly
  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (win.requestIdleCallback) {
      const id = win.requestIdleCallback(() => setSceneReady(true), { timeout: 220 })
      return () => win.cancelIdleCallback?.(id)
    }
    const t = window.setTimeout(() => setSceneReady(true), 80)
    return () => window.clearTimeout(t)
  }, [])

  const openInquiry = (projectName = '') => {
    setSelectedProject(projectName)
    setModalOpen(true)
  }

  const navigateTo = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { duration: 1.35, easing: (t) => 1 - Math.pow(1 - t, 4) })
    } else {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // Lenis smooth wheel on desktop/notebooks; native touch inertia on mobile for 60fps scroll
    const lenis = new Lenis({
      duration: prefersReduced ? 0.4 : 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: !prefersReduced,
      syncTouch: false,
    })
    lenisRef.current = lenis

    let lastHudUpdate = 0

    lenis.on('scroll', ({ scroll, limit, velocity }) => {
      ScrollTrigger.update()
      const progress = limit > 0 ? scroll / limit : 0
      scrollState.current.progress = progress
      scrollState.current.velocity = velocity

      const now = performance.now()
      if (now - lastHudUpdate > 65) {
        lastHudUpdate = now
        setHudProgress(progress)
      }
    })

    const tick = (time: number) => {
      lenis.raf(time * 1000)
    }
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    const ctx = gsap.context(() => {
      if (!prefersReduced) {
        gsap.from('.hero-stagger', {
          y: 34,
          opacity: 0,
          duration: 1.05,
          stagger: 0.12,
          ease: 'power4.out',
          delay: 0.1,
        })

        gsap.utils.toArray<HTMLElement>('.gsap-reveal').forEach((el) => {
          gsap.from(el, {
            y: 28,
            opacity: 0,
            duration: 0.85,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 94%',
              once: true,
            },
          })
        })

        gsap.utils.toArray<HTMLElement>('.gsap-line').forEach((line) => {
          gsap.from(line, {
            scaleX: 0,
            transformOrigin: 'left center',
            duration: 1.0,
            ease: 'power3.inOut',
            scrollTrigger: {
              trigger: line,
              start: 'top 90%',
              once: true,
            },
          })
        })

        // Image parallax only on tablet/desktop where GPU headroom is higher
        if (window.innerWidth >= 768) {
          gsap.utils.toArray<HTMLElement>('.parallax-img').forEach((img) => {
            gsap.fromTo(
              img,
              { yPercent: -5, scale: 1.07 },
              {
                yPercent: 5,
                scale: 1.07,
                ease: 'none',
                scrollTrigger: {
                  trigger: img.parentElement,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: true,
                },
              }
            )
          })
        }
      }

      // Metric counters run cleanly on all devices
      gsap.utils.toArray<HTMLElement>('.metric-counter').forEach((counter) => {
        const targetVal = Number(counter.getAttribute('data-target') || '0')
        const obj = { val: 0 }
        gsap.to(obj, {
          val: targetVal,
          duration: prefersReduced ? 0.2 : 1.6,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: counter,
            start: 'top 90%',
            once: true,
          },
          onUpdate: () => {
            counter.textContent = String(Math.round(obj.val))
          },
        })
      })

      const sectionIds = [
        'hero',
        'arquitetura',
        'engenharia',
        'detalhes',
        'planta-3d',
        'visao',
        'projetos',
        'contato',
      ]
      sectionIds.forEach((id, idx) => {
        const el = document.getElementById(id)
        if (!el) return
        ScrollTrigger.create({
          trigger: el,
          start: 'top 50%',
          end: 'bottom 50%',
          onEnter: () => setActiveSection(idx + 1),
          onEnterBack: () => setActiveSection(idx + 1),
        })
      })
    }, containerRef)

    let resizeTimer = 0
    const onResize = () => {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(() => {
        ScrollTrigger.refresh()
      }, 220)
    }
    window.addEventListener('resize', onResize, { passive: true })

    return () => {
      window.clearTimeout(resizeTimer)
      window.removeEventListener('resize', onResize)
      ctx.revert()
      gsap.ticker.remove(tick)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  return (
    <div ref={containerRef} className="relative min-h-screen bg-[#0B0C0E] text-[#F4F3EF]">
      {/* Fixed 3D Architectural Canvas Layer (progressively streamed after first paint) */}
      {sceneReady && (
        <Suspense fallback={null}>
          <VertexScene scrollState={scrollState} paused={tourInView} />
        </Suspense>
      )}

      {/* Subtle architectural film grain (desktop) & vertical structural grid guides */}
      <div className="fixed inset-0 z-[1] grain-overlay" aria-hidden="true" />
      <div
        className="fixed inset-0 z-[1] pointer-events-none max-w-[1440px] mx-auto px-6 md:px-12 hidden lg:flex justify-between"
        aria-hidden="true"
      >
        <div className="w-px h-full bg-[#F4F3EF]/[0.04]" />
        <div className="w-px h-full bg-[#F4F3EF]/[0.03]" />
        <div className="w-px h-full bg-[#F4F3EF]/[0.03]" />
        <div className="w-px h-full bg-[#F4F3EF]/[0.04]" />
      </div>

      <CustomCursor />
      <Header
        onNavigate={navigateTo}
        onOpenInquiry={() => openInquiry('')}
        activeSection={activeSection}
      />
      <ScrollProgressHUD
        progress={hudProgress}
        activeSection={activeSection}
        hidden={tourInView}
      />

      {/* Main Scroll Storytelling Content Layer */}
      <main className="relative z-10">
        {/* ================================================================
            SEÇÃO 01 — HERO / IMPACTO INICIAL
        ================================================================ */}
        <section
          id="hero"
          className="relative min-h-[100svh] flex flex-col justify-between px-5 sm:px-8 md:px-12 max-w-[1440px] mx-auto pt-24 sm:pt-28 pb-6 md:pb-8"
        >
          {/* Soft architectural gradient scrim for effortless text contrast without hard edges */}
          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-full md:w-[68%] bg-gradient-to-r from-[#0B0C0E]/88 via-[#0B0C0E]/55 to-transparent -z-10"
            aria-hidden="true"
          />
          <div className="my-auto max-w-xl lg:max-w-2xl xl:max-w-3xl">
            <div className="hero-stagger flex flex-wrap items-center gap-3.5 mb-4 sm:mb-6">
              <span className="w-6 sm:w-8 h-px bg-[#B89668]" />
              <span className="font-mono text-[9px] sm:text-[10px] md:text-[11px] tracking-[0.24em] sm:tracking-[0.3em] uppercase text-[#B89668]">
                Portfólio • Desenvolvido por Pedro Henrique Cadete
              </span>
            </div>

            <h1 className="hero-stagger font-display text-[clamp(2.2rem,5.3vw,4.9rem)] font-medium leading-[1.02] tracking-[-0.025em] text-[#F4F3EF]">
              Construindo o futuro.
              <br />
              <span className="font-serif italic font-light text-[#D5C8B8]">
                Elevando possibilidades.
              </span>
            </h1>

            <p className="hero-stagger mt-5 sm:mt-6 text-sm sm:text-base md:text-lg text-[#F4F3EF]/80 max-w-xl leading-relaxed font-light">
              Transformamos arquitetura, engenharia e inovação em espaços que redefinem a
              maneira de viver.
            </p>

            <div className="hero-stagger mt-7 sm:mt-9 flex flex-wrap items-center gap-4 sm:gap-6">
              <button
                type="button"
                onClick={() => navigateTo('projetos')}
                className="group inline-flex items-center gap-4 border border-[#F4F3EF]/30 bg-[#0B0C0E]/75 px-6 sm:px-7 py-3.5 sm:py-4 font-mono text-[10px] sm:text-[11px] tracking-[0.24em] uppercase text-[#F4F3EF] hover:border-[#B89668] hover:text-[#B89668] transition-all duration-300"
                data-cursor="EXPLORAR"
              >
                Explorar Portfólio
                <span className="inline-block transition-transform duration-300 group-hover:translate-x-1.5">
                  →
                </span>
              </button>

              <span className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#7B7E85]">
                São Paulo • Florianópolis
              </span>
            </div>
          </div>

          {/* Animated Bottom Scroll Indicator */}
          <div className="hero-stagger relative flex items-end justify-between border-t border-[#F4F3EF]/10 pt-4 sm:pt-5 mt-6 bg-gradient-to-t from-[#0B0C0E]/85 via-[#0B0C0E]/50 to-transparent -mx-5 px-5 sm:-mx-8 sm:px-8 md:-mx-12 md:px-12 pb-1">
            <button
              type="button"
              onClick={() => navigateTo('arquitetura')}
              className="group flex items-center gap-3.5 sm:gap-4 text-left focus:outline-none"
              data-cursor="DESCER"
            >
              <div className="relative w-px h-8 sm:h-10 bg-[#F4F3EF]/20 overflow-hidden">
                <div className="w-full h-4 sm:h-5 bg-[#B89668] animate-[bounce_2.2s_infinite]" />
              </div>
              <div>
                <span className="block font-mono text-[9px] tracking-[0.28em] uppercase text-[#B89668]">
                  Scroll Storytelling
                </span>
                <span className="block font-mono text-[10px] sm:text-[11px] tracking-[0.18em] uppercase text-[#F4F3EF]/75 group-hover:text-[#F4F3EF] transition-colors">
                  Role para explorar a estrutura
                </span>
              </div>
            </button>

            <div className="hidden md:flex items-center gap-6 lg:gap-8 pr-48 font-mono text-[10px] tracking-[0.22em] uppercase text-[#7B7E85]">
              <span>Por Pedro Henrique Cadete</span>
              <span>Cota Máxima +148m</span>
            </div>
          </div>
        </section>

        {/* ================================================================
            SEÇÃO 02 — ARQUITETURA EM MOVIMENTO
        ================================================================ */}
        <section
          id="arquitetura"
          className="relative min-h-[90svh] flex items-center px-5 sm:px-8 md:px-12 max-w-[1440px] mx-auto py-20 md:py-28 xl:py-36"
        >
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="hidden lg:block lg:col-span-5" />

            <div className="lg:col-span-7 bg-[#0B0C0E]/84 lg:bg-[#0B0C0E]/68 border-l border-[#B89668]/45 pl-5 sm:pl-8 md:pl-12 py-7 md:py-9 pr-5 sm:pr-7">
              <p className="gsap-reveal font-mono text-[10px] tracking-[0.3em] uppercase text-[#B89668] mb-4 sm:mb-5">
                02 — Arquitetura em Movimento
              </p>

              <h2 className="gsap-reveal font-display text-2xl sm:text-4xl lg:text-5xl xl:text-6xl font-medium leading-[1.06] tracking-[-0.02em] text-[#F4F3EF] mb-6">
                Não construímos apenas estruturas.
                <br />
                <span className="font-serif italic font-light text-[#D5C8B8]">
                  Criamos novos horizontes.
                </span>
              </h2>

              <p className="gsap-reveal text-sm sm:text-base md:text-lg text-[#F4F3EF]/80 leading-relaxed max-w-2xl mb-8 sm:mb-10 font-light">
                Cada fachada é desenhada para dialogar com o percurso solar. Os pavimentos
                escalonados criam terraços em balanço que reduzem a incidência térmica direta e
                ampliam a profundidade visual do volume arquitetônico.
              </p>

              <div className="gsap-line h-px w-full bg-[#F4F3EF]/12 mb-7 sm:mb-8" />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
                <div className="gsap-reveal">
                  <span className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#B89668] block mb-1.5">
                    01 / Envoltória
                  </span>
                  <h3 className="font-display text-base text-[#F4F3EF] mb-1">
                    Concreto Grafite Aparente
                  </h3>
                  <p className="text-xs text-[#9C9FA6] leading-relaxed">
                    Moldado in loco com fôrmas ripadas de precisão e proteção hidrofugante mineral.
                  </p>
                </div>

                <div className="gsap-reveal">
                  <span className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#B89668] block mb-1.5">
                    02 / Transparência
                  </span>
                  <h3 className="font-display text-base text-[#F4F3EF] mb-1">
                    Pele de Vidro Baixo-Ferro
                  </h3>
                  <p className="text-xs text-[#9C9FA6] leading-relaxed">
                    Dupla laminação acústica com controle espectral que preserva a transparência
                    noturna.
                  </p>
                </div>

                <div className="gsap-reveal">
                  <span className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#B89668] block mb-1.5">
                    03 / Acabamento
                  </span>
                  <h3 className="font-display text-base text-[#F4F3EF] mb-1">
                    Travertino &amp; Bronze Fosco
                  </h3>
                  <p className="text-xs text-[#9C9FA6] leading-relaxed">
                    Perfis estruturais anodizados em bronze que envelhecem com pátina atemporal.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            SEÇÃO 03 — ENGENHARIA E PRECISÃO
        ================================================================ */}
        <section
          id="engenharia"
          className="relative min-h-[90svh] flex items-center px-5 sm:px-8 md:px-12 max-w-[1440px] mx-auto py-20 md:py-28 xl:py-36"
        >
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7">
              <p className="gsap-reveal font-mono text-[10px] tracking-[0.3em] uppercase text-[#B89668] mb-4 sm:mb-5">
                03 — Engenharia &amp; Precisão
              </p>

              <h2 className="gsap-reveal font-display text-2xl sm:text-4xl lg:text-5xl font-medium leading-[1.08] tracking-[-0.02em] text-[#F4F3EF] mb-10 sm:mb-14 max-w-xl">
                Rigor milimétrico traduzido em escala permanente.
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-x-10 sm:gap-y-10 border-t border-[#F4F3EF]/12 pt-8 sm:pt-10">
                {METRICS.map((item) => (
                  <div
                    key={item.unit}
                    className="gsap-reveal bg-[#0B0C0E]/90 lg:bg-transparent p-5 sm:p-5 lg:p-0 border-b border-[#F4F3EF]/12 pb-6"
                  >
                    <div className="flex items-baseline gap-2.5 mb-2">
                      <span
                        className="metric-counter font-display text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-medium tracking-tight text-[#F4F3EF]"
                        data-target={item.value}
                      >
                        0
                      </span>
                      <span className="font-serif italic text-xl sm:text-2xl lg:text-3xl text-[#B89668]">
                        {item.suffix} {item.unit}
                      </span>
                    </div>
                    <p className="text-sm text-[#F4F3EF]/88 font-normal mb-1">{item.label}</p>
                    <p className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#8A8E96]">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="hidden lg:block lg:col-span-5" />
          </div>
        </section>

        {/* ================================================================
            SEÇÃO 04 — DETALHES DA CONSTRUÇÃO
        ================================================================ */}
        <section
          id="detalhes"
          className="relative px-5 sm:px-8 md:px-12 max-w-[1440px] mx-auto py-20 md:py-32 xl:py-40"
        >
          <div className="max-w-3xl mb-12 md:mb-20 bg-[#0B0C0E]/82 p-5 sm:p-6 lg:p-0 lg:bg-transparent">
            <p className="gsap-reveal font-mono text-[10px] tracking-[0.3em] uppercase text-[#B89668] mb-3 sm:mb-4">
              04 — Detalhes da Construção
            </p>
            <h2 className="gsap-reveal font-display text-2xl sm:text-4xl lg:text-5xl xl:text-6xl font-medium leading-[1.06] tracking-[-0.02em] text-[#F4F3EF] mb-5">
              A beleza reside onde a estrutura encontra o silêncio.
            </h2>
            <p className="gsap-reveal text-sm sm:text-base md:text-lg text-[#F4F3EF]/78 font-light max-w-xl">
              Do encontro entre o concreto grafite e o bronze anodizado ao paisagismo esculpido em
              basalto, cada plano é executado com precisão artesanal.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* 01 - Fachada Principal */}
            <article className="gsap-reveal lg:col-span-5" data-cursor="DETALHE">
              <div className="arch-image-frame aspect-[4/5] border border-[#F4F3EF]/10">
                <img
                  src={ARCHITECTURAL_DETAILS[0].image}
                  alt={ARCHITECTURAL_DETAILS[0].title}
                  loading="lazy"
                  decoding="async"
                  className="parallax-img w-full h-full object-cover"
                />
              </div>
              <div className="mt-4 lg:mt-5 bg-[#0B0C0E]/85 p-4 sm:p-5 lg:p-0 lg:bg-transparent">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#F4F3EF]/10 pb-3.5">
                  <div>
                    <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[#B89668]">
                      {ARCHITECTURAL_DETAILS[0].index} / {ARCHITECTURAL_DETAILS[0].category}
                    </span>
                    <h3 className="font-display text-xl sm:text-2xl text-[#F4F3EF] mt-1">
                      {ARCHITECTURAL_DETAILS[0].title}
                    </h3>
                  </div>
                  <span className="font-mono text-[10px] text-[#8A8E96]">
                    {ARCHITECTURAL_DETAILS[0].specs}
                  </span>
                </div>
                <p className="mt-3 text-sm text-[#F4F3EF]/80 leading-relaxed">
                  {ARCHITECTURAL_DETAILS[0].description}
                </p>
              </div>
            </article>

            {/* 02 - Concreto & Vidro */}
            <article className="gsap-reveal lg:col-span-6 lg:col-start-7 lg:mt-20" data-cursor="DETALHE">
              <div className="arch-image-frame aspect-[16/10] border border-[#F4F3EF]/10">
                <img
                  src={ARCHITECTURAL_DETAILS[1].image}
                  alt={ARCHITECTURAL_DETAILS[1].title}
                  loading="lazy"
                  decoding="async"
                  className="parallax-img w-full h-full object-cover"
                />
              </div>
              <div className="mt-4 lg:mt-5 bg-[#0B0C0E]/85 p-4 sm:p-5 lg:p-0 lg:bg-transparent">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#F4F3EF]/10 pb-3.5">
                  <div>
                    <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[#B89668]">
                      {ARCHITECTURAL_DETAILS[1].index} / {ARCHITECTURAL_DETAILS[1].category}
                    </span>
                    <h3 className="font-display text-xl sm:text-2xl text-[#F4F3EF] mt-1">
                      {ARCHITECTURAL_DETAILS[1].title}
                    </h3>
                  </div>
                  <span className="font-mono text-[10px] text-[#8A8E96]">
                    {ARCHITECTURAL_DETAILS[1].specs}
                  </span>
                </div>
                <p className="mt-3 text-sm text-[#F4F3EF]/80 leading-relaxed">
                  {ARCHITECTURAL_DETAILS[1].description}
                </p>
              </div>
            </article>

            {/* 03 - Vista Aérea Panoramic */}
            <article className="gsap-reveal md:col-span-2 lg:col-span-8 lg:col-start-3 lg:my-10" data-cursor="ESCALA">
              <div className="arch-image-frame aspect-[16/9] sm:aspect-[21/10] border border-[#F4F3EF]/10">
                <img
                  src={ARCHITECTURAL_DETAILS[2].image}
                  alt={ARCHITECTURAL_DETAILS[2].title}
                  loading="lazy"
                  decoding="async"
                  className="parallax-img w-full h-full object-cover"
                />
              </div>
              <div className="mt-4 lg:mt-5 bg-[#0B0C0E]/85 p-4 sm:p-5 lg:p-0 lg:bg-transparent">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#F4F3EF]/10 pb-3.5">
                  <div>
                    <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[#B89668]">
                      {ARCHITECTURAL_DETAILS[2].index} / {ARCHITECTURAL_DETAILS[2].category}
                    </span>
                    <h3 className="font-display text-xl sm:text-2xl text-[#F4F3EF] mt-1">
                      {ARCHITECTURAL_DETAILS[2].title}
                    </h3>
                  </div>
                  <span className="font-mono text-[10px] text-[#8A8E96]">
                    {ARCHITECTURAL_DETAILS[2].specs}
                  </span>
                </div>
                <p className="mt-3 text-sm text-[#F4F3EF]/80 leading-relaxed max-w-2xl">
                  {ARCHITECTURAL_DETAILS[2].description}
                </p>
              </div>
            </article>

            {/* 04 - Interiores de Alto Padrão */}
            <article className="gsap-reveal lg:col-span-5" data-cursor="INTERIOR">
              <div className="arch-image-frame aspect-[16/11] border border-[#F4F3EF]/10">
                <img
                  src={ARCHITECTURAL_DETAILS[3].image}
                  alt={ARCHITECTURAL_DETAILS[3].title}
                  loading="lazy"
                  decoding="async"
                  className="parallax-img w-full h-full object-cover"
                />
              </div>
              <div className="mt-4 lg:mt-5 bg-[#0B0C0E]/85 p-4 sm:p-5 lg:p-0 lg:bg-transparent">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#F4F3EF]/10 pb-3.5">
                  <div>
                    <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[#B89668]">
                      {ARCHITECTURAL_DETAILS[3].index} / {ARCHITECTURAL_DETAILS[3].category}
                    </span>
                    <h3 className="font-display text-xl sm:text-2xl text-[#F4F3EF] mt-1">
                      {ARCHITECTURAL_DETAILS[3].title}
                    </h3>
                  </div>
                  <span className="font-mono text-[10px] text-[#8A8E96]">
                    {ARCHITECTURAL_DETAILS[3].specs}
                  </span>
                </div>
                <p className="mt-3 text-sm text-[#F4F3EF]/80 leading-relaxed">
                  {ARCHITECTURAL_DETAILS[3].description}
                </p>
              </div>
            </article>

            {/* 05 - Área de Convivência */}
            <article className="gsap-reveal lg:col-span-5 lg:col-start-8 lg:mt-16" data-cursor="LAZER">
              <div className="arch-image-frame aspect-[4/5] border border-[#F4F3EF]/10">
                <img
                  src={ARCHITECTURAL_DETAILS[4].image}
                  alt={ARCHITECTURAL_DETAILS[4].title}
                  loading="lazy"
                  decoding="async"
                  className="parallax-img w-full h-full object-cover"
                />
              </div>
              <div className="mt-4 lg:mt-5 bg-[#0B0C0E]/85 p-4 sm:p-5 lg:p-0 lg:bg-transparent">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#F4F3EF]/10 pb-3.5">
                  <div>
                    <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[#B89668]">
                      {ARCHITECTURAL_DETAILS[4].index} / {ARCHITECTURAL_DETAILS[4].category}
                    </span>
                    <h3 className="font-display text-xl sm:text-2xl text-[#F4F3EF] mt-1">
                      {ARCHITECTURAL_DETAILS[4].title}
                    </h3>
                  </div>
                  <span className="font-mono text-[10px] text-[#8A8E96]">
                    {ARCHITECTURAL_DETAILS[4].specs}
                  </span>
                </div>
                <p className="mt-3 text-sm text-[#F4F3EF]/80 leading-relaxed">
                  {ARCHITECTURAL_DETAILS[4].description}
                </p>
              </div>
            </article>

            {/* 06 - Paisagismo */}
            <article className="gsap-reveal md:col-span-2 lg:col-span-6 lg:col-start-2 lg:mt-4" data-cursor="PAISAGEM">
              <div className="arch-image-frame aspect-[16/10] border border-[#F4F3EF]/10">
                <img
                  src={ARCHITECTURAL_DETAILS[5].image}
                  alt={ARCHITECTURAL_DETAILS[5].title}
                  loading="lazy"
                  decoding="async"
                  className="parallax-img w-full h-full object-cover"
                />
              </div>
              <div className="mt-4 lg:mt-5 bg-[#0B0C0E]/85 p-4 sm:p-5 lg:p-0 lg:bg-transparent">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#F4F3EF]/10 pb-3.5">
                  <div>
                    <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[#B89668]">
                      {ARCHITECTURAL_DETAILS[5].index} / {ARCHITECTURAL_DETAILS[5].category}
                    </span>
                    <h3 className="font-display text-xl sm:text-2xl text-[#F4F3EF] mt-1">
                      {ARCHITECTURAL_DETAILS[5].title}
                    </h3>
                  </div>
                  <span className="font-mono text-[10px] text-[#8A8E96]">
                    {ARCHITECTURAL_DETAILS[5].specs}
                  </span>
                </div>
                <p className="mt-3 text-sm text-[#F4F3EF]/80 leading-relaxed">
                  {ARCHITECTURAL_DETAILS[5].description}
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* ================================================================
            SEÇÃO 05 — PLANTA 3D INTERATIVA, CAMINHADA & ESTUDO SOLAR DIA/NOITE
        ================================================================ */}
        <section
          id="planta-3d"
          className="relative px-5 sm:px-8 md:px-12 max-w-[1440px] mx-auto py-20 md:py-28 xl:py-36"
        >
          <div className="bg-[#0B0C0E]/92 border border-[#F4F3EF]/12 p-5 sm:p-8 md:p-10 shadow-2xl">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
              <div>
                <p className="gsap-reveal font-mono text-[10px] tracking-[0.3em] uppercase text-[#B89668] mb-3">
                  05 — Planta 3D Interativa &amp; Estudo Solar
                </p>
                <h2 className="gsap-reveal font-display text-2xl sm:text-4xl lg:text-5xl font-medium leading-[1.06] tracking-[-0.02em] text-[#F4F3EF]">
                  Explore cada ambiente{' '}
                  <span className="font-serif italic font-light text-[#D5C8B8]">
                    do amanhecer à noite.
                  </span>
                </h2>
              </div>
              <p className="gsap-reveal text-sm text-[#9C9FA6] max-w-md font-light">
                Alterne entre a maquete 3D em corte e a caminhada em primeira pessoa pela cobertura
                de 380 m², simulando em tempo real a incidência solar diurna e o projeto luminotécnico noturno.
              </p>
            </div>

            <Suspense
              fallback={
                <div className="w-full h-[460px] sm:h-[540px] border border-[#F4F3EF]/12 bg-[#090B0E] flex items-center justify-center font-mono text-[10px] tracking-[0.28em] uppercase text-[#7B7E85]">
                  Inicializando Planta 3D...
                </div>
              }
            >
              <FloorPlanExperience onVisibilityChange={setTourInView} />
            </Suspense>
          </div>
        </section>

        {/* ================================================================
            SEÇÃO 06 — NOSSA VISÃO (Contraste editorial Branco Gelo / Areia)
        ================================================================ */}
        <section
          id="visao"
          className="relative min-h-[80svh] flex items-center py-16 md:py-28 px-5 sm:px-8 md:px-12 max-w-[1440px] mx-auto"
        >
          <div className="w-full lg:w-[78%] bg-[#F4F3EF] text-[#0B0C0E] p-6 sm:p-12 md:p-16 xl:p-20 border border-[#D5C8B8] shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0B0C0E]/15 pb-5 mb-8 sm:mb-10">
              <span className="font-mono text-[10px] tracking-[0.32em] uppercase text-[#8E6F44]">
                06 — Nossa Visão
              </span>
              <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[#0B0C0E]/55">
                Manifesto Vertex
              </span>
            </div>

            <h2 className="gsap-reveal font-display text-2xl sm:text-4xl lg:text-5xl xl:text-6xl font-medium leading-[1.06] tracking-[-0.025em] text-[#0B0C0E] mb-6 sm:mb-8">
              O futuro não é construído{' '}
              <span className="font-serif italic font-normal text-[#8E6F44]">por acaso.</span>
            </h2>

            <p className="gsap-reveal font-serif text-lg sm:text-2xl md:text-[1.65rem] leading-relaxed text-[#0B0C0E]/82 max-w-2xl mb-10 sm:mb-12">
              Cada projeto nasce de uma visão. Cada estrutura é resultado de planejamento,
              tecnologia e engenharia aplicados aos mínimos detalhes.
            </p>

            <div className="gsap-line h-px w-full bg-[#0B0C0E]/15 mb-7 sm:mb-8" />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6 font-mono text-[10px] tracking-[0.18em] uppercase text-[#0B0C0E]/75">
              <div>
                <span className="block text-[#8E6F44] mb-1">BIM 5D Nativo</span>
                <span>Compatibilização milimétrica pré-obra</span>
              </div>
              <div>
                <span className="block text-[#8E6F44] mb-1">Longevidade Estrutural</span>
                <span>Concreto de ultra-alto desempenho</span>
              </div>
              <div>
                <span className="block text-[#8E6F44] mb-1">Assinatura Atemporal</span>
                <span>Arquitetura livre de modismos</span>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            SEÇÃO 07 — PROJETOS
        ================================================================ */}
        <section
          id="projetos"
          className="relative px-5 sm:px-8 md:px-12 max-w-[1440px] mx-auto py-20 md:py-32 xl:py-40"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14 md:mb-20 border-b border-[#F4F3EF]/12 pb-8">
            <div>
              <p className="gsap-reveal font-mono text-[10px] tracking-[0.3em] uppercase text-[#B89668] mb-3 sm:mb-4">
                07 — Empreendimentos Selecionados
              </p>
              <h2 className="gsap-reveal font-display text-2xl sm:text-4xl lg:text-5xl xl:text-6xl font-medium tracking-[-0.02em] text-[#F4F3EF]">
                Marcos Arquitetônicos
              </h2>
            </div>
            <p className="gsap-reveal text-sm text-[#9C9FA6] max-w-sm font-light">
              Obras concebidas em edições limitadas para integrar-se ao tecido urbano como peças de
              arquitetura colecionável.
            </p>
          </div>

          <div className="space-y-16 md:space-y-24 xl:space-y-28">
            {DEVELOPMENTS.map((dev, index) => {
              const isReversed = index % 2 === 1
              const isActive = hoveredDev === dev.id
              return (
                <article
                  key={dev.id}
                  onMouseEnter={() => setHoveredDev(dev.id)}
                  className="gsap-reveal grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center"
                >
                  <div
                    className={`lg:col-span-7 ${
                      isReversed ? 'lg:order-2' : 'lg:order-1'
                    }`}
                    data-cursor="PROJETO"
                  >
                    <div
                      onClick={() => openInquiry(`${dev.name} — ${dev.location}`)}
                      className="arch-image-frame aspect-[16/10] border border-[#F4F3EF]/12 cursor-pointer"
                    >
                      <img
                        src={dev.image}
                        alt={`${dev.name} — ${dev.location}`}
                        loading="lazy"
                        decoding="async"
                        className="parallax-img w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C0E]/80 via-transparent to-transparent pointer-events-none" />
                      <div className="absolute bottom-3.5 sm:bottom-5 left-4 sm:left-5 right-4 sm:right-5 flex flex-wrap items-center justify-between gap-2 font-mono text-[9px] sm:text-[10px] tracking-[0.2em] uppercase text-[#F4F3EF]/90">
                        <span>{dev.coordinates}</span>
                        <span className="text-[#B89668]">{dev.status}</span>
                      </div>
                    </div>
                  </div>

                  <div
                    className={`lg:col-span-5 bg-[#0B0C0E]/86 lg:bg-[#0B0C0E]/74 p-5 sm:p-7 md:p-8 border border-[#F4F3EF]/10 transition-colors duration-500 ${
                      isActive ? 'border-[#B89668]/45' : ''
                    } ${isReversed ? 'lg:order-1' : 'lg:order-2'}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <span className="font-mono text-[11px] tracking-[0.28em] uppercase text-[#B89668]">
                        Projeto {dev.index}
                      </span>
                      <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#8A8E96]">
                        {dev.typology}
                      </span>
                    </div>

                    <h3 className="font-display text-2xl sm:text-3xl md:text-4xl font-medium text-[#F4F3EF] mb-1.5">
                      {dev.name}
                    </h3>
                    <p className="font-serif italic text-base sm:text-lg text-[#D5C8B8] mb-4 sm:mb-5">
                      {dev.location}
                    </p>

                    <p className="text-sm text-[#F4F3EF]/80 leading-relaxed mb-6 font-light">
                      {dev.description}
                    </p>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-t border-b border-[#F4F3EF]/10 py-4 mb-6 font-mono text-[10px] uppercase">
                      <div>
                        <span className="block text-[#8A8E96] mb-1">Tipologia</span>
                        <span className="text-[#F4F3EF]">{dev.area}</span>
                      </div>
                      <div>
                        <span className="block text-[#8A8E96] mb-1">Altura</span>
                        <span className="text-[#F4F3EF]">{dev.floors}</span>
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <span className="block text-[#8A8E96] mb-1">Previsão</span>
                        <span className="text-[#B89668]">{dev.year}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openInquiry(`${dev.name} — ${dev.location}`)}
                      className="group inline-flex items-center gap-4 font-mono text-[11px] tracking-[0.24em] uppercase text-[#F4F3EF] hover:text-[#B89668] transition-colors"
                      data-cursor="DOSSIÊ"
                    >
                      Solicitar Dossiê Técnico
                      <span className="inline-block w-8 h-px bg-[#B89668] transition-all duration-300 group-hover:w-14" />
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        {/* ================================================================
            SEÇÃO 08 — CONTATO / ENCERRAMENTO
        ================================================================ */}
        <section
          id="contato"
          className="relative min-h-[90svh] flex flex-col justify-between px-5 sm:px-8 md:px-12 max-w-[1440px] mx-auto pt-24 pb-10"
        >
          <div className="my-auto max-w-2xl bg-[#0B0C0E]/80 p-5 sm:p-6 lg:p-0 lg:bg-transparent">
            <p className="gsap-reveal font-mono text-[10px] tracking-[0.32em] uppercase text-[#B89668] mb-4 sm:mb-5">
              08 — Encerramento
            </p>

            <h2 className="gsap-reveal font-display text-[clamp(2.1rem,5vw,4.6rem)] font-medium leading-[1.03] tracking-[-0.025em] text-[#F4F3EF] mb-6 sm:mb-8">
              Vamos construir o{' '}
              <span className="font-serif italic font-light text-[#D5C8B8]">
                próximo horizonte?
              </span>
            </h2>

            <p className="gsap-reveal text-sm sm:text-base md:text-lg text-[#F4F3EF]/78 max-w-lg leading-relaxed font-light mb-8 sm:mb-10">
              Agende uma visita privada ao nosso estúdio de arquitetura ou converse diretamente com
              nossa diretoria de incorporação.
            </p>

            <button
              type="button"
              onClick={() => openInquiry('')}
              className="gsap-reveal group relative inline-flex items-center gap-5 bg-[#B89668] text-[#0B0C0E] px-7 sm:px-9 py-4 sm:py-5 font-mono text-[11px] tracking-[0.26em] uppercase font-semibold hover:bg-[#D4B483] transition-all duration-300"
              data-cursor="CONTATO"
            >
              <span>INICIAR UM PROJETO</span>
              <span className="inline-block transition-transform duration-300 group-hover:translate-x-2">
                →
              </span>
            </button>
          </div>

          {/* Architectural Footer */}
          <footer className="mt-16 sm:mt-20 border-t border-[#F4F3EF]/12 pt-10 bg-gradient-to-t from-[#0B0C0E] via-[#0B0C0E]/94 to-[#0B0C0E]/80 -mx-5 px-5 sm:-mx-8 sm:px-8 md:-mx-12 md:px-12 pb-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-10">
              <div>
                <VertexLogo showSubtitle />
                <p className="mt-4 text-xs text-[#9C9FA6] leading-relaxed max-w-xs">
                  Arquitetura contemporânea, engenharia de precisão e empreendimentos de alto
                  padrão desenvolvidos para atravessar gerações.
                </p>
              </div>

              <div className="font-mono text-[11px] space-y-2">
                <p className="text-[#B89668] uppercase tracking-[0.24em] mb-3">Showroom &amp; Sede</p>
                <p className="text-[#F4F3EF]/88">Av. Brigadeiro Faria Lima, 4200</p>
                <p className="text-[#9C9FA6]">Itaim Bibi — São Paulo, SP</p>
                <p className="text-[#9C9FA6]">CEP 04538-132</p>
              </div>

              <div className="font-mono text-[11px] space-y-2">
                <p className="text-[#B89668] uppercase tracking-[0.24em] mb-3">Contato</p>
                <p>
                  <a
                    href="mailto:contato@vertexconstrutora.com.br"
                    className="text-[#F4F3EF]/88 hover:text-[#B89668] transition-colors break-all"
                  >
                    contato@vertexconstrutora.com.br
                  </a>
                </p>
                <p className="text-[#9C9FA6]">+55 11 3090-4800</p>
                <p className="text-[#9C9FA6]">Seg – Sex • 09h às 19h</p>
              </div>

              <div className="font-mono text-[11px] space-y-2">
                <p className="text-[#B89668] uppercase tracking-[0.24em] mb-3">Redes &amp; Imprensa</p>
                <ul className="space-y-2 text-[#F4F3EF]/80">
                  <li>
                    <a
                      href="#projetos"
                      onClick={(e) => {
                        e.preventDefault()
                        navigateTo('projetos')
                      }}
                      className="hover:text-[#B89668] transition-colors"
                    >
                      Instagram ↗
                    </a>
                  </li>
                  <li>
                    <a
                      href="#projetos"
                      onClick={(e) => {
                        e.preventDefault()
                        navigateTo('projetos')
                      }}
                      className="hover:text-[#B89668] transition-colors"
                    >
                      ArchDaily Profile ↗
                    </a>
                  </li>
                  <li>
                    <a
                      href="#projetos"
                      onClick={(e) => {
                        e.preventDefault()
                        navigateTo('projetos')
                      }}
                      className="hover:text-[#B89668] transition-colors"
                    >
                      LinkedIn ↗
                    </a>
                  </li>
                </ul>
              </div>
            </div>

            <div className="border-t border-[#F4F3EF]/12 pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-mono text-[10px] tracking-[0.18em] uppercase">
              <div className="flex flex-wrap items-center gap-3">
                <span className="px-2.5 py-1 border border-[#B89668]/50 text-[#B89668]">
                  Projeto de Portfólio
                </span>
                <span className="text-[#F4F3EF]">
                  Desenvolvido por Pedro Henrique Cadete
                </span>
              </div>
              <span className="text-[#8A8E96]">
                VERTEX CONSTRUTORA (CONCEITO) • THREE.JS • GSAP • REACT
              </span>
            </div>
          </footer>
        </section>
      </main>

      <ProjectModal
        isOpen={modalOpen}
        initialProject={selectedProject}
        onClose={() => setModalOpen(false)}
      />
    </div>
  )
}

export default App
