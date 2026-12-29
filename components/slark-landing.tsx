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
  "FICHA 360° PDF",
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
      "Mapeamento contínuo de perfil cognitivo por IA, trilhas interativas, boletim em tempo real, mural oficial de comunicados e personalização de temas e tipografias por conquistas.",
    metrics: [
      { label: "PERFIS COGNITIVOS", value: "4 dimensões" },
      { label: "ENGAJAMENTO", value: "Gamificação ativa" },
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
      { label: "CHAMADA & DIÁRIO", value: "Nativo + .XLSX" },
      { label: "LEITURA DE TURMA", value: "Tempo real" },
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
      { label: "ENTRADA EM SALA", value: "PIN instantâneo" },
      { label: "FORMATO", value: "Quizzes & Torneios" },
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
      { label: "DIAGNÓSTICO", value: "Radar + Ficha 360°" },
      { label: "OPERAÇÃO", value: "CSV / XLSX nativo" },
    ],
    tags: ["Radar de Atenção", "Ficha 360° PDF", "Comunicados", "Financeiro"],
    icon: BarChart3,
  },
]

const METHOD_SERVICES = [
  {
    code: "01",
    title: "Diagnóstico Cognitivo por IA",
    scope: "MAPEAMENTO INDIVIDUAL",
    description:
      "Identifica como cada estudante observa, analisa, cria e resolve problemas — eliminando o ensino padronizado que nivela a turma por baixo.",
  },
  {
    code: "02",
    title: "Formação Estratégica de Quartetos",
    scope: "COLABORAÇÃO COMPLEMENTAR",
    description:
      "Agrupa perfis complementares em equipes onde cada estudante ocupa um papel real, elevando autonomia, pertencimento e resultado coletivo.",
  },
  {
    code: "03",
    title: "Trilhas Adaptativas & Slark Live",
    scope: "RITMO VIVO DE SALA",
    description:
      "Conecta conteúdos, trabalhos e dinâmicas ao vivo ao ritmo de cada turma, oferecendo dados imediatos para intervenções antes da prova.",
  },
  {
    code: "04",
    title: "Inteligência para Direção e Coordenação",
    scope: "PREVENÇÃO & GESTÃO B2B",
    description:
      "Cruza frequência, boletim e entregas no Radar de Atenção e gera a Ficha 360° em PDF pronta para conselhos de classe e reuniões com famílias.",
  },
]

const PROCESS_STEPS = [
  {
    step: "01",
    timing: "DIAS 1–3",
    title: "Importação & Estruturação",
    description:
      "Subimos salas, alunos e professores em minutos usando nossa Planilha Nativa com importação direta de CSV e Excel (.XLSX).",
  },
  {
    step: "02",
    timing: "SEMANA 1",
    title: "Ativação Docente & Mapeamento",
    description:
      "Formação prática para o corpo docente, primeiros diagnósticos do Método Slark e formação inteligente dos quartetos por turma.",
  },
  {
    step: "03",
    timing: "CONTÍNUO",
    title: "Operação Viva & Evolução",
    description:
      "Acompanhamento em tempo real pelo Dashboard Administrativo, Radar de Atenção, Slark Live em sala e relatórios executivos para a gestão.",
  },
]

const RUNAWAY_PILLARS = [
  {
    code: "01",
    tag: "FÍSICO + DIGITAL",
    title: "Apostilas Integradas com IA",
    description:
      "Material didático físico e digital conectado diretamente às trilhas do App Slark, trazendo problemas reais, aprofundamento guiado e apoio ao estudo de acordo com o perfil de cada estudante.",
  },
  {
    code: "02",
    tag: "REVISÃO & ENTREGAS",
    title: "Mapas Mentais & Trilhas",
    description:
      "Cada capítulo se fecha com mapas mentais visuais e trilhas interativas com barra fixa de trabalhos — organizando os conceitos e facilitando o acompanhamento das entregas em tempo real.",
  },
  {
    code: "03",
    tag: "APRENDIZADO ATIVO",
    title: "Quizzes & Torneios no Slark Live",
    description:
      "Os conteúdos do Runaway viram desafios em equipe ao vivo na sala de aula com entrada rápida por PIN, telão protegido e pódio automático conectado à pontuação da turma.",
  },
]

const PRICING_PLANS = [
  {
    name: "Slark Base",
    badge: "ESSENCIAL B2B",
    price: "R$ 17",
    priceUnit: "/ aluno / mês",
    tagline:
      "Estrutura completa do Método Slark para iniciar a transformação pedagógica da sua escola com previsibilidade total.",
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
    badge: "RECOMENDADO",
    price: "Sob consulta",
    priceUnit: "plano completo",
    tagline:
      "Potência máxima com Slark Live ao vivo, Ecossistema Runaway integrado, inteligência estratégica avançada e acompanhamento dedicado.",
    featured: true,
    ctaLabel: "Agendar Demonstração Pro",
    features: [
      "Tudo do plano Slark Base incluso",
      "Slark Live ilimitado: quizzes, torneios e dinâmicas ao vivo com IA",
      "Ecossistema Runaway completo (apostilas integradas + mapas mentais)",
      "Radar de Atenção preditivo e Ficha 360° exportável em PDF",
      "Acompanhamento Docente consolidado e consultoria pedagógica contínua",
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
    q: "O que é o Ecossistema Runaway?",
    a: "É o ecossistema de material didático físico e digital da Slark integrado à IA, com apostilas focadas em resolução de problemas, mapas mentais ao fim dos capítulos, trilhas de trabalhos e quizzes prontos para o Slark Live.",
  },
  {
    q: "Qual a diferença entre os planos Slark Base e Slark Pro?",
    a: "O Slark Base custa R$ 17 por aluno/mês e entrega toda a fundação do Método Slark (App Slark, Aula Slark, Dashboard Administrativo e planilhas). O Slark Pro acrescenta Slark Live ilimitado, Ecossistema Runaway completo, Radar de Atenção preditivo e Ficha 360° em PDF.",
  },
  {
    q: "Conseguimos importar alunos e presenças de planilhas que já usamos?",
    a: "Sim. Tanto o cadastro em lote de alunos quanto o histórico de presenças aceitam colagem direta do Excel/Google Sheets ou upload de arquivos .XLSX e .CSV, além de exportação pronta para relatórios.",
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

  // Reverse-scrubbed chess video controller (duration -> 0) inside Hero only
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

  // Scroll listener feeding global & hero progress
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

  // Synchronized copy across 400vh chess descent
  const stage1Opacity = useTransform(heroProgress, [0, 0.18, 0.27], [1, 1, 0])
  const stage1Y = useTransform(heroProgress, [0, 0.27], [0, -40])
  const stage1PointerEvents = useTransform(heroProgress, (v) => (v < 0.26 ? "auto" : "none"))

  const stage2Opacity = useTransform(heroProgress, [0.32, 0.42, 0.58, 0.68], [0, 1, 1, 0])
  const stage2Y = useTransform(heroProgress, [0.32, 0.48, 0.68], [32, 0, -28])

  const stage3Opacity = useTransform(heroProgress, [0.74, 0.85, 1], [0, 1, 1])
  const stage3Y = useTransform(heroProgress, [0.74, 0.86, 1], [32, 0, 0])
  const stage3PointerEvents = useTransform(heroProgress, (v) => (v > 0.72 ? "auto" : "none"))

  return (
    <div
      className="min-h-screen bg-[#0A0A0A] text-[#F5F7FF] antialiased selection:bg-[#2E5BFF] selection:text-white"
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif" }}
    >
      <style>{`
        .font-display {
          font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        }
        .font-heading {
          font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        }
        .font-mono-code {
          font-family: 'JetBrains Mono', monospace;
        }
        .hero-glass-btn {
          background: linear-gradient(
            135deg,
            rgba(255, 255, 255, 0.2) 0%,
            rgba(255, 255, 255, 0.08) 100%
          ), rgba(8, 12, 16, 0.3);
          backdrop-filter: blur(20px) saturate(180%);
          -webkit-backdrop-filter: blur(20px) saturate(180%);
          color: #ffffff;
          border: 1px solid rgba(255, 255, 255, 0.32);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.4);
          transition: transform 0.2s ease, background 0.2s ease, border-color 0.2s ease;
        }
        .hero-glass-btn:hover {
          transform: translateY(-1px);
          border-color: rgba(255, 255, 255, 0.6);
          background: rgba(255, 255, 255, 0.22);
        }
        @keyframes slark-marquee {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        .slark-marquee-track {
          display: flex;
          width: max-content;
          animation: slark-marquee 32s linear infinite;
          will-change: transform;
        }
        .slark-marquee-track:hover {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .slark-marquee-track { animation: none; }
        }
      `}</style>

      {/* Barra fina de progresso no topo (#2E5BFF) */}
      <motion.div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-50 h-[2.5px] origin-left bg-[#2E5BFF]"
        style={{ scaleX: smoothPageProgress }}
      />

      {/* 1. Navbar unificada */}
      <SlarkHeader />

      {/* 2. Hero Scrollytelling — ÚNICA seção com o vídeo do xadrez (400vh, descida aérea -> tabuleiro) */}
      <section
        id="topo"
        ref={heroRef}
        aria-label="Apresentação Slark"
        className="relative h-[400vh] w-full bg-[#0A0A0A]"
      >
        <div className="sticky top-0 flex h-screen w-full items-center justify-center overflow-hidden">
          {/* Fallback instantâneo enquanto o vídeo carrega */}
          <img
            src="/landing/chess-aerial.jpg"
            alt=""
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ${
              videoReady ? "opacity-0" : "opacity-100"
            }`}
          />

          {/* Vídeo do xadrez rodando ao contrário (duration -> 0) */}
          <video
            ref={videoRef}
            src="/landing/chess-descent.mp4"
            poster="/landing/chess-aerial.jpg"
            muted
            playsInline
            preload="auto"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
          />

          {/* Gradiente sutil para contraste + fusão com #0A0A0A na base */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-black/15 to-[#0A0A0A]/85"
          />

          {/* 0% – 25%: Primeira tela exata */}
          <motion.div
            style={{
              opacity: stage1Opacity,
              y: stage1Y,
              pointerEvents: stage1PointerEvents,
              willChange: "transform, opacity",
            }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center"
          >
            <h1 className="max-w-5xl text-3xl font-medium italic leading-[1.08] tracking-[-0.025em] text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.65)] sm:text-5xl lg:text-[58px]">
              O método de educação que faz o aluno querer estudar
            </h1>
            <p className="mt-4 max-w-2xl text-base font-normal italic text-white/95 drop-shadow-[0_2px_16px_rgba(0,0,0,0.7)] sm:text-xl">
              Valoriza a resolução de problemas. Os alunos de ensino médio vão gostar.
            </p>
            <a
              href={WHATSAPP_DEMO}
              target="_blank"
              rel="noreferrer"
              className="hero-glass-btn relative z-30 mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-2.5 text-sm font-medium"
            >
              Agendar demo
              <ArrowRight className="h-4 w-4" />
            </a>
          </motion.div>

          {/* 35% – 65%: Transição durante a descida */}
          <motion.div
            style={{
              opacity: stage2Opacity,
              y: stage2Y,
              willChange: "transform, opacity",
            }}
            className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center"
          >
            <div className="max-w-3xl">
              <p className="font-mono-code text-xs font-medium tracking-[0.22em] text-[#5B82FF] uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
                MÉTODO SLARK EM MOVIMENTO
              </p>
              <h2 className="font-display mt-4 text-3xl font-semibold tracking-[-0.03em] text-white drop-shadow-[0_6px_30px_rgba(0,0,0,0.75)] sm:text-5xl lg:text-6xl">
                A IA conecta cada estudante à sua melhor jornada.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm font-medium leading-relaxed text-white/90 drop-shadow-[0_2px_16px_rgba(0,0,0,0.75)] sm:text-base">
                Do panorama completo da escola até o ritmo, o perfil cognitivo e a próxima conquista de cada aluno.
              </p>
            </div>
          </motion.div>

          {/* 80% – 100%: Pouso exato no tabuleiro */}
          <motion.div
            style={{
              opacity: stage3Opacity,
              y: stage3Y,
              pointerEvents: stage3PointerEvents,
              willChange: "transform, opacity",
            }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-end px-5 pb-16 text-center sm:px-8 sm:pb-20"
          >
            <div className="max-w-3xl">
              <p className="font-mono-code text-xs font-medium tracking-[0.22em] text-[#5B82FF] uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
                MÉTODO SLARK EM POSIÇÃO
              </p>
              <h2 className="font-display mt-3 text-3xl font-semibold tracking-[-0.03em] text-white drop-shadow-[0_6px_30px_rgba(0,0,0,0.75)] sm:text-5xl">
                Estratégia pedagógica viva para escolas que lideram o futuro.
              </h2>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={WHATSAPP_DEMO}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#2E5BFF] px-7 py-3 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 hover:bg-[#4770FF]"
                >
                  Agendar Demonstração
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <a
                  href="#ecossistema"
                  className="hero-glass-btn inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium"
                >
                  Explorar Ecossistema
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* STUDIO EDITORIAL CANVAS (#0A0A0A, #F5F0E8, #FF4D00 — estilo Overstory) */}
      {/* ===================================================================== */}

      {/* 3. Kinetic Marquee Ticker */}
      <div
        aria-hidden="true"
        className="overflow-hidden border-y border-white/10 bg-[#0A0A0A] py-5"
      >
        <div className="slark-marquee-track items-center gap-10">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
            <span
              key={`${item}-${i}`}
              className="font-mono-code flex items-center gap-10 text-xs font-medium tracking-[0.24em] text-white/75 uppercase"
            >
              <span>{item}</span>
              <span className="text-[#2E5BFF]">✦</span>
            </span>
          ))}
        </div>
      </div>

      {/* 4. Selected Ecosystem Showcase (estilo Design Studio — Selected Work) */}
      <section id="ecossistema" className="bg-[#0A0A0A] py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 border-b border-white/10 pb-10 md:flex-row md:items-end">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5 }}
              className="max-w-2xl"
            >
              <span className="font-mono-code text-xs tracking-[0.2em] text-[#5B82FF] uppercase">
                01 / ECOSSISTEMA SELECIONADO
              </span>
              <h2 className="font-display mt-4 text-4xl font-semibold tracking-[-0.03em] text-white sm:text-5xl lg:text-6xl">
                Quatro frentes desenhadas para operar como uma só.
              </h2>
            </motion.div>

            <p className="max-w-sm text-sm leading-relaxed text-white/60 sm:text-base">
              Do estudante à diretoria, cada produto elimina ruído operacional e transforma dados em evolução pedagógica real.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {ECOSYSTEM_SHOWCASE.map((item, idx) => {
              const Icon = item.icon
              return (
                <motion.article
                  key={item.id}
                  id={item.anchor}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.5, delay: idx * 0.06 }}
                  className={`group flex flex-col justify-between rounded-3xl border p-7 transition-all duration-300 hover:-translate-y-1 sm:p-9 ${
                    item.featured
                      ? "border-[#2E5BFF]/50 bg-[#0D1120] hover:border-[#2E5BFF]"
                      : "border-white/10 bg-[#111114] hover:border-white/30"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="font-mono-code text-xs font-semibold text-[#5B82FF]">
                          {item.index}
                        </span>
                        <span className="font-mono-code text-[11px] tracking-[0.16em] text-white/55 uppercase">
                          {item.category}
                        </span>
                      </div>
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/12 bg-[#0A0A0A] text-white transition-colors group-hover:border-[#2E5BFF]/60 group-hover:text-[#5B82FF]">
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>

                    <h3 className="font-display mt-7 text-3xl font-semibold tracking-[-0.025em] text-white sm:text-4xl">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-base font-medium text-white/85">
                      {item.subtitle}
                    </p>
                    <p className="mt-4 text-sm leading-relaxed text-white/60">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-8">
                    <div className="grid grid-cols-2 gap-4 border-y border-white/10 py-4">
                      {item.metrics.map((metric) => (
                        <div key={metric.label}>
                          <div className="font-mono-code text-[10px] tracking-[0.16em] text-white/45 uppercase">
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
                          className="font-mono-code rounded-full border border-white/12 bg-[#0A0A0A] px-3 py-1 text-[11px] text-white/75"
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

      {/* 5. Serviços & Metodologia — Método Slark (lista editorial numerada com hairline dividers) */}
      <section id="metodo" className="border-t border-white/10 bg-[#0A0A0A] py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-5"
            >
              <span className="font-mono-code text-xs tracking-[0.2em] text-[#5B82FF] uppercase">
                02 / MÉTODO SLARK
              </span>
              <h2 className="font-display mt-4 text-4xl font-semibold tracking-[-0.03em] text-white sm:text-5xl">
                Metodologia ativa onde a IA amplifica o olhar humano.
              </h2>
              <p className="mt-5 text-base leading-relaxed text-white/65">
                Cada estudante deixa de ser uma média estatística. Organizamos perfis cognitivos, trilhas adaptativas e dados claros para professores e gestores.
              </p>

              <div className="mt-9 grid grid-cols-3 gap-3">
                {[
                  { value: "4", label: "Perfis cognitivos" },
                  { value: "100%", label: "Rotina integrada" },
                  { value: "Real", label: "Dados ao vivo" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-white/10 bg-[#111114] p-4"
                  >
                    <div className="font-display text-2xl font-semibold text-white">
                      {stat.value}
                    </div>
                    <div className="mt-1 text-[11px] leading-snug text-white/55">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            <div className="divide-y divide-white/12 border-y border-white/12 lg:col-span-7">
              {METHOD_SERVICES.map((service) => (
                <div
                  key={service.code}
                  className="group py-7 transition-colors hover:bg-[#111114]/70 sm:px-5"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
                    <div className="flex items-baseline gap-4">
                      <span className="font-mono-code text-xs font-semibold text-[#5B82FF]">
                        {service.code}
                      </span>
                      <h3 className="font-display text-2xl font-semibold tracking-[-0.02em] text-white transition-transform duration-200 group-hover:translate-x-1.5">
                        {service.title}
                      </h3>
                    </div>
                    <span className="font-mono-code text-[10px] tracking-[0.18em] text-white/45 uppercase">
                      {service.scope}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-white/60 sm:pl-9">
                    {service.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Processo de Implantação (3 colunas arquiteturais) */}
      <section className="border-t border-white/10 bg-[#0A0A0A] py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <span className="font-mono-code text-xs tracking-[0.2em] text-[#5B82FF] uppercase">
              03 / PROCESSO
            </span>
            <h2 className="font-display mt-4 text-4xl font-semibold tracking-[-0.03em] text-white sm:text-5xl">
              Da importação das turmas à escola operando em ritmo Slark.
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {PROCESS_STEPS.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                className="flex flex-col justify-between rounded-3xl border border-white/10 bg-[#111114] p-7 sm:p-8"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-display text-4xl font-light text-white/30">
                      {item.step}
                    </span>
                    <span className="font-mono-code rounded-full border border-[#2E5BFF]/45 bg-[#2E5BFF]/15 px-3 py-1 text-[10px] font-semibold tracking-[0.16em] text-[#7D9DFF] uppercase">
                      {item.timing}
                    </span>
                  </div>
                  <h3 className="font-display mt-7 text-2xl font-semibold tracking-[-0.02em] text-white">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/60">
                    {item.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Ecossistema Runaway — Explicação dedicada do material didático integrado */}
      <section id="runaway" className="border-t border-white/10 bg-[#0A0A0A] py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 border-b border-white/10 pb-10 md:flex-row md:items-end">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5 }}
              className="max-w-2xl"
            >
              <span className="font-mono-code text-xs tracking-[0.2em] text-[#5B82FF] uppercase">
                04 / ECOSSISTEMA RUNAWAY
              </span>
              <h2 className="font-display mt-4 text-4xl font-semibold tracking-[-0.03em] text-white sm:text-5xl">
                Conteúdo que abre caminhos dentro e fora da sala.
              </h2>
            </motion.div>

            <p className="max-w-md text-sm leading-relaxed text-white/65 sm:text-base">
              O <strong className="font-semibold text-white">Ecossistema Runaway</strong> une material didático físico e digital à inteligência da Slark — transformando leitura passiva em resolução de problemas, mapas mentais e desafios ao vivo.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {RUNAWAY_PILLARS.map((pillar, idx) => (
              <motion.article
                key={pillar.code}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                className="flex flex-col justify-between rounded-3xl border border-white/10 bg-[#111114] p-7 transition-colors hover:border-[#2E5BFF]/50 sm:p-8"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono-code text-xs font-semibold text-[#5B82FF]">
                      {pillar.code}
                    </span>
                    <span className="font-mono-code rounded-full border border-white/12 bg-[#0A0A0A] px-3 py-1 text-[10px] tracking-[0.16em] text-white/70 uppercase">
                      {pillar.tag}
                    </span>
                  </div>
                  <h3 className="font-display mt-7 text-2xl font-semibold tracking-[-0.02em] text-white">
                    {pillar.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/65">
                    {pillar.description}
                  </p>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Aba dedicada de Preços & Planos (#precos) */}
      <section id="precos" className="border-t border-white/10 bg-[#0A0A0A] py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="font-mono-code text-xs tracking-[0.2em] text-[#5B82FF] uppercase">
              05 / PREÇOS & PLANOS
            </span>
            <h2 className="font-display mt-4 text-4xl font-semibold tracking-[-0.03em] text-white sm:text-5xl">
              Planos claros para o momento da sua instituição.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-white/65">
              Escolha entre <strong className="font-semibold text-white">Slark Base</strong> e{" "}
              <strong className="font-semibold text-white">Slark Pro</strong> — transparência total por aluno ativo e implantação acompanhada.
            </p>
          </div>

          <div className="mx-auto mt-14 grid max-w-5xl gap-6 lg:grid-cols-2">
            {PRICING_PLANS.map((plan, idx) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                className={`flex flex-col justify-between rounded-3xl border p-8 sm:p-10 ${
                  plan.featured
                    ? "border-[#2E5BFF]/65 bg-[#0D1224]"
                    : "border-white/12 bg-[#111114]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-display text-3xl font-semibold tracking-tight text-white">
                      {plan.name}
                    </h3>
                    <span
                      className={`font-mono-code rounded-full px-3 py-1 text-[10px] font-semibold tracking-[0.16em] uppercase ${
                        plan.featured
                          ? "bg-[#2E5BFF] text-white"
                          : "border border-white/15 bg-[#0A0A0A] text-white/75"
                      }`}
                    >
                      {plan.badge}
                    </span>
                  </div>

                  <div className="mt-6 flex items-baseline gap-2 border-y border-white/10 py-5">
                    <span className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
                      {plan.price}
                    </span>
                    <span className="font-mono-code text-xs tracking-wider text-white/60 uppercase">
                      {plan.priceUnit}
                    </span>
                  </div>

                  <p className="mt-5 text-sm leading-relaxed text-white/65">
                    {plan.tagline}
                  </p>

                  <ul className="mt-6 space-y-3.5">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-3 text-sm text-white/85"
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                            plan.featured
                              ? "bg-[#2E5BFF]/20 text-[#5B82FF]"
                              : "bg-white/10 text-white"
                          }`}
                        >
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
                  className={`mt-9 inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold transition-all ${
                    plan.featured
                      ? "bg-[#2E5BFF] text-white hover:bg-[#4770FF]"
                      : "border border-white/20 bg-[#0A0A0A] text-white hover:border-white/50"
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

      {/* 9. FAQ Interativo */}
      <section className="border-t border-white/10 bg-[#0A0A0A] py-24 sm:py-32">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <div className="text-center">
            <span className="font-mono-code text-xs tracking-[0.2em] text-[#5B82FF] uppercase">
              06 / PERGUNTAS FREQUENTES
            </span>
            <h2 className="font-display mt-4 text-4xl font-semibold tracking-[-0.03em] text-white sm:text-5xl">
              Tudo o que gestores perguntam antes de começar.
            </h2>
          </div>

          <div className="mt-12 divide-y divide-white/12 border-y border-white/12">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx
              return (
                <div key={item.q} className="py-6">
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
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                        isOpen
                          ? "rotate-45 border-[#2E5BFF] bg-[#2E5BFF] text-white"
                          : "border-white/20 text-white"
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
                        transition={{ duration: 0.24, ease: "easeOut" }}
                        className="overflow-hidden"
                      >
                        <p className="pt-3 pr-10 text-sm leading-relaxed text-white/65 sm:text-base">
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

      {/* 9. Booking CTA Band & Footer editorial (#0A0A0A) */}
      <footer id="contato" className="border-t border-white/12 bg-[#0A0A0A]">
        <div className="mx-auto max-w-5xl px-5 pt-24 pb-20 text-center sm:px-8 sm:pt-32 sm:pb-24">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#111114] px-4 py-1.5">
            <span className="h-2 w-2 rounded-full bg-[#2E5BFF]" />
            <span className="font-mono-code text-[11px] tracking-[0.16em] text-white/80 uppercase">
              AGENDA ABERTA PARA ESCOLAS
            </span>
          </div>

          <h2 className="font-display mt-7 text-4xl font-semibold tracking-[-0.03em] text-white sm:text-6xl lg:text-7xl">
            Leve a Slark para a sua escola!
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/65 sm:text-lg">
            Agende uma demonstração estratégica com nosso time e descubra como a personalização por IA transforma engajamento, desempenho e gestão escolar.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3.5">
            <a
              href={WHATSAPP_DEMO}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#2E5BFF] px-8 py-4 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 hover:bg-[#4770FF]"
            >
              Agendar Demonstração
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <a
              href="/login"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#111114] px-8 py-4 text-sm font-semibold text-white transition-colors hover:border-white/50"
            >
              Entrar na plataforma
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>

        {/* Footer limpo sem retângulo */}
        <div className="mx-auto max-w-7xl border-t border-white/10 px-5 py-8 sm:px-8">
          <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
            <div className="flex items-center gap-3">
              <img src="/landing/logo.svg" alt="Slark" width={92} height={20} className="h-5 w-auto" />
              <span className="text-xs text-white/55">
                © {new Date().getFullYear()} Slark Educação. Cada mente é um universo.
              </span>
            </div>

            <div className="font-mono-code flex flex-wrap items-center justify-center gap-6 text-xs text-white/70">
              <a href={SITE_URL} target="_blank" rel="noreferrer" className="transition-colors hover:text-[#5B82FF]">
                slark.site ↗
              </a>
              <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="transition-colors hover:text-[#5B82FF]">
                @larkedu ↗
              </a>
              <a href={WHATSAPP_DEMO} target="_blank" rel="noreferrer" className="transition-colors hover:text-[#5B82FF]">
                WhatsApp ↗
              </a>
              <a href="/documentacao" className="transition-colors hover:text-[#5B82FF]">
                Documentação
              </a>
              <a href="/login" className="transition-colors hover:text-[#5B82FF]">
                Entrar no app ↗
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
