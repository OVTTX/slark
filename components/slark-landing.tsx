"use client"

import { useEffect, useRef, useState } from "react"
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion"
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpenCheck,
  Check,
  Compass,
  Layers,
  Menu,
  Radio,
  Smartphone,
  Sparkles,
  Users,
  X,
} from "lucide-react"

const WHATSAPP_DEMO =
  "https://wa.me/5511945699915?text=Ol%C3%A1!%20Gostaria%20de%20agendar%20uma%20demonstra%C3%A7%C3%A3o%20do%20M%C3%A9todo%20Slark%20para%20minha%20escola."
const SITE_URL = "https://slark.site"
const INSTAGRAM_URL = "https://instagram.com/larkedu"

const NAV_LINKS = [
  { href: "#metodo", label: "Método Slark" },
  { href: "#slark-live", label: "Slark Live" },
  { href: "#runaway", label: "Ecossistema Runaway" },
  { href: "#dashboard", label: "Dashboard" },
]

const SCROLL_STAGES = [
  { id: "01", label: "Visão Sistêmica" },
  { id: "02", label: "Transição" },
  { id: "03", label: "Método Slark" },
]

const METHOD_PILLARS = [
  {
    code: "01",
    title: "Diagnóstico Cognitivo por IA",
    description:
      "Mapeia padrões de raciocínio, atenção, criatividade e ritmo de aprendizagem de cada aluno sem padronizar mentes diferentes.",
  },
  {
    code: "02",
    title: "Trilhas Adaptativas & Quartetos",
    description:
      "Combina perfis complementares em equipes estratégicas e ajusta desafios, revisões e aprofundamentos conforme a evolução real.",
  },
  {
    code: "03",
    title: "Intervenção Pedagógica Precisa",
    description:
      "Transforma sinais de frequência, engajamento e desempenho em ações práticas para professores e coordenação antes que a lacuna cresça.",
  },
]

const ECOSYSTEM_CARDS = [
  {
    id: "app-slark",
    anchor: undefined,
    tag: "ESTUDANTES",
    title: "App Slark",
    subtitle: "Jornada personalizada na palma da mão.",
    description:
      "Trilhas interativas adaptadas por IA, boletim em tempo real, mural oficial de comunicados, rankings por turma e personalização da interface por conquistas.",
    highlights: [
      "Mapeamento contínuo de perfil de aprendizagem",
      "Trilhas, entregas e feedbacks em tempo real",
      "Gamificação positiva com temas e tipografias",
    ],
    icon: Smartphone,
  },
  {
    id: "aula-slark",
    anchor: undefined,
    tag: "EDUCADORES",
    title: "Aula Slark",
    subtitle: "Experiências ativas orientadas por dados.",
    description:
      "Suporte docente completo em sala: Termômetro de Engajamento em tempo real, chamada integrada com exportação/importação .XLSX e ferramentas nativas de mediação.",
    highlights: [
      "Termômetro de Engajamento por turma e aluno",
      "Chamada digital + planilhas Excel (.XLSX)",
      "Formação inteligente de grupos e cronômetro",
    ],
    icon: BookOpenCheck,
  },
  {
    id: "slark-live",
    anchor: "slark-live",
    tag: "TEMPO REAL · IA",
    title: "Slark Live",
    subtitle: "Quizzes e dinâmicas gamificadas em tempo real com adaptação por IA.",
    description:
      "Transforme revisões e diagnósticos em competições colaborativas ao vivo. Entrada instantânea por PIN, modo telão sem vazamento de gabarito e pódio automático.",
    highlights: [
      "Quizzes e torneios por equipes com entrada via PIN",
      "Adaptação de ritmo e análise imediata de acertos",
      "Pódio em tempo real integrado à pontuação da turma",
    ],
    icon: Radio,
    featured: true,
  },
  {
    id: "dashboard-admin",
    anchor: "dashboard",
    tag: "GESTÃO B2B",
    title: "Dashboard Administrativo",
    subtitle: "Métricas e visão estratégica para gestores e escolas B2B.",
    description:
      "Visão executiva da escola inteira: Radar de Atenção para prevenção de evasão, Ficha 360° imprimível em PDF, cadastro em lote por Planilha Nativa e gestão financeira.",
    highlights: [
      "Radar de Atenção + Ficha 360° em PDF",
      "Planilha Nativa com importação CSV/XLSX",
      "Mural de Comunicados com confirmação de leitura",
    ],
    icon: BarChart3,
  },
]

const RUNAWAY_PLANS = [
  {
    name: "Slark Base",
    badge: "Essencial B2B",
    tagline:
      "Estrutura completa do Método Slark para iniciar a transformação pedagógica da escola.",
    priceNote: "Sob medida por aluno ativo",
    featured: false,
    ctaLabel: "Solicitar proposta Base",
    features: [
      "App Slark completo para todos os estudantes",
      "Aula Slark com Termômetro de Engajamento e chamadas .XLSX",
      "Trilhas personalizadas e mapeamento de perfis por IA",
      "Dashboard Administrativo com Planilha Nativa e Mural de Comunicados",
      "Suporte de implantação e treinamento inicial do corpo docente",
    ],
  },
  {
    name: "Slark Pro",
    badge: "Ecossistema Completo",
    tagline:
      "Potência máxima com Slark Live ao vivo, inteligência estratégica avançada e acompanhamento dedicado.",
    priceNote: "Plano recomendado para redes e colégios",
    featured: true,
    ctaLabel: "Agendar Demonstração Pro",
    features: [
      "Tudo do plano Slark Base incluso",
      "Slark Live ilimitado: quizzes, torneios e dinâmicas ao vivo com IA",
      "Radar de Atenção preditivo e Ficha 360° exportável em PDF",
      "Acompanhamento Docente consolidado e relatórios executivos B2B",
      "Material integrado do Ecossistema Runaway e consultoria pedagógica",
    ],
  },
]

function getScrollTop() {
  return Math.max(
    window.scrollY || 0,
    document.documentElement?.scrollTop || 0,
    document.body?.scrollTop || 0
  )
}

export default function SlarkLanding() {
  const heroRef = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const targetHeroProgressRef = useRef(0)
  const displayHeroProgressRef = useRef(0)

  const [navScrolled, setNavScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeStage, setActiveStage] = useState(0)
  const [heroInView, setHeroInView] = useState(true)
  const [videoReady, setVideoReady] = useState(false)

  // Global & Hero scroll MotionValues
  const pageRaw = useMotionValue(0)
  const heroRaw = useMotionValue(0)

  const smoothPageProgress = useSpring(pageRaw, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  })

  const heroProgress = useSpring(heroRaw, {
    stiffness: 130,
    damping: 26,
    mass: 0.22,
  })

  // Reverse-scrubbed video controller (duration -> 0) via rAF + lerp
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    let unlocked = false
    const unlockVideo = () => {
      if (unlocked) return
      unlocked = true
      const playPromise = video.play()
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            video.pause()
            if (Number.isFinite(video.duration) && video.duration > 0) {
              const p = displayHeroProgressRef.current
              video.currentTime = Math.max(
                0,
                Math.min(video.duration - 0.04, video.duration * (1 - p))
              )
            }
          })
          .catch(() => {
            // Autoplay/unlock blocked; browser still allows scrubbing on loaded video
          })
      }
    }

    const onLoadedMetadata = () => {
      if (Number.isFinite(video.duration) && video.duration > 0) {
        const p = targetHeroProgressRef.current
        displayHeroProgressRef.current = p
        video.currentTime = Math.max(
          0,
          Math.min(video.duration - 0.04, video.duration * (1 - p))
        )
        setVideoReady(true)
      }
    }

    const onCanPlay = () => {
      if (Number.isFinite(video.duration) && video.duration > 0) {
        setVideoReady(true)
      }
    }

    if (video.readyState >= 1) onLoadedMetadata()
    video.addEventListener("loadedmetadata", onLoadedMetadata)
    video.addEventListener("canplay", onCanPlay)
    window.addEventListener("touchstart", unlockVideo, { passive: true, once: true })
    window.addEventListener("pointerdown", unlockVideo, { passive: true, once: true })

    let rafId = 0
    const tick = () => {
      const target = targetHeroProgressRef.current
      const current = displayHeroProgressRef.current
      const next = current + (target - current) * 0.14
      const settled = Math.abs(target - next) < 0.0005 ? target : next
      displayHeroProgressRef.current = settled

      if (
        video.readyState >= 2 &&
        !video.seeking &&
        Number.isFinite(video.duration) &&
        video.duration > 0
      ) {
        // Reverse playback: scroll 0 -> 1 maps video.duration -> 0
        const maxTime = Math.max(0, video.duration - 0.04)
        const targetTime = Math.max(0, Math.min(maxTime, maxTime * (1 - settled)))
        if (Math.abs(video.currentTime - targetTime) > 0.018) {
          video.currentTime = targetTime
        }
      }

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(rafId)
      video.removeEventListener("loadedmetadata", onLoadedMetadata)
      video.removeEventListener("canplay", onCanPlay)
      window.removeEventListener("touchstart", unlockVideo)
      window.removeEventListener("pointerdown", unlockVideo)
    }
  }, [])

  // Scroll listener feeding global & hero progress (400vh container)
  useEffect(() => {
    let scrollRaf = 0

    const updateScroll = () => {
      scrollRaf = 0
      const scrollTop = getScrollTop()
      const viewportH = window.innerHeight || 1
      const docH = Math.max(
        document.documentElement.scrollHeight,
        document.body.scrollHeight
      )
      const maxScroll = Math.max(1, docH - viewportH)
      pageRaw.set(Math.min(1, Math.max(0, scrollTop / maxScroll)))

      const scrolled = scrollTop > 36
      setNavScrolled(scrolled)
      if (scrolled) setMobileMenuOpen(false)

      const heroEl = heroRef.current
      if (heroEl) {
        const rect = heroEl.getBoundingClientRect()
        const scrollableHero = Math.max(1, heroEl.offsetHeight - viewportH)
        const pHero = Math.min(1, Math.max(0, -rect.top / scrollableHero))
        targetHeroProgressRef.current = pHero
        heroRaw.set(pHero)
        setHeroInView(rect.bottom > viewportH * 0.25)

        if (pHero < 0.32) setActiveStage(0)
        else if (pHero < 0.74) setActiveStage(1)
        else setActiveStage(2)
      }
    }

    const onScroll = () => {
      if (!scrollRaf) scrollRaf = window.requestAnimationFrame(updateScroll)
    }

    updateScroll()
    window.addEventListener("scroll", onScroll, { passive: true, capture: true })
    window.addEventListener("resize", onScroll, { passive: true })
    return () => {
      if (scrollRaf) window.cancelAnimationFrame(scrollRaf)
      window.removeEventListener("scroll", onScroll, true)
      window.removeEventListener("resize", onScroll)
    }
  }, [heroRaw, pageRaw])

  // Gentle neutral contrast scrim (zero purple) so Liquid Glass remains luminous over the video
  const contentBackdropOpacity = useTransform(pageRaw, [0, 0.35, 0.6, 1], [0.16, 0.22, 0.42, 0.5])

  // Synchronized copy across 400vh descent:
  // 0% – 25%: Vista aérea
  const stage1Opacity = useTransform(heroProgress, [0, 0.18, 0.27], [1, 1, 0])
  const stage1Y = useTransform(heroProgress, [0, 0.27], [0, -40])

  // 35% – 65%: Transição durante a descida
  const stage2Opacity = useTransform(heroProgress, [0.32, 0.42, 0.58, 0.68], [0, 1, 1, 0])
  const stage2Y = useTransform(heroProgress, [0.32, 0.48, 0.68], [32, 0, -28])

  // 80% – 100%: Pouso exato no tabuleiro + CTAs
  const stage3Opacity = useTransform(heroProgress, [0.74, 0.85, 1], [0, 1, 1])
  const stage3Y = useTransform(heroProgress, [0.74, 0.86, 1], [32, 0, 0])

  // Vertical timeline progress bar
  const timelineScaleY = useTransform(heroProgress, [0, 1], [0.06, 1])

  return (
    <div
      className="relative min-h-screen text-white antialiased selection:bg-white/30 selection:text-white"
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif" }}
    >
      {/* Liquid Glass Design System (sem roxo) */}
      <style>{`
        .lg-surface {
          background: linear-gradient(
            135deg,
            rgba(255, 255, 255, 0.16) 0%,
            rgba(255, 255, 255, 0.06) 48%,
            rgba(255, 255, 255, 0.12) 100%
          ), rgba(8, 12, 16, 0.38);
          backdrop-filter: blur(28px) saturate(185%);
          -webkit-backdrop-filter: blur(28px) saturate(185%);
          border: 1px solid rgba(255, 255, 255, 0.24);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.42),
            inset 0 -1px 0 rgba(255, 255, 255, 0.08),
            0 20px 50px rgba(0, 0, 0, 0.34);
        }
        .lg-surface-strong {
          background: linear-gradient(
            140deg,
            rgba(255, 255, 255, 0.22) 0%,
            rgba(255, 255, 255, 0.08) 52%,
            rgba(255, 255, 255, 0.16) 100%
          ), rgba(8, 12, 16, 0.46);
          backdrop-filter: blur(34px) saturate(200%);
          -webkit-backdrop-filter: blur(34px) saturate(200%);
          border: 1px solid rgba(255, 255, 255, 0.34);
          box-shadow:
            inset 0 1.5px 0 rgba(255, 255, 255, 0.55),
            inset 0 -1px 0 rgba(255, 255, 255, 0.12),
            0 28px 70px rgba(0, 0, 0, 0.42);
        }
        .lg-pill {
          background: linear-gradient(
            135deg,
            rgba(255, 255, 255, 0.2) 0%,
            rgba(255, 255, 255, 0.07) 100%
          ), rgba(8, 12, 16, 0.34);
          backdrop-filter: blur(22px) saturate(180%);
          -webkit-backdrop-filter: blur(22px) saturate(180%);
          border: 1px solid rgba(255, 255, 255, 0.28);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.45),
            0 8px 24px rgba(0, 0, 0, 0.24);
        }
        .lg-btn-primary {
          background: linear-gradient(180deg, #ffffff 0%, #e7ecf2 100%);
          color: #090d14;
          border: 1px solid rgba(255, 255, 255, 0.9);
          box-shadow:
            inset 0 1px 0 #ffffff,
            0 10px 28px rgba(0, 0, 0, 0.32);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .lg-btn-primary:hover {
          transform: translateY(-1px);
          box-shadow:
            inset 0 1px 0 #ffffff,
            0 14px 36px rgba(0, 0, 0, 0.42);
        }
        .lg-btn-glass {
          background: linear-gradient(
            135deg,
            rgba(255, 255, 255, 0.2) 0%,
            rgba(255, 255, 255, 0.08) 100%
          ), rgba(8, 12, 16, 0.3);
          backdrop-filter: blur(20px) saturate(180%);
          -webkit-backdrop-filter: blur(20px) saturate(180%);
          color: #ffffff;
          border: 1px solid rgba(255, 255, 255, 0.3);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.4);
          transition: transform 0.2s ease, background 0.2s ease, border-color 0.2s ease;
        }
        .lg-btn-glass:hover {
          transform: translateY(-1px);
          border-color: rgba(255, 255, 255, 0.55);
          background: rgba(255, 255, 255, 0.22);
        }
      `}</style>

      {/* VÍDEO COMO FUNDO FIXO — Reproduz de trás para frente (vista aérea -> tabuleiro no gramado) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0A0E12]"
      >
        {/* Fallback instantâneo enquanto o vídeo carrega */}
        <img
          src="/landing/chess-aerial.jpg"
          alt=""
          className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ${
            videoReady ? "opacity-0" : "opacity-100"
          }`}
        />

        {/* Vídeo principal controlado ao contrário pelo scroll */}
        <video
          ref={videoRef}
          src="/landing/chess-descent.mp4"
          poster="/landing/chess-aerial.jpg"
          muted
          playsInline
          preload="auto"
          className="h-full w-full object-cover object-center"
        />

        {/* Véu neutro (sem roxo) apenas para contraste WCAG sobre o vídeo */}
        <motion.div
          style={{ opacity: contentBackdropOpacity }}
          className="absolute inset-0 bg-[#06090D]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/15 to-black/55" />
      </div>

      {/* Barra de progresso global fina no topo */}
      <motion.div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-50 h-[2.5px] origin-left bg-gradient-to-r from-white/50 via-white to-white/75 shadow-[0_0_12px_rgba(255,255,255,0.65)]"
        style={{ scaleX: smoothPageProgress }}
      />

      {/* 1. Navbar fixa minimalista em Liquid Glass */}
      <header className="fixed inset-x-0 top-0 z-40 px-4 pt-4 sm:px-8">
        <div
          className={`mx-auto flex max-w-7xl items-center justify-between rounded-full px-5 transition-all duration-300 sm:px-7 ${
            navScrolled
              ? "lg-surface-strong py-2.5"
              : "border border-white/15 bg-black/20 py-3.5 backdrop-blur-md"
          }`}
        >
          <a href="#topo" className="flex items-center gap-3 focus:outline-none">
            <img
              src="/landing/logo.svg"
              alt="Slark"
              width={104}
              height={22}
              className="h-5 w-auto sm:h-6"
            />
            <span className="hidden border-l border-white/25 pl-3 text-[11px] font-medium tracking-[0.16em] text-white/80 uppercase sm:inline">
              Educação
            </span>
          </a>

          <nav aria-label="Navegação principal" className="hidden items-center gap-7 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-white/85 transition-colors hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <a
              href="/login"
              className="rounded-full px-4 py-2 text-sm font-medium text-white/90 transition-colors hover:bg-white/15 hover:text-white"
            >
              Entrar
            </a>
            <a
              href={WHATSAPP_DEMO}
              target="_blank"
              rel="noreferrer"
              className="lg-btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold"
            >
              Agendar Demonstração
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>

          <button
            type="button"
            aria-label={mobileMenuOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="lg-pill inline-flex h-10 w-10 items-center justify-center rounded-full text-white md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="lg-surface-strong mx-auto mt-3 max-w-7xl rounded-3xl p-4 md:hidden"
            >
              <nav className="flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-2xl px-4 py-3 text-sm font-medium text-white/90 transition-colors hover:bg-white/15"
                  >
                    {link.label}
                  </a>
                ))}
                <div className="mt-3 flex flex-col gap-2 border-t border-white/15 pt-3">
                  <a
                    href="/login"
                    className="lg-btn-glass rounded-full px-4 py-2.5 text-center text-sm font-medium"
                  >
                    Entrar no app
                  </a>
                  <a
                    href={WHATSAPP_DEMO}
                    target="_blank"
                    rel="noreferrer"
                    className="lg-btn-primary inline-flex items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-semibold"
                  >
                    Agendar Demonstração
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* 2. Hero Scrollytelling (400vh — vídeo reproduzindo ao contrário: vista aérea -> tabuleiro) */}
      <section
        id="topo"
        ref={heroRef}
        aria-label="Apresentação Slark"
        className="relative z-10 h-[400vh] w-full"
      >
        <div className="sticky top-0 flex h-screen w-full items-center justify-center overflow-hidden px-5 sm:px-8">
          {/* 0% – 25% (Vista aérea) */}
          <motion.div
            style={{
              opacity: stage1Opacity,
              y: stage1Y,
              willChange: "transform, opacity",
            }}
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
          >
            <span className="lg-pill mb-6 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold tracking-[0.18em] text-white/95 uppercase">
              <Sparkles className="h-3.5 w-3.5 text-white" />
              Educação Personalizada por IA · Método Slark
            </span>
            <h1 className="max-w-4xl text-4xl font-bold tracking-[-0.035em] text-white drop-shadow-[0_6px_30px_rgba(0,0,0,0.6)] sm:text-6xl lg:text-7xl">
              Cada mente é um universo.
            </h1>
            <p className="mt-5 max-w-xl text-base font-medium leading-relaxed text-white/90 drop-shadow-[0_2px_14px_rgba(0,0,0,0.55)] sm:text-lg">
              Enxergue a estratégia por trás da aprendizagem personalizada.
            </p>

            <div className="mt-12 flex flex-col items-center gap-3">
              <span className="lg-pill rounded-full px-4 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-white/95 uppercase">
                Role para descer ao tabuleiro
              </span>
              <motion.div
                animate={{ y: [0, 7, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                className="lg-pill flex h-9 w-9 items-center justify-center rounded-full"
              >
                <ArrowDown className="h-4 w-4 text-white" />
              </motion.div>
            </div>
          </motion.div>

          {/* 35% – 65% (Durante a descida) */}
          <motion.div
            style={{
              opacity: stage2Opacity,
              y: stage2Y,
              willChange: "transform, opacity",
            }}
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
          >
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-[0.22em] text-white/85 uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.75)]">
                02 · Método Slark em Movimento
              </p>
              <h2 className="mt-4 text-3xl font-bold tracking-[-0.035em] text-white drop-shadow-[0_6px_30px_rgba(0,0,0,0.72)] sm:text-5xl">
                A Inteligência Artificial conecta cada estudante à sua melhor jornada.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm font-medium leading-relaxed text-white/90 drop-shadow-[0_2px_16px_rgba(0,0,0,0.72)] sm:text-base">
                Do panorama completo da escola até o ritmo, o perfil cognitivo e a próxima conquista de cada aluno — com o Método Slark.
              </p>
            </div>
          </motion.div>

          {/* 80% – 100% (Pouso exato no tabuleiro) */}
          <motion.div
            style={{
              opacity: stage3Opacity,
              y: stage3Y,
              willChange: "transform, opacity",
            }}
            className="absolute inset-0 flex flex-col items-center justify-end px-5 pb-16 text-center sm:px-8 sm:pb-20"
          >
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-[0.22em] text-white/85 uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.75)]">
                03 · Método Slark em Posição
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-[-0.035em] text-white drop-shadow-[0_6px_30px_rgba(0,0,0,0.75)] sm:text-5xl">
                Estratégia pedagógica viva para escolas que lideram o futuro.
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-sm font-medium leading-relaxed text-white/92 drop-shadow-[0_2px_18px_rgba(0,0,0,0.75)] sm:text-base">
                Conecte <strong className="font-semibold text-white">App Slark</strong>,{" "}
                <strong className="font-semibold text-white">Aula Slark</strong>,{" "}
                <strong className="font-semibold text-white">Slark Live</strong> e{" "}
                <strong className="font-semibold text-white">Dashboard Administrativo</strong> em um único ecossistema inteligente.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={WHATSAPP_DEMO}
                  target="_blank"
                  rel="noreferrer"
                  className="lg-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
                >
                  Agendar Demonstração
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <a
                  href="#metodo"
                  className="lg-btn-glass inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
                >
                  Conhecer o Método Slark
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </motion.div>

          {/* Indicador vertical das 3 etapas (Liquid Glass) */}
          <aside
            aria-label="Etapas da descida"
            className={`pointer-events-none fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 transition-opacity duration-300 lg:block xl:right-8 ${
              heroInView ? "opacity-100" : "opacity-0"
            }`}
          >
            <div className="lg-surface flex items-center gap-4 rounded-3xl px-4 py-4">
              <div className="flex flex-col gap-5 text-right">
                {SCROLL_STAGES.map((stage, idx) => {
                  const isActive = activeStage === idx
                  const isPassed = activeStage > idx
                  return (
                    <div
                      key={stage.id}
                      className={`transition-opacity duration-300 ${
                        isActive ? "opacity-100" : isPassed ? "opacity-70" : "opacity-40"
                      }`}
                    >
                      <div className="text-[10px] font-bold tracking-[0.2em] text-white/80 uppercase">
                        {stage.id}
                      </div>
                      <div className="text-xs font-semibold text-white">{stage.label}</div>
                    </div>
                  )
                })}
              </div>

              <div className="relative h-32 w-[3px] overflow-hidden rounded-full bg-white/20">
                <motion.div
                  style={{ scaleY: timelineScaleY, willChange: "transform" }}
                  className="absolute inset-x-0 top-0 h-full origin-top rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.8)]"
                />
              </div>
            </div>
          </aside>

          {/* Indicador mobile */}
          <div
            className={`lg-pill pointer-events-none fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-1.5 text-[11px] font-semibold text-white transition-opacity duration-300 lg:hidden ${
              heroInView ? "opacity-100" : "opacity-0"
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
            <span>
              {SCROLL_STAGES[activeStage].id} · {SCROLL_STAGES[activeStage].label}
            </span>
          </div>
        </div>
      </section>

      {/* 3. Seção Método Slark (Liquid Glass sobre o fundo do tabuleiro) */}
      <section id="metodo" className="relative z-10 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid items-stretch gap-8 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.55 }}
              className="flex flex-col justify-between py-2 lg:col-span-6"
            >
              <div>
                <span className="lg-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold tracking-[0.16em] text-white uppercase">
                  <Compass className="h-3.5 w-3.5" />
                  Método Slark
                </span>
                <h2 className="mt-6 text-3xl font-bold tracking-[-0.03em] text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.72)] sm:text-5xl">
                  Metodologia ativa onde a IA amplifica o olhar humano.
                </h2>
                <p className="mt-5 text-base font-medium leading-relaxed text-white/90 drop-shadow-[0_2px_16px_rgba(0,0,0,0.7)] sm:text-lg">
                  No <strong className="font-semibold text-white">Método Slark</strong>, cada estudante deixa de ser uma média estatística. Nossa Inteligência Artificial organiza perfis cognitivos, adapta trilhas de estudo e apoia o professor com dados claros — preservando o protagonismo humano em sala de aula.
                </p>
              </div>

              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                {[
                  { value: "4 perfis", label: "Mapeamento cognitivo complementar" },
                  { value: "100%", label: "Integrado à rotina docente e gestora" },
                  { value: "Tempo real", label: "Engajamento, trilhas e intervenções" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="lg-surface rounded-2xl p-4"
                  >
                    <div className="text-xl font-bold tracking-tight text-white">
                      {stat.value}
                    </div>
                    <div className="mt-1 text-xs leading-snug text-white/80">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="lg-surface flex flex-col justify-between rounded-[36px] p-7 sm:p-10 lg:col-span-6"
            >
              <div className="flex items-center justify-between border-b border-white/15 pb-4">
                <span className="text-xs font-semibold tracking-[0.18em] text-white/85 uppercase">
                  Arquitetura da Aprendizagem
                </span>
                <span className="lg-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-white">
                  <Users className="h-3 w-3" />
                  IA + Sala Ativa
                </span>
              </div>

              <div className="mt-6 space-y-4">
                {METHOD_PILLARS.map((pillar) => (
                  <div
                    key={pillar.code}
                    className="rounded-2xl border border-white/20 bg-black/25 p-5 backdrop-blur-xl transition-colors hover:border-white/40 hover:bg-black/35"
                  >
                    <div className="flex items-start gap-4">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/30 bg-white/15 text-xs font-bold text-white">
                        {pillar.code}
                      </span>
                      <div>
                        <h3 className="text-base font-semibold text-white">
                          {pillar.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-white/80">
                          {pillar.description}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 4. Ecossistema do Produto (Grid de 4 Cards Liquid Glass) */}
      <section id="ecossistema" className="relative z-10 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.55 }}
            className="max-w-2xl"
          >
            <span className="lg-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold tracking-[0.16em] text-white uppercase">
              <Layers className="h-3.5 w-3.5" />
              Ecossistema do Produto
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-[-0.03em] text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.72)] sm:text-5xl">
              Quatro frentes conectadas em tempo real.
            </h2>
            <p className="mt-4 text-base font-medium leading-relaxed text-white/90 drop-shadow-[0_2px_16px_rgba(0,0,0,0.7)] sm:text-lg">
              Do estudante ao mantenedor, cada interface foi desenhada para eliminar ruído operacional e elevar o engajamento real.
            </p>
          </motion.div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {ECOSYSTEM_CARDS.map((card, index) => {
              const Icon = card.icon
              return (
                <motion.article
                  key={card.id}
                  id={card.anchor}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.5, delay: index * 0.06 }}
                  className={`group flex flex-col rounded-[34px] p-7 transition-transform duration-300 hover:-translate-y-1 sm:p-9 ${
                    card.featured ? "lg-surface-strong" : "lg-surface"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="lg-pill rounded-full px-3 py-1 text-[11px] font-semibold tracking-[0.16em] text-white uppercase">
                      {card.tag}
                    </span>
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/25 bg-white/15 text-white transition-transform duration-300 group-hover:scale-105">
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>

                  <h3 className="mt-6 text-2xl font-bold tracking-[-0.025em] text-white sm:text-3xl">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm font-semibold text-white/95 sm:text-base">
                    {card.subtitle}
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-white/80">
                    {card.description}
                  </p>

                  <ul className="mt-6 space-y-2.5 border-t border-white/15 pt-5">
                    {card.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-xs text-white/90 sm:text-sm"
                      >
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-white" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </motion.article>
              )
            })}
          </div>
        </div>
      </section>

      {/* 5. Planos — Ecossistema Runaway (Slark Base vs Slark Pro em Liquid Glass) */}
      <section id="runaway" className="relative z-10 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.55 }}
            className="mx-auto max-w-2xl text-center"
          >
            <span className="lg-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold tracking-[0.16em] text-white uppercase">
              Ecossistema Runaway
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-[-0.03em] text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.72)] sm:text-5xl">
              Planos desenhados para o momento da sua instituição.
            </h2>
            <p className="mt-4 text-base font-medium leading-relaxed text-white/90 drop-shadow-[0_2px_16px_rgba(0,0,0,0.7)] sm:text-lg">
              Escolha entre <strong className="font-semibold text-white">Slark Base</strong> e{" "}
              <strong className="font-semibold text-white">Slark Pro</strong> — transparência total por estudante ativo e implantação acompanhada.
            </p>
          </motion.div>

          <div className="mx-auto mt-10 grid max-w-5xl gap-6 lg:grid-cols-2">
            {RUNAWAY_PLANS.map((plan, idx) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                className={`flex flex-col justify-between rounded-[36px] p-8 sm:p-10 ${
                  plan.featured ? "lg-surface-strong ring-1 ring-white/40" : "lg-surface"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-2xl font-bold tracking-tight text-white">
                      {plan.name}
                    </h3>
                    <span
                      className={`rounded-full px-3.5 py-1 text-xs font-semibold ${
                        plan.featured
                          ? "bg-white text-[#090d14]"
                          : "border border-white/25 bg-white/10 text-white"
                      }`}
                    >
                      {plan.badge}
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-white/85">
                    {plan.tagline}
                  </p>

                  <div className="mt-6 border-y border-white/15 py-4 text-xs font-semibold tracking-wide text-white/90 uppercase">
                    {plan.priceNote}
                  </div>

                  <ul className="mt-6 space-y-3.5">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-3 text-sm text-white/90"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/15 text-white">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={WHATSAPP_DEMO}
                  target="_blank"
                  rel="noreferrer"
                  className={`mt-9 inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold ${
                    plan.featured ? "lg-btn-primary" : "lg-btn-glass"
                  }`}
                >
                  {plan.ctaLabel}
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. CTA Final & Footer em Liquid Glass */}
      <footer id="contato" className="relative z-10 pt-16 pb-12">
        <div className="mx-auto max-w-5xl px-5 sm:px-8">
          <div className="lg-surface-strong relative overflow-hidden rounded-[40px] px-7 py-14 text-center sm:px-14 sm:py-20">
            <svg
              aria-hidden="true"
              viewBox="0 0 900 420"
              fill="none"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
            >
              <circle cx="450" cy="210" r="140" stroke="white" strokeOpacity="0.45" strokeWidth="1" />
              <circle cx="450" cy="210" r="230" stroke="white" strokeOpacity="0.3" strokeWidth="1" strokeDasharray="4 8" />
              <circle cx="450" cy="210" r="330" stroke="white" strokeOpacity="0.18" strokeWidth="0.75" />
              <circle cx="310" cy="210" r="3" fill="white" />
              <circle cx="680" cy="210" r="3" fill="white" />
              <circle cx="450" cy="70" r="3" fill="white" />
            </svg>

            <div className="relative">
              <span className="lg-pill inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold tracking-[0.18em] text-white uppercase">
                Método Slark
              </span>
              <h2 className="mt-6 text-3xl font-bold tracking-[-0.035em] text-white sm:text-5xl lg:text-6xl">
                Leve o Método Slark para sua escola.
              </h2>
              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
                Agende uma demonstração estratégica com nosso time e descubra como a personalização por IA transforma engajamento, desempenho e gestão escolar.
              </p>

              <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
                <a
                  href={WHATSAPP_DEMO}
                  target="_blank"
                  rel="noreferrer"
                  className="lg-btn-primary inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold"
                >
                  Agendar Demonstração
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <a
                  href="/login"
                  className="lg-btn-glass inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold"
                >
                  Entrar na plataforma
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-7xl px-5 sm:px-8">
          <div className="lg-surface flex flex-col items-center justify-between gap-5 rounded-3xl px-6 py-5 sm:flex-row">
            <div className="flex items-center gap-3">
              <img src="/landing/logo.svg" alt="Slark" width={92} height={20} className="h-5 w-auto" />
              <span className="text-xs text-white/75">
                © {new Date().getFullYear()} Slark Educação. Cada mente é um universo.
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-semibold text-white/85">
              <a href={SITE_URL} target="_blank" rel="noreferrer" className="transition-colors hover:text-white">
                slark.site ↗
              </a>
              <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="transition-colors hover:text-white">
                @larkedu ↗
              </a>
              <a href={WHATSAPP_DEMO} target="_blank" rel="noreferrer" className="transition-colors hover:text-white">
                WhatsApp ↗
              </a>
              <a href="/documentacao" className="transition-colors hover:text-white">
                Documentação
              </a>
              <a href="/login" className="transition-colors hover:text-white">
                Entrar no app ↗
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
