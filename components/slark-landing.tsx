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
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpenCheck,
  Check,
  Plus,
  Radio,
  Smartphone,
} from "lucide-react"
import { SlarkHeader } from "./ui/slark-header"

const WHATSAPP_DEMO =
  "https://wa.me/5511945699915?text=Ol%C3%A1!%20Gostaria%20de%20agendar%20uma%20demonstra%C3%A7%C3%A3o%20do%20M%C3%A9todo%20Slark%20para%20minha%20escola."
const SITE_URL = "https://slark.site"
const INSTAGRAM_URL = "https://instagram.com/larkedu"

const MARQUEE_ITEMS = [
  "MÉTODO SLARK",
  "APP SLARK",
  "AULA SLARK",
  "SLARK LIVE",
  "ECOSSISTEMA RUNAWAY",
  "DASHBOARD ADMINISTRATIVO",
  "RADAR DE ATENÇÃO",
  "FICHA 360° EM PDF",
  "PLANILHA NATIVA .XLSX",
  "TERMÔMETRO DE ENGAJAMENTO",
]

const ECOSYSTEM_SHOWCASE = [
  {
    id: "app-slark",
    anchor: undefined,
    index: "01",
    category: "EXPERIÊNCIA DO ESTUDANTE",
    title: "App Slark",
    subtitle: "Jornada personalizada na palma da mão.",
    description:
      "Mapeamento contínuo de perfil de aprendizagem por IA, trilhas interativas, boletim em tempo real, mural oficial de comunicados e personalização de temas e tipografias por conquistas.",
    metrics: [
      { label: "Perfis cognitivos", value: "4 dimensões" },
      { label: "Engajamento", value: "Gamificação ativa" },
    ],
    tags: ["Trilhas IA", "Quartetos", "Boletim", "Estilos"],
    icon: Smartphone,
  },
  {
    id: "aula-slark",
    anchor: undefined,
    index: "02",
    category: "ROTINA DOCENTE",
    title: "Aula Slark",
    subtitle: "Experiências ativas orientadas por dados.",
    description:
      "Termômetro de Engajamento por turma, chamada integrada com exportação e importação em Excel (.XLSX), sorteador, formação estratégica de grupos e cronômetro nativo de sala.",
    metrics: [
      { label: "Chamada & Diário", value: "Nativo + .XLSX" },
      { label: "Leitura de turma", value: "Tempo real" },
    ],
    tags: ["Termômetro", "Chamada .XLSX", "Ferramentas", "IA Docente"],
    icon: BookOpenCheck,
  },
  {
    id: "slark-live",
    anchor: "slark-live",
    index: "03",
    category: "DINÂMICAS AO VIVO · IA",
    title: "Slark Live",
    subtitle: "Quizzes e dinâmicas gamificadas em tempo real.",
    description:
      "Transforme revisões e diagnósticos em competições colaborativas por equipe. Entrada instantânea por PIN, modo telão protegido contra vazamento de gabarito e pódio automático.",
    metrics: [
      { label: "Entrada em sala", value: "PIN instantâneo" },
      { label: "Formato", value: "Quizzes & Torneios" },
    ],
    tags: ["Tempo Real", "Modo Telão", "Pódio Automático", "PIN"],
    icon: Radio,
    featured: true,
  },
  {
    id: "dashboard-admin",
    anchor: "dashboard",
    index: "04",
    category: "GESTÃO ESCOLAR B2B",
    title: "Dashboard Administrativo",
    subtitle: "Visão estratégica da escola inteira em um lugar.",
    description:
      "Radar de Atenção para antecipar riscos de evasão, Ficha 360° imprimível em PDF, Planilha Nativa para cadastrar turmas inteiras via CSV/XLSX, Mural de Comunicados e controle financeiro.",
    metrics: [
      { label: "Diagnóstico", value: "Radar + Ficha 360°" },
      { label: "Operação", value: "CSV / XLSX nativo" },
    ],
    tags: ["Radar de Atenção", "Ficha 360° PDF", "Comunicados", "Financeiro"],
    icon: BarChart3,
  },
]

const METHOD_SERVICES = [
  {
    code: "01",
    title: "Diagnóstico Cognitivo por IA",
    scope: "Mapeamento individual",
    description:
      "Identifica como cada estudante observa, analisa, cria e resolve problemas — eliminando o ensino padronizado que nivela a turma por baixo.",
  },
  {
    code: "02",
    title: "Formação Estratégica de Quartetos",
    scope: "Colaboração complementar",
    description:
      "Agrupa perfis complementares em equipes onde cada estudante ocupa um papel real, elevando autonomia, pertencimento e resultado coletivo.",
  },
  {
    code: "03",
    title: "Trilhas Adaptativas & Slark Live",
    scope: "Ritmo vivo de sala",
    description:
      "Conecta conteúdos, trabalhos e dinâmicas ao vivo ao ritmo de cada turma, oferecendo dados imediatos para intervenções antes da prova.",
  },
  {
    code: "04",
    title: "Inteligência para Direção e Coordenação",
    scope: "Prevenção e gestão B2B",
    description:
      "Cruza frequência, boletim e entregas no Radar de Atenção e gera a Ficha 360° em PDF pronta para conselhos de classe e reuniões com famílias.",
  },
]

const PROCESS_STEPS = [
  {
    step: "01",
    timing: "Dias 1–3",
    title: "Importação & Estruturação",
    description:
      "Subimos salas, alunos e professores em minutos usando nossa Planilha Nativa com importação direta de CSV e Excel (.XLSX).",
  },
  {
    step: "02",
    timing: "Semana 1",
    title: "Ativação Docente & Mapeamento",
    description:
      "Formação prática para o corpo docente, primeiros diagnósticos do Método Slark e formação inteligente dos quartetos por turma.",
  },
  {
    step: "03",
    timing: "Contínuo",
    title: "Operação Viva & Evolução",
    description:
      "Acompanhamento em tempo real pelo Dashboard Administrativo, Radar de Atenção, Slark Live em sala e relatórios executivos para a gestão.",
  },
]

const RUNAWAY_PLANS = [
  {
    name: "Slark Base",
    badge: "Essencial B2B",
    tagline:
      "Estrutura completa do Método Slark para iniciar a transformação pedagógica da sua escola.",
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

const FAQ_ITEMS = [
  {
    q: "Quanto tempo leva para implantar a Slark na escola?",
    a: "A ativação técnica acontece em poucos dias: basta importar turmas e alunos via Planilha Nativa (.CSV ou .XLSX) e realizar o encontro de onboarding com professores e coordenação.",
  },
  {
    q: "A IA substitui o professor em sala de aula?",
    a: "Não. No Método Slark, a Inteligência Artificial elimina trabalho braçal e revela padrões de aprendizagem em tempo real para que o professor tenha mais contexto e tempo para mediar cada estudante.",
  },
  {
    q: "Qual a diferença entre Slark Base e Slark Pro no Ecossistema Runaway?",
    a: "O Slark Base entrega toda a fundação do Método Slark (App Slark, Aula Slark, Dashboard Administrativo e planilhas). O Slark Pro acrescenta Slark Live ilimitado, Radar de Atenção preditivo, Ficha 360° em PDF e consultoria pedagógica contínua.",
  },
  {
    q: "Conseguimos importar alunos e presenças de planilhas que já usamos?",
    a: "Sim. Tanto o cadastro em lote de alunos quanto o histórico de presenças aceitam colagem direta do Excel/Google Sheets ou upload de arquivos .XLSX e .CSV, além de exportação pronta para relatórios.",
  },
  {
    q: "Como funciona o acesso para gestores, professores e alunos?",
    a: "Cada perfil entra pela mesma plataforma com seu painel dedicado: Dashboard Administrativo para a diretoria, Aula Slark para educadores e App Slark para os estudantes, tanto no computador quanto no celular.",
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

  const [videoReady, setVideoReady] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(0)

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
          .catch(() => {})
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

      const heroEl = heroRef.current
      if (heroEl) {
        const rect = heroEl.getBoundingClientRect()
        const scrollableHero = Math.max(1, heroEl.offsetHeight - viewportH)
        const pHero = Math.min(1, Math.max(0, -rect.top / scrollableHero))
        targetHeroProgressRef.current = pHero
        heroRaw.set(pHero)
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

  // Gentle neutral contrast scrim keeping aerial view bright & crisp, deepening slightly below hero
  const contentBackdropOpacity = useTransform(pageRaw, [0, 0.25, 0.45, 1], [0.06, 0.14, 0.42, 0.5])

  // Synchronized copy across 400vh descent:
  const stage1Opacity = useTransform(heroProgress, [0, 0.18, 0.27], [1, 1, 0])
  const stage1Y = useTransform(heroProgress, [0, 0.27], [0, -40])

  const stage2Opacity = useTransform(heroProgress, [0.32, 0.42, 0.58, 0.68], [0, 1, 1, 0])
  const stage2Y = useTransform(heroProgress, [0.32, 0.48, 0.68], [32, 0, -28])

  const stage3Opacity = useTransform(heroProgress, [0.74, 0.85, 1], [0, 1, 1])
  const stage3Y = useTransform(heroProgress, [0.74, 0.86, 1], [32, 0, 0])

  return (
    <div
      className="relative min-h-screen text-white antialiased selection:bg-white/30 selection:text-white"
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif" }}
    >
      {/* Liquid Glass & Studio Marquee Styles */}
      <style>{`
        .lg-surface {
          background: linear-gradient(
            135deg,
            rgba(255, 255, 255, 0.16) 0%,
            rgba(255, 255, 255, 0.06) 48%,
            rgba(255, 255, 255, 0.12) 100%
          ), rgba(8, 12, 16, 0.4);
          backdrop-filter: blur(28px) saturate(185%);
          -webkit-backdrop-filter: blur(28px) saturate(185%);
          border: 1px solid rgba(255, 255, 255, 0.22);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.4),
            inset 0 -1px 0 rgba(255, 255, 255, 0.08),
            0 20px 50px rgba(0, 0, 0, 0.34);
        }
        .lg-surface-strong {
          background: linear-gradient(
            140deg,
            rgba(255, 255, 255, 0.22) 0%,
            rgba(255, 255, 255, 0.08) 52%,
            rgba(255, 255, 255, 0.16) 100%
          ), rgba(8, 12, 16, 0.48);
          backdrop-filter: blur(34px) saturate(200%);
          -webkit-backdrop-filter: blur(34px) saturate(200%);
          border: 1px solid rgba(255, 255, 255, 0.34);
          box-shadow:
            inset 0 1.5px 0 rgba(255, 255, 255, 0.52),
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
        @keyframes slark-marquee {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        .slark-marquee-track {
          display: flex;
          width: max-content;
          animation: slark-marquee 34s linear infinite;
          will-change: transform;
        }
        .slark-marquee-track:hover {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .slark-marquee-track {
            animation: none;
          }
        }
      `}</style>

      {/* VÍDEO COMO FUNDO FIXO — Animação do xadrez (vista aérea -> pouso no tabuleiro) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0A0E12]"
      >
        <img
          src="/landing/chess-aerial.jpg"
          alt=""
          className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ${
            videoReady ? "opacity-0" : "opacity-100"
          }`}
        />
        <video
          ref={videoRef}
          src="/landing/chess-descent.mp4"
          poster="/landing/chess-aerial.jpg"
          muted
          playsInline
          preload="auto"
          className="h-full w-full object-cover object-center"
        />
        <motion.div
          style={{ opacity: contentBackdropOpacity }}
          className="absolute inset-0 bg-[#06090D]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/35" />
      </div>

      {/* Barra de progresso global fina no topo */}
      <motion.div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-50 h-[2.5px] origin-left bg-gradient-to-r from-white/50 via-white to-white/75 shadow-[0_0_12px_rgba(255,255,255,0.65)]"
        style={{ scaleX: smoothPageProgress }}
      />

      {/* 1. Navbar unificada em Liquid Glass */}
      <SlarkHeader />

      {/* 2. Hero Scrollytelling (400vh — vídeo reproduzindo ao contrário: vista aérea -> tabuleiro) */}
      <section
        id="topo"
        ref={heroRef}
        aria-label="Apresentação Slark"
        className="relative z-10 h-[400vh] w-full"
      >
        <div className="sticky top-0 flex h-screen w-full items-center justify-center overflow-hidden px-5 sm:px-8">
          {/* 0% – 25% (Primeira tela exata do design) */}
          <motion.div
            style={{
              opacity: stage1Opacity,
              y: stage1Y,
              willChange: "transform, opacity",
            }}
            className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
          >
            <h1 className="max-w-4xl text-4xl font-medium italic tracking-[-0.025em] text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.65)] sm:text-6xl lg:text-[68px]">
              Cada mente é um universo.
            </h1>
            <p className="mt-3 max-w-xl text-base font-normal italic text-white/95 drop-shadow-[0_2px_16px_rgba(0,0,0,0.7)] sm:text-xl">
              A escola não deixa-os igual, ela os une.
            </p>
            <a
              href={WHATSAPP_DEMO}
              target="_blank"
              rel="noreferrer"
              className="lg-btn-glass mt-6 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-medium"
            >
              Agendar demo
              <ArrowRight className="h-4 w-4" />
            </a>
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
                Método Slark em Movimento
              </p>
              <h2 className="mt-4 text-3xl font-medium italic tracking-[-0.03em] text-white drop-shadow-[0_6px_30px_rgba(0,0,0,0.72)] sm:text-5xl">
                A Inteligência Artificial conecta cada estudante à sua melhor jornada.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm font-medium leading-relaxed text-white/90 drop-shadow-[0_2px_16px_rgba(0,0,0,0.72)] sm:text-base">
                Do panorama completo da escola até o ritmo, o perfil cognitivo e a próxima conquista de cada aluno.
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
                Método Slark em Posição
              </p>
              <h2 className="mt-3 text-3xl font-medium italic tracking-[-0.03em] text-white drop-shadow-[0_6px_30px_rgba(0,0,0,0.75)] sm:text-5xl">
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
                  href="#ecossistema"
                  className="lg-btn-glass inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
                >
                  Explorar Ecossistema
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 3. Studio Ticker / Faixa contínua de capacidades */}
      <div
        aria-hidden="true"
        className="relative z-10 overflow-hidden border-y border-white/15 bg-black/25 py-4 backdrop-blur-xl"
      >
        <div className="slark-marquee-track items-center gap-10">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
            <span
              key={`${item}-${i}`}
              className="flex items-center gap-10 text-[11px] font-semibold tracking-[0.26em] text-white/80 uppercase"
            >
              <span>{item}</span>
              <span className="h-1 w-1 rounded-full bg-white/40" />
            </span>
          ))}
        </div>
      </div>

      {/* 4. Selected Ecosystem Showcase (estilo Design Studio — 4 frentes em destaque) */}
      <section id="ecossistema" className="relative z-10 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.55 }}
              className="max-w-2xl"
            >
              <p className="text-xs font-semibold tracking-[0.22em] text-white/75 uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.7)]">
                01 / Ecossistema do Produto
              </p>
              <h2 className="mt-4 text-3xl font-medium italic tracking-[-0.03em] text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.72)] sm:text-5xl lg:text-6xl">
                Quatro frentes desenhadas para funcionar como uma só.
              </h2>
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="max-w-sm text-sm font-medium leading-relaxed text-white/85 drop-shadow-[0_2px_14px_rgba(0,0,0,0.7)] sm:text-base"
            >
              Do estudante à diretoria, cada ferramenta elimina atrito operacional e transforma dados em movimento pedagógico.
            </motion.p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-2">
            {ECOSYSTEM_SHOWCASE.map((item, idx) => {
              const Icon = item.icon
              return (
                <motion.article
                  key={item.id}
                  id={item.anchor}
                  initial={{ opacity: 0, y: 26 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.55, delay: idx * 0.06 }}
                  className={`group flex flex-col justify-between rounded-[34px] p-7 transition-transform duration-300 hover:-translate-y-1.5 sm:p-9 ${
                    item.featured ? "lg-surface-strong ring-1 ring-white/35" : "lg-surface"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs text-white/60">{item.index}</span>
                        <span className="text-[11px] font-semibold tracking-[0.18em] text-white/80 uppercase">
                          {item.category}
                        </span>
                      </div>
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/25 bg-white/12 text-white transition-transform duration-300 group-hover:scale-105">
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>

                    <h3 className="mt-7 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-4xl">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-base font-medium italic text-white/90">
                      {item.subtitle}
                    </p>
                    <p className="mt-4 text-sm leading-relaxed text-white/80">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-8">
                    {/* Studio telemetry strip */}
                    <div className="grid grid-cols-2 gap-3 border-y border-white/15 py-4">
                      {item.metrics.map((metric) => (
                        <div key={metric.label}>
                          <div className="text-[11px] font-medium tracking-wider text-white/60 uppercase">
                            {metric.label}
                          </div>
                          <div className="mt-1 text-sm font-semibold text-white">
                            {metric.value}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2">
                      {item.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium text-white/90"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </motion.article>
              )
            })}
          </div>
        </div>
      </section>

      {/* 5. Serviços & Metodologia — Método Slark (lista editorial numerada estilo Design Studio) */}
      <section id="metodo" className="relative z-10 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.55 }}
              className="lg:col-span-5"
            >
              <p className="text-xs font-semibold tracking-[0.22em] text-white/75 uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.7)]">
                02 / Método Slark
              </p>
              <h2 className="mt-4 text-3xl font-medium italic tracking-[-0.03em] text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.72)] sm:text-5xl">
                Metodologia ativa onde a IA amplifica o olhar humano.
              </h2>
              <p className="mt-5 text-base font-medium leading-relaxed text-white/88 drop-shadow-[0_2px_16px_rgba(0,0,0,0.7)]">
                Cada estudante deixa de ser uma média estatística. Organizamos perfis cognitivos, trilhas adaptativas e dados claros para professores e gestores.
              </p>

              <div className="mt-8 grid grid-cols-3 gap-3">
                {[
                  { value: "4", label: "Perfis cognitivos" },
                  { value: "100%", label: "Rotina integrada" },
                  { value: "Real", label: "Dados ao vivo" },
                ].map((stat) => (
                  <div key={stat.label} className="lg-surface rounded-2xl p-4">
                    <div className="text-2xl font-semibold tracking-tight text-white">
                      {stat.value}
                    </div>
                    <div className="mt-1 text-[11px] leading-snug text-white/75">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Numbered editorial service rows */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="lg-surface rounded-[34px] p-6 sm:p-9 lg:col-span-7"
            >
              <div className="divide-y divide-white/15">
                {METHOD_SERVICES.map((service) => (
                  <div
                    key={service.code}
                    className="group py-6 first:pt-1 last:pb-1"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-baseline sm:justify-between">
                      <div className="flex items-baseline gap-4">
                        <span className="font-mono text-xs text-white/55">
                          {service.code}
                        </span>
                        <h3 className="text-xl font-semibold tracking-[-0.02em] text-white transition-transform duration-200 group-hover:translate-x-1 sm:text-2xl">
                          {service.title}
                        </h3>
                      </div>
                      <span className="text-[11px] font-semibold tracking-[0.16em] text-white/65 uppercase">
                        {service.scope}
                      </span>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-white/80 sm:pl-9">
                      {service.description}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 6. Processo de Implantação (3 etapas horizontais estilo Design Studio) */}
      <section className="relative z-10 py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.55 }}
            className="max-w-2xl"
          >
            <p className="text-xs font-semibold tracking-[0.22em] text-white/75 uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.7)]">
              03 / Processo
            </p>
            <h2 className="mt-4 text-3xl font-medium italic tracking-[-0.03em] text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.72)] sm:text-5xl">
              Da importação das turmas à escola operando em ritmo Slark.
            </h2>
          </motion.div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {PROCESS_STEPS.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                className="lg-surface flex flex-col justify-between rounded-[32px] p-7 sm:p-8"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-2xl font-light text-white/80">
                      {item.step}
                    </span>
                    <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wider text-white/90 uppercase">
                      {item.timing}
                    </span>
                  </div>
                  <h3 className="mt-6 text-xl font-semibold tracking-[-0.02em] text-white">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/80">
                    {item.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Planos — Ecossistema Runaway (Slark Base vs Slark Pro) */}
      <section id="runaway" className="relative z-10 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.55 }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="text-xs font-semibold tracking-[0.22em] text-white/75 uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.7)]">
              04 / Ecossistema Runaway
            </p>
            <h2 className="mt-4 text-3xl font-medium italic tracking-[-0.03em] text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.72)] sm:text-5xl">
              Planos desenhados para o momento da sua instituição.
            </h2>
            <p className="mt-4 text-base font-medium leading-relaxed text-white/90 drop-shadow-[0_2px_16px_rgba(0,0,0,0.7)] sm:text-lg">
              Escolha entre <strong className="font-semibold text-white">Slark Base</strong> e{" "}
              <strong className="font-semibold text-white">Slark Pro</strong> — transparência total por estudante ativo e implantação acompanhada.
            </p>
          </motion.div>

          <div className="mx-auto mt-12 grid max-w-5xl gap-6 lg:grid-cols-2">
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
                    <h3 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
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

      {/* 8. FAQ Interativo (estilo Design Studio) */}
      <section className="relative z-10 py-20 sm:py-28">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.55 }}
            className="text-center"
          >
            <p className="text-xs font-semibold tracking-[0.22em] text-white/75 uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.7)]">
              05 / Perguntas Frequentes
            </p>
            <h2 className="mt-4 text-3xl font-medium italic tracking-[-0.03em] text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.72)] sm:text-5xl">
              Tudo o que gestores perguntam antes de começar.
            </h2>
          </motion.div>

          <div className="lg-surface mt-12 divide-y divide-white/15 rounded-[34px] px-6 py-2 sm:px-9">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx
              return (
                <div key={item.q} className="py-5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                  >
                    <span className="text-base font-semibold text-white sm:text-lg">
                      {item.q}
                    </span>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition-transform duration-300 ${
                        isOpen ? "rotate-45" : ""
                      }`}
                    >
                      <Plus className="h-4 w-4" />
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: "easeOut" }}
                        className="overflow-hidden"
                      >
                        <p className="pt-3 pr-10 text-sm leading-relaxed text-white/80 sm:text-base">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 9. CTA Final & Footer em vidro fosco full-bleed (sem caixa no CTA nem retângulo no rodapé) */}
      <footer
        id="contato"
        className="relative z-10 mt-16 border-t border-white/25 bg-black/30 backdrop-blur-xl"
        style={{ WebkitBackdropFilter: "blur(24px) saturate(160%)" }}
      >
        <div className="mx-auto max-w-5xl px-5 pt-24 pb-20 text-center sm:px-8 sm:pt-32 sm:pb-24">
          <h2 className="text-3xl font-medium italic tracking-[-0.025em] text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.6)] sm:text-5xl lg:text-[62px]">
            Leve a Slark para a sua escola!
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base font-normal italic leading-relaxed text-white/90 drop-shadow-[0_2px_16px_rgba(0,0,0,0.65)] sm:text-lg">
            Agende uma demonstração estratégica com nosso time e descubra como a personalização por IA transforma engajamento, desempenho e gestão escolar.
          </p>

          <div className="mt-10 flex justify-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-white/30 bg-white/10 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_16px_40px_rgba(0,0,0,0.3)] backdrop-blur-xl">
              <a
                href={WHATSAPP_DEMO}
                target="_blank"
                rel="noreferrer"
                className="lg-btn-glass inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium"
              >
                Agendar Demonstração
                <ArrowUpRight className="h-4 w-4" />
              </a>
              <a
                href="/login"
                className="lg-btn-glass inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium"
              >
                Entrar na plataforma
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>

        {/* Rodapé igual, sem o retângulo de glass */}
        <div className="mx-auto max-w-7xl px-5 pb-10 pt-6 sm:px-8">
          <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
            <div className="flex items-center gap-3">
              <img src="/landing/logo.svg" alt="Slark" width={92} height={20} className="h-5 w-auto" />
              <span className="text-xs text-white/80">
                © {new Date().getFullYear()} Slark Educação. Cada mente é um universo.
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-semibold text-white/90">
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
