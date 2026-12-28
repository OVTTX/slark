"use client"

import { useEffect, useRef, useState } from "react"
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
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
    accent: "from-violet-500/20 via-purple-500/5 to-transparent",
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
    accent: "from-indigo-500/20 via-violet-500/5 to-transparent",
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
    accent: "from-fuchsia-500/20 via-violet-500/10 to-transparent",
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
    accent: "from-violet-400/20 via-indigo-500/5 to-transparent",
  },
]

const RUNAWAY_PLANS = [
  {
    name: "Slark Base",
    badge: "Essencial B2B",
    tagline: "Estrutura completa do Método Slark para iniciar a transformação pedagógica da escola.",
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
    tagline: "Potência máxima com Slark Live ao vivo, inteligência estratégica avançada e acompanhamento dedicado.",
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

export default function SlarkLanding() {
  const heroRef = useRef<HTMLElement>(null)
  const [navScrolled, setNavScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeStage, setActiveStage] = useState(0)

  // Global page progress bar (GPU scaleX)
  const { scrollYProgress: pageProgress } = useScroll()
  const smoothPageProgress = useSpring(pageProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  })

  // Hero scrollytelling progress (0 -> 1 over the 360vh section)
  const { scrollYProgress: heroRawProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end end"],
  })
  const heroProgress = useSpring(heroRawProgress, {
    stiffness: 120,
    damping: 26,
    mass: 0.25,
  })

  // Track active stage (01 Visão Sistêmica -> 02 Transição -> 03 Método Slark)
  useMotionValueEvent(heroProgress, "change", (latest) => {
    if (latest < 0.34) {
      setActiveStage(0)
    } else if (latest < 0.72) {
      setActiveStage(1)
    } else {
      setActiveStage(2)
    }
  })

  // Navbar glassmorphism on scroll
  useEffect(() => {
    const onScroll = () => {
      const scrolled = window.scrollY > 36
      setNavScrolled(scrolled)
      if (scrolled) setMobileMenuOpen(false)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  // GPU-only camera descent transforms: Image 1 (Aerial) -> Image 2 (Ground)
  const aerialScale = useTransform(heroProgress, [0, 0.68], [1.08, 1.32])
  const aerialY = useTransform(heroProgress, [0, 0.68], ["0%", "-8%"])
  const aerialOpacity = useTransform(heroProgress, [0, 0.34, 0.66], [1, 1, 0])

  // Image 2 arrives cleanly and locks at scale 1, y 0%, opacity 1 from 0.72 -> 1.0
  const groundScale = useTransform(heroProgress, [0.22, 0.76, 1], [1.18, 1, 1])
  const groundY = useTransform(heroProgress, [0.22, 0.76, 1], ["9%", "0%", "0%"])
  const groundOpacity = useTransform(heroProgress, [0.22, 0.68, 1], [0, 1, 1])

  // Subtle violet depth veil peaks during the transition to bridge camera perspectives
  const transitionVeilOpacity = useTransform(heroProgress, [0, 0.45, 0.78, 1], [0.28, 0.52, 0.34, 0.32])

  // Stage 01 copy (0% -> 30%)
  const stage1Opacity = useTransform(heroProgress, [0, 0.22, 0.34], [1, 1, 0])
  const stage1Y = useTransform(heroProgress, [0, 0.34], [0, -48])

  // Stage 02 transition copy (32% -> 68%)
  const stage2Opacity = useTransform(heroProgress, [0.3, 0.44, 0.58, 0.7], [0, 1, 1, 0])
  const stage2Y = useTransform(heroProgress, [0.3, 0.48, 0.7], [36, 0, -32])

  // Stage 03 arrival copy + CTA (70% -> 100%, locked steady at end)
  const stage3Opacity = useTransform(heroProgress, [0.68, 0.82, 1], [0, 1, 1])
  const stage3Y = useTransform(heroProgress, [0.68, 0.84, 1], [36, 0, 0])

  // Vertical timeline progress bar inside hero
  const timelineScaleY = useTransform(heroProgress, [0, 1], [0.06, 1])

  return (
    <div
      className="min-h-screen bg-[#05050B] text-white antialiased selection:bg-violet-500/40 selection:text-white"
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif" }}
    >
      {/* Top global scroll progress line (violet, GPU scaleX) */}
      <motion.div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-50 h-[2.5px] origin-left bg-gradient-to-r from-violet-600 via-violet-400 to-fuchsia-300 shadow-[0_0_12px_rgba(139,92,246,0.8)]"
        style={{ scaleX: smoothPageProgress }}
      />

      {/* 1. Navbar fixa e minimalista */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
          navScrolled
            ? "border-b border-white/10 bg-[#06060F]/80 py-3 backdrop-blur-xl"
            : "border-b border-transparent bg-gradient-to-b from-[#05050B]/70 to-transparent py-5"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8">
          <a href="#topo" className="group flex items-center gap-3 focus:outline-none">
            <img
              src="/landing/logo.svg"
              alt="Slark"
              width={104}
              height={22}
              className="h-5 w-auto sm:h-6"
            />
            <span className="hidden border-l border-white/15 pl-3 text-[11px] font-medium tracking-[0.18em] text-white/60 uppercase sm:inline">
              Moorning Group
            </span>
          </a>

          <nav aria-label="Navegação principal" className="hidden items-center gap-8 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-white/75 transition-colors hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <a
              href="/login"
              className="rounded-full px-4 py-2 text-sm font-medium text-white/80 transition-colors hover:bg-white/5 hover:text-white"
            >
              Entrar
            </a>
            <a
              href={WHATSAPP_DEMO}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(124,58,237,0.45)] transition-all hover:bg-violet-500 hover:shadow-[0_0_32px_rgba(139,92,246,0.65)]"
            >
              Agendar Demonstração
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>

          {/* Mobile menu toggle */}
          <button
            type="button"
            aria-label={mobileMenuOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile menu panel */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="mx-4 mt-3 rounded-2xl border border-white/10 bg-[#0A0A16]/95 p-4 shadow-2xl backdrop-blur-2xl md:hidden"
            >
              <nav className="flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl px-4 py-3 text-sm font-medium text-white/85 transition-colors hover:bg-white/5 hover:text-white"
                  >
                    {link.label}
                  </a>
                ))}
                <div className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-3">
                  <a
                    href="/login"
                    className="rounded-xl border border-white/15 px-4 py-2.5 text-center text-sm font-medium text-white/90"
                  >
                    Entrar no app
                  </a>
                  <a
                    href={WHATSAPP_DEMO}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white"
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

      {/* 2. Hero Scrollytelling (Descida da vista aérea até a posição exata no gramado) */}
      <section
        id="topo"
        ref={heroRef}
        aria-label="Apresentação Slark"
        className="relative h-[360vh] w-full"
      >
        <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#05050B]">
          {/* Imagem 2 (Chegada / Posição Exata no nível do gramado) - camada base de destino */}
          <motion.div
            style={{
              scale: groundScale,
              y: groundY,
              opacity: groundOpacity,
              willChange: "transform, opacity",
            }}
            className="absolute inset-0"
          >
            <img
              src="/landing/chess-ground.jpg"
              alt="Tabuleiro de xadrez no jardim visto ao nível do gramado"
              className="h-full w-full object-cover object-center"
            />
          </motion.div>

          {/* Imagem 1 (Início / Vista Aérea) - camada inicial que desce e revela a chegada */}
          <motion.div
            style={{
              scale: aerialScale,
              y: aerialY,
              opacity: aerialOpacity,
              willChange: "transform, opacity",
            }}
            className="absolute inset-0"
          >
            <img
              src="/landing/chess-aerial.jpg"
              alt="Vista aérea do jardim com tabuleiro de xadrez"
              className="h-full w-full object-cover object-center"
            />
          </motion.div>

          {/* Overlays sutis dark + violeta para contraste WCAG */}
          <motion.div
            aria-hidden="true"
            style={{ opacity: transitionVeilOpacity }}
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(124,58,237,0.28),rgba(5,5,11,0.88)_80%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#05050B]/70 via-[#05050B]/30 to-[#05050B]/90"
          />

          {/* Etapa 01: 0% do scroll — Visão Sistêmica */}
          <motion.div
            style={{
              opacity: stage1Opacity,
              y: stage1Y,
              willChange: "transform, opacity",
            }}
            className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center"
          >
            <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-[#080814]/65 px-4 py-1.5 text-xs font-semibold tracking-[0.2em] text-violet-200 uppercase backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-violet-400" />
              Educação Personalizada por IA · Método Slark
            </span>
            <h1 className="max-w-4xl text-4xl font-bold tracking-[-0.035em] text-white drop-shadow-[0_6px_32px_rgba(0,0,0,0.65)] sm:text-6xl lg:text-7xl">
              Cada mente é um universo.
            </h1>
            <p className="mt-5 max-w-xl text-base font-normal leading-relaxed text-white/85 sm:text-lg">
              Do olhar estratégico sobre toda a escola até o movimento exato que desperta o potencial de cada estudante.
            </p>

            {/* Indicador discreto de scroll */}
            <div className="mt-12 flex flex-col items-center gap-3">
              <span className="text-xs font-medium tracking-[0.18em] text-white/75 uppercase">
                Role para descer ao tabuleiro
              </span>
              <motion.div
                animate={{ y: [0, 7, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-[#05050B]/50 backdrop-blur-md"
              >
                <ArrowDown className="h-4 w-4 text-violet-300" />
              </motion.div>
            </div>
          </motion.div>

          {/* Etapa 02: Transição intermediária */}
          <motion.div
            style={{
              opacity: stage2Opacity,
              y: stage2Y,
              willChange: "transform, opacity",
            }}
            className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center"
          >
            <p className="text-xs font-semibold tracking-[0.22em] text-violet-300 uppercase">
              02 · Transição de Perspectiva
            </p>
            <h2 className="mt-4 max-w-3xl text-3xl font-semibold tracking-[-0.03em] text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.75)] sm:text-5xl">
              Ensinar no atacado nunca enxergou a jogada de cada aluno.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
              A Inteligência Artificial da Slark desce do panorama institucional até o ritmo, o perfil e o próximo passo de cada estudante.
            </p>
          </motion.div>

          {/* Etapa 03: 100% da descida — Cravado no gramado, subtítulo + CTA principal */}
          <motion.div
            style={{
              opacity: stage3Opacity,
              y: stage3Y,
              willChange: "transform, opacity",
            }}
            className="absolute inset-0 z-10 flex flex-col items-center justify-end px-6 pb-16 text-center sm:pb-20"
          >
            <div className="max-w-3xl rounded-3xl border border-white/15 bg-[#070712]/72 px-6 py-7 shadow-[0_24px_80px_rgba(0,0,0,0.7)] backdrop-blur-xl sm:px-10 sm:py-9">
              <p className="text-xs font-semibold tracking-[0.22em] text-violet-300 uppercase">
                03 · Método Slark em Posição
              </p>
              <h2 className="mt-3 text-2xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
                Estratégia pedagógica viva para escolas que lideram o futuro.
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
                Conecte <strong className="font-semibold text-white">App Slark</strong>,{" "}
                <strong className="font-semibold text-white">Aula Slark</strong>,{" "}
                <strong className="font-semibold text-white">Slark Live</strong> e{" "}
                <strong className="font-semibold text-white">Dashboard Administrativo</strong> em um único ecossistema inteligente.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={WHATSAPP_DEMO}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-[0_0_28px_rgba(124,58,237,0.55)] transition-all hover:bg-violet-500"
                >
                  Agendar Demonstração
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <a
                  href="#metodo"
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white/90 transition-colors hover:border-violet-400/50 hover:bg-white/10"
                >
                  Conhecer o Método Slark
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </motion.div>

          {/* Indicador de progresso vertical (3 etapas da descida) */}
          <aside
            aria-label="Etapas da descida"
            className="pointer-events-none absolute right-5 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-end gap-4 lg:flex xl:right-8"
          >
            <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#070712]/65 px-4 py-4 backdrop-blur-lg">
              <div className="flex flex-col gap-5 text-right">
                {SCROLL_STAGES.map((stage, idx) => {
                  const isActive = activeStage === idx
                  const isPassed = activeStage > idx
                  return (
                    <div
                      key={stage.id}
                      className={`transition-opacity duration-300 ${
                        isActive ? "opacity-100" : isPassed ? "opacity-65" : "opacity-35"
                      }`}
                    >
                      <div className="text-[10px] font-semibold tracking-[0.2em] text-violet-300 uppercase">
                        {stage.id}
                      </div>
                      <div className="text-xs font-medium text-white">{stage.label}</div>
                    </div>
                  )
                })}
              </div>

              {/* Vertical track */}
              <div className="relative h-32 w-[3px] overflow-hidden rounded-full bg-white/15">
                <motion.div
                  style={{ scaleY: timelineScaleY, willChange: "transform" }}
                  className="absolute inset-x-0 top-0 h-full origin-top rounded-full bg-gradient-to-b from-violet-400 via-violet-500 to-fuchsia-400"
                />
              </div>
            </div>
          </aside>

          {/* Indicador compacto de etapa no mobile */}
          <div className="pointer-events-none absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/10 bg-[#070712]/70 px-3.5 py-1.5 text-[11px] font-medium text-white/80 backdrop-blur-md lg:hidden">
            <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
            <span>
              {SCROLL_STAGES[activeStage].id} · {SCROLL_STAGES[activeStage].label}
            </span>
          </div>
        </div>
      </section>

      {/* 3. Seção Método Slark (Split / Overlay) */}
      <section
        id="metodo"
        className="relative overflow-hidden border-t border-white/10 bg-[#05050B] py-24 sm:py-32"
      >
        {/* Subtle violet ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-violet-600/15 blur-[130px]"
        />

        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Left column: Narrative */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-6"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1 text-xs font-semibold tracking-[0.16em] text-violet-300 uppercase">
                <Compass className="h-3.5 w-3.5" />
                Método Slark
              </span>
              <h2 className="mt-5 text-3xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
                Metodologia ativa onde a IA amplifica o olhar humano.
              </h2>
              <p className="mt-5 text-base leading-relaxed text-white/70 sm:text-lg">
                No <strong className="font-semibold text-white">Método Slark</strong>, cada estudante deixa de ser uma média estatística. Nossa Inteligência Artificial organiza perfis cognitivos, adapta trilhas de estudo e apoia o professor com dados claros — preservando o protagonismo humano em sala de aula.
              </p>

              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                {[
                  { value: "4 perfis", label: "Mapeamento cognitivo complementar" },
                  { value: "100%", label: "Integrado à rotina docente e gestora" },
                  { value: "Tempo real", label: "Engajamento, trilhas e intervenções" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                  >
                    <div className="text-xl font-bold tracking-tight text-violet-300">
                      {stat.value}
                    </div>
                    <div className="mt-1 text-xs leading-snug text-white/65">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Right column: Split / Overlay visual card + 3 pillars */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0A0A16] p-6 sm:p-8">
                {/* Subtle chess texture overlay */}
                <img
                  src="/landing/chess-ground.jpg"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-15 mix-blend-luminosity"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0A0A16]/95 via-[#0D0A22]/90 to-violet-950/60"
                />

                <div className="relative space-y-5">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <span className="text-xs font-semibold tracking-[0.18em] text-violet-300 uppercase">
                      Arquitetura da Aprendizagem
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-medium text-violet-200">
                      <Users className="h-3 w-3" />
                      IA + Sala Ativa
                    </span>
                  </div>

                  {METHOD_PILLARS.map((pillar) => (
                    <div
                      key={pillar.code}
                      className="group rounded-2xl border border-white/10 bg-[#06060E]/75 p-5 backdrop-blur-md transition-colors hover:border-violet-400/40"
                    >
                      <div className="flex items-start gap-4">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/15 text-xs font-bold text-violet-300">
                          {pillar.code}
                        </span>
                        <div>
                          <h3 className="text-base font-semibold text-white">
                            {pillar.title}
                          </h3>
                          <p className="mt-1.5 text-sm leading-relaxed text-white/68">
                            {pillar.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 4. Ecossistema do Produto (Grid de 4 Cards minimalistas) */}
      <section
        id="ecossistema"
        className="relative border-t border-white/10 bg-[#070711] py-24 sm:py-32"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.55 }}
            className="max-w-2xl"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1 text-xs font-semibold tracking-[0.16em] text-violet-300 uppercase">
              <Layers className="h-3.5 w-3.5" />
              Ecossistema do Produto
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
              Quatro frentes conectadas em tempo real.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-white/68 sm:text-lg">
              Do estudante ao mantenedor, cada interface foi desenhada para eliminar ruído operacional e elevar o engajamento real.
            </p>
          </motion.div>

          <div className="mt-14 grid gap-6 md:grid-cols-2">
            {ECOSYSTEM_CARDS.map((card, index) => {
              const Icon = card.icon
              return (
                <motion.article
                  key={card.id}
                  id={card.anchor}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.5, delay: index * 0.08 }}
                  className={`group relative overflow-hidden rounded-3xl border p-7 transition-all duration-300 sm:p-9 ${
                    card.featured
                      ? "border-violet-500/40 bg-[#0C0A1D] shadow-[0_0_50px_rgba(124,58,237,0.16)] hover:border-violet-400/70"
                      : "border-white/10 bg-[#0A0A14] hover:border-violet-400/40"
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${card.accent} opacity-75 transition-opacity duration-300 group-hover:opacity-100`}
                  />

                  <div className="relative flex h-full flex-col">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold tracking-[0.18em] text-violet-300 uppercase">
                        {card.tag}
                      </span>
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-violet-300 transition-transform duration-300 group-hover:scale-105 group-hover:border-violet-400/40">
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>

                    <h3 className="mt-6 text-2xl font-bold tracking-[-0.025em] text-white sm:text-3xl">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm font-medium text-violet-200/90 sm:text-base">
                      {card.subtitle}
                    </p>
                    <p className="mt-4 text-sm leading-relaxed text-white/68">
                      {card.description}
                    </p>

                    <ul className="mt-6 space-y-2.5 border-t border-white/10 pt-5">
                      {card.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-xs text-white/80 sm:text-sm"
                        >
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </motion.article>
              )
            })}
          </div>
        </div>
      </section>

      {/* 5. Planos — Ecossistema Runaway (Slark Base vs Slark Pro) */}
      <section
        id="runaway"
        className="relative overflow-hidden border-t border-white/10 bg-[#05050B] py-24 sm:py-32"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-1/3 h-[380px] w-[520px] rounded-full bg-violet-600/12 blur-[140px]"
        />

        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.55 }}
            className="mx-auto max-w-2xl text-center"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1 text-xs font-semibold tracking-[0.16em] text-violet-300 uppercase">
              Ecossistema Runaway
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-[-0.03em] text-white sm:text-5xl">
              Planos desenhados para o momento da sua instituição.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-white/68 sm:text-lg">
              Escolha entre <strong className="font-semibold text-white">Slark Base</strong> e{" "}
              <strong className="font-semibold text-white">Slark Pro</strong> — transparência total por estudante ativo e implantação acompanhada.
            </p>
          </motion.div>

          <div className="mx-auto mt-14 grid max-w-5xl gap-6 lg:grid-cols-2">
            {RUNAWAY_PLANS.map((plan, idx) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className={`relative flex flex-col justify-between overflow-hidden rounded-3xl border p-8 sm:p-10 ${
                  plan.featured
                    ? "border-violet-500/60 bg-gradient-to-b from-[#130D2E] via-[#0B091A] to-[#080812] shadow-[0_0_64px_rgba(124,58,237,0.25)]"
                    : "border-white/10 bg-[#0A0A14]"
                }`}
              >
                {plan.featured && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-400 to-transparent"
                  />
                )}

                <div>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-2xl font-bold tracking-tight text-white">
                      {plan.name}
                    </h3>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        plan.featured
                          ? "bg-violet-500/20 text-violet-200 ring-1 ring-violet-400/40"
                          : "bg-white/5 text-white/70 ring-1 ring-white/10"
                      }`}
                    >
                      {plan.badge}
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-white/72">
                    {plan.tagline}
                  </p>

                  <div className="mt-6 border-y border-white/10 py-4 text-xs font-medium tracking-wide text-violet-300 uppercase">
                    {plan.priceNote}
                  </div>

                  <ul className="mt-6 space-y-3.5">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-3 text-sm text-white/85"
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                            plan.featured
                              ? "bg-violet-500/25 text-violet-300"
                              : "bg-white/10 text-white/75"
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
                      ? "bg-violet-600 text-white shadow-[0_0_28px_rgba(124,58,237,0.5)] hover:bg-violet-500"
                      : "border border-white/15 bg-white/5 text-white hover:border-violet-400/50 hover:bg-white/10"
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

      {/* 6. CTA Final & Footer com detalhes geométricos abstratos (órbitas/redes) */}
      <footer
        id="contato"
        className="relative overflow-hidden border-t border-white/10 bg-[#04040A] pt-24 pb-12"
      >
        {/* Detalhes geométricos abstratos sutis (órbitas / redes de aprendizagem) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 520"
          fill="none"
          className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-full w-full max-w-7xl opacity-35"
        >
          <circle cx="600" cy="240" r="180" stroke="url(#slarkOrbit1)" strokeWidth="1" />
          <circle cx="600" cy="240" r="290" stroke="url(#slarkOrbit2)" strokeWidth="1" strokeDasharray="4 8" />
          <circle cx="600" cy="240" r="410" stroke="url(#slarkOrbit1)" strokeWidth="0.75" opacity="0.55" />
          <circle cx="420" cy="240" r="3.5" fill="#A78BFA" />
          <circle cx="890" cy="240" r="3" fill="#C4B5FD" />
          <circle cx="600" cy="60" r="3.5" fill="#8B5CF6" />
          <line x1="420" y1="240" x2="600" y2="60" stroke="#7C3AED" strokeOpacity="0.25" />
          <line x1="600" y1="60" x2="890" y2="240" stroke="#7C3AED" strokeOpacity="0.2" />
          <defs>
            <linearGradient id="slarkOrbit1" x1="200" y1="60" x2="1000" y2="420" gradientUnits="userSpaceOnUse">
              <stop stopColor="#8B5CF6" stopOpacity="0.45" />
              <stop offset="0.5" stopColor="#C4B5FD" stopOpacity="0.12" />
              <stop offset="1" stopColor="#7C3AED" stopOpacity="0.4" />
            </linearGradient>
            <linearGradient id="slarkOrbit2" x1="300" y1="0" x2="900" y2="480" gradientUnits="userSpaceOnUse">
              <stop stopColor="#A78BFA" stopOpacity="0.35" />
              <stop offset="1" stopColor="#4C1D95" stopOpacity="0.08" />
            </linearGradient>
          </defs>
        </svg>

        <div className="relative mx-auto max-w-5xl px-5 text-center sm:px-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-4 py-1.5 text-xs font-semibold tracking-[0.18em] text-violet-200 uppercase">
            Slark · Moorning Group
          </span>
          <h2 className="mt-6 text-3xl font-bold tracking-[-0.035em] text-white sm:text-5xl lg:text-6xl">
            Leve o Método Slark para sua escola.
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg">
            Agende uma demonstração estratégica com nosso time e descubra como a personalização por IA transforma engajamento, desempenho e gestão escolar.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <a
              href={WHATSAPP_DEMO}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-violet-600 px-7 py-3.5 text-sm font-semibold text-white shadow-[0_0_32px_rgba(124,58,237,0.55)] transition-all hover:bg-violet-500"
            >
              Agendar Demonstração
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <a
              href="/login"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white/90 transition-colors hover:border-violet-400/50 hover:bg-white/10"
            >
              Entrar na plataforma
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>

        {/* Footer bottom bar */}
        <div className="relative mx-auto mt-20 max-w-7xl border-t border-white/10 px-5 pt-8 sm:px-8">
          <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
            <div className="flex items-center gap-3">
              <img src="/landing/logo.svg" alt="Slark" width={92} height={20} className="h-5 w-auto" />
              <span className="text-xs text-white/45">
                © {new Date().getFullYear()} Slark · Moorning Group. Cada mente é um universo.
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-white/65">
              <a href={SITE_URL} target="_blank" rel="noreferrer" className="transition-colors hover:text-violet-300">
                slark.site ↗
              </a>
              <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="transition-colors hover:text-violet-300">
                @larkedu ↗
              </a>
              <a href={WHATSAPP_DEMO} target="_blank" rel="noreferrer" className="transition-colors hover:text-violet-300">
                WhatsApp ↗
              </a>
              <a href="/documentacao" className="transition-colors hover:text-violet-300">
                Documentação
              </a>
              <a href="/login" className="transition-colors hover:text-violet-300">
                Entrar no app ↗
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
