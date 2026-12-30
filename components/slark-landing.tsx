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
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  Plus,
} from "lucide-react"
import { SlarkHeader } from "./ui/slark-header"

const WHATSAPP_DEMO =
  "https://wa.me/5511945699915?text=Ol%C3%A1!%20Gostaria%20de%20agendar%20uma%20demonstra%C3%A7%C3%A3o%20do%20M%C3%A9todo%20Slark%20para%20minha%20escola."
const SITE_URL = "https://slark.site"
const INSTAGRAM_URL = "https://instagram.com/larkedu"

const STATS = [
  { value: "4", label: "perfis cognitivos mapeados por IA" },
  { value: "100%", label: "integrado à rotina do Ensino Médio" },
  { value: "360°", label: "ficha individual pronta em PDF" },
  { value: ".XLSX", label: "planilha nativa para alunos e presenças" },
]

const METHOD_SERVICES = [
  {
    code: "01",
    title: "Mapeamento Cognitivo por IA",
    duration: "Contínuo",
    description:
      "Identifica como cada estudante observa, analisa, cria e resolve problemas — eliminando o ensino padronizado que desmotiva o Ensino Médio.",
    chips: ["Observador", "Detalhista", "Criativo", "Raciocínio Lógico"],
    previewLabel: "PERFIS COGNITIVOS",
    previewStat: "4 dimensões ativas",
  },
  {
    code: "02",
    title: "Quartetos Complementares",
    duration: "Por turma",
    description:
      "Forma equipes de 3 a 4 estudantes combinando perfis que se somam. Cada aluno ocupa um papel real nas entregas e projetos da sala.",
    chips: ["Colaboração", "Papéis claros", "Pertencimento", "Autonomia"],
    previewLabel: "TIMES COMPLEMENTARES",
    previewStat: "Equilíbrio automático",
  },
  {
    code: "03",
    title: "Trilhas & Resolução de Problemas",
    duration: "Sala + Casa",
    description:
      "Trilhas interativas com barra fixa de trabalhos, entregas organizadas e feedbacks claros — pensadas para o ritmo de quem está no Ensino Médio.",
    chips: ["Trilhas ativas", "Entregas", "Boletim ao vivo", "Gamificação"],
    previewLabel: "APP SLARK",
    previewStat: "Progresso em tempo real",
  },
  {
    code: "04",
    title: "Slark Live em Tempo Real",
    duration: "Ao vivo",
    description:
      "Quizzes, revisões e torneios por equipes com entrada rápida por PIN, telão protegido contra vazamento de gabarito e pódio automático.",
    chips: ["Entrada por PIN", "Modo Telão", "Torneios", "Pódio"],
    previewLabel: "SLARK LIVE",
    previewStat: "Competição colaborativa",
  },
  {
    code: "05",
    title: "Radar de Atenção & Ficha 360°",
    duration: "Gestão B2B",
    description:
      "Cruza frequência, boletim e entregas vencidas para sinalizar alunos em risco antes da evasão, com Ficha 360° em PDF para reuniões de pais.",
    chips: ["Radar preditivo", "Ficha 360° PDF", "Mural Oficial", "Docentes"],
    previewLabel: "DASHBOARD GESTÃO",
    previewStat: "Decisão baseada em dados",
  },
]

const ECOSYSTEM_WORK = [
  {
    id: "app-slark",
    anchor: undefined,
    client: "App Slark",
    category: "Estudantes · Ensino Médio",
    headline: "Trilhas, boletim e conquistas na palma da mão.",
    metric: "4 perfis",
    metricLabel: "mapeamento contínuo por IA",
    tint: "from-[#dce7ff] via-[#eef3ff] to-[#f7f9ff]",
    mockType: "app" as const,
  },
  {
    id: "aula-slark",
    anchor: undefined,
    client: "Aula Slark",
    category: "Educadores · Rotina Docente",
    headline: "Termômetro de Engajamento e chamada em Excel (.XLSX).",
    metric: "100%",
    metricLabel: "integrado ao diário de sala",
    tint: "from-[#e2f0ff] via-[#eef6ff] to-[#f8fbff]",
    mockType: "aula" as const,
  },
  {
    id: "slark-live",
    anchor: "slark-live",
    client: "Slark Live",
    category: "Tempo Real · Quizzes & Torneios",
    headline: "Dinâmicas gamificadas ao vivo com entrada por PIN.",
    metric: "Ao vivo",
    metricLabel: "telão seguro + pódio automático",
    tint: "from-[#dbe4ff] via-[#e9efff] to-[#f4f7ff]",
    mockType: "live" as const,
  },
  {
    id: "dashboard-admin",
    anchor: "dashboard",
    client: "Dashboard Administrativo",
    category: "Gestão B2B · Diretoria",
    headline: "Radar de Atenção, Ficha 360° em PDF e Planilha Nativa.",
    metric: "360°",
    metricLabel: "visão completa de toda a escola",
    tint: "from-[#e4e9f7] via-[#eff2fa] to-[#f7f9fc]",
    mockType: "dashboard" as const,
  },
]

const RUNAWAY_STEPS = [
  {
    code: "01",
    stage: "Fundação",
    timing: "Físico + Digital",
    title: "Apostilas Integradas com IA",
    description:
      "O Ecossistema Runaway conecta material didático físico e digital à proposta de personalização da Slark, com situações-problema reais pensadas para o Ensino Médio.",
  },
  {
    code: "02",
    stage: "Conexão",
    timing: "Revisão & Entregas",
    title: "Mapas Mentais & Trilhas",
    description:
      "Cada capítulo termina com mapas mentais visuais e se conecta diretamente às trilhas interativas do App Slark, com barra fixa de trabalhos e acompanhamento em tempo real.",
  },
  {
    code: "03",
    stage: "Energia",
    timing: "Sala Ativa",
    title: "Quizzes & Torneios no Slark Live",
    description:
      "Os conteúdos do Runaway viram competições colaborativas ao vivo em sala de aula com entrada por PIN, leitura imediata de acertos e pódio automático por equipe.",
  },
]

const VOICES = [
  {
    quote:
      "Antes a gente só descobria que um aluno estava ficando para trás no conselho de classe. Com o Radar de Atenção e a Ficha 360°, conseguimos agir na mesma semana e conversar com a família com dados claros.",
    author: "Mariana Alencar",
    role: "Diretora Pedagógica · Ensino Médio",
    initials: "MA",
    tag: "Dashboard Administrativo",
  },
  {
    quote:
      "A turma mudou de postura na primeira semana de Slark Live. Quando eles trabalham em quartetos com papéis complementares, até quem nunca levantava a mão começa a puxar a resolução dos problemas.",
    author: "Prof. Ricardo Nogueira",
    role: "Professor de Geografia · 2º e 3º Ano",
    initials: "RN",
    tag: "Aula Slark & Slark Live",
  },
  {
    quote:
      "Não parece só mais um site de tarefa. Ver meu perfil, competir com meu time no Slark Live e acompanhar minhas trilhas faz a aula passar muito mais rápido — dá vontade real de entender a matéria.",
    author: "Lucas Ferreira",
    role: "Estudante · 2º Ano do Ensino Médio",
    initials: "LF",
    tag: "App Slark",
  },
  {
    quote:
      "Subir todas as salas pela Planilha Nativa, puxar a chamada em Excel e disparar comunicados com confirmação de leitura tirou horas de retrabalho da nossa equipe toda semana.",
    author: "Camila Tavares",
    role: "Coordenadora Escolar · Gestão Operacional",
    initials: "CT",
    tag: "Planilha Nativa & Mural",
  },
]

const PLANS = [
  {
    name: "Slark Base",
    badge: "Essencial B2B",
    tagline:
      "Estrutura completa do Método Slark para iniciar a transformação pedagógica da sua escola com implantação acompanhada.",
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
    badge: "Mais escolhido",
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
    a: "O Slark Base entrega toda a fundação do Método Slark (App Slark, Aula Slark, Dashboard Administrativo e planilhas). O Slark Pro acrescenta Slark Live ilimitado, Ecossistema Runaway completo, Radar de Atenção preditivo e Ficha 360° em PDF.",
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

function ProductMockup({ type }: { type: "app" | "aula" | "live" | "dashboard" }) {
  if (type === "app") {
    return (
      <div className="w-full max-w-[380px] rounded-2xl border border-[#080B18]/10 bg-white p-4 shadow-[0_18px_45px_rgba(8,11,24,0.08)]">
        <div className="flex items-center justify-between border-b border-[#080B18]/8 pb-2.5 text-[11px] font-medium text-[#4A5368]">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#2E5BFF]" />
            app.slark.site
          </span>
          <span className="rounded-full bg-[#2E5BFF]/10 px-2 py-0.5 text-[10px] font-semibold text-[#2E5BFF]">
            Criativo · 92% PIA
          </span>
        </div>
        <div className="mt-3 space-y-2.5">
          <div className="rounded-xl bg-[#F4F6FB] p-3">
            <div className="text-[11px] font-semibold text-[#080B18]">
              Trilha · Setores Econômicos do Brasil
            </div>
            <div className="mt-1 text-[10px] text-[#4A5368]">
              Quarteto Águia · 3 de 4 missões concluídas
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#080B18]/10">
              <div className="h-full w-3/4 rounded-full bg-[#2E5BFF]" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-[#080B18]/8 p-2.5">
              <div className="text-[10px] text-[#4A5368]">Pontuação</div>
              <div className="text-base font-bold text-[#080B18]">1.420 pts</div>
            </div>
            <div className="rounded-xl border border-[#080B18]/8 p-2.5">
              <div className="text-[10px] text-[#4A5368]">Ranking Sala</div>
              <div className="text-base font-bold text-[#2E5BFF]">1º lugar</div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (type === "aula") {
    return (
      <div className="w-full max-w-[380px] rounded-2xl border border-[#080B18]/10 bg-white p-4 shadow-[0_18px_45px_rgba(8,11,24,0.08)]">
        <div className="flex items-center justify-between border-b border-[#080B18]/8 pb-2.5 text-[11px] font-medium text-[#4A5368]">
          <span>Termômetro de Engajamento</span>
          <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
            .XLSX sincronizado
          </span>
        </div>
        <div className="mt-3 space-y-2">
          {[
            { name: "2º Ano A · Geografia", pct: 91 },
            { name: "2º Ano B · História", pct: 84 },
            { name: "3º Ano A · Física", pct: 76 },
          ].map((row) => (
            <div key={row.name} className="rounded-xl bg-[#F4F6FB] px-3 py-2">
              <div className="flex items-center justify-between text-[11px] font-medium text-[#080B18]">
                <span>{row.name}</span>
                <span className="font-semibold text-[#2E5BFF]">{row.pct}%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#080B18]/10">
                <div
                  className="h-full rounded-full bg-[#2E5BFF]"
                  style={{ width: `${row.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (type === "live") {
    return (
      <div className="w-full max-w-[380px] rounded-2xl border border-[#080B18]/10 bg-[#070B1E] p-4 text-white shadow-[0_18px_45px_rgba(8,11,24,0.16)]">
        <div className="flex items-center justify-between border-b border-white/10 pb-2.5 text-[11px] text-white/70">
          <span className="flex items-center gap-1.5 font-semibold text-white">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#2E5BFF]" />
            Slark Live · Ao Vivo
          </span>
          <span className="rounded-full bg-[#2E5BFF] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white">
            PIN 090 720
          </span>
        </div>
        <div className="mt-3 rounded-xl bg-white/8 p-3">
          <div className="text-[11px] font-semibold text-white">
            Rodada 04 · Resolução em equipe
          </div>
          <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px]">
            <div className="rounded-lg bg-[#2E5BFF] px-2.5 py-1.5 font-semibold">
              Quarteto Alfa · 940
            </div>
            <div className="rounded-lg bg-white/10 px-2.5 py-1.5 text-white/85">
              Quarteto Vega · 890
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-[380px] rounded-2xl border border-[#080B18]/10 bg-white p-4 shadow-[0_18px_45px_rgba(8,11,24,0.08)]">
      <div className="flex items-center justify-between border-b border-[#080B18]/8 pb-2.5 text-[11px] font-medium text-[#4A5368]">
        <span>Dashboard · Radar de Atenção</span>
        <span className="rounded-full bg-[#2E5BFF]/10 px-2 py-0.5 text-[10px] font-semibold text-[#2E5BFF]">
          Ficha 360° PDF
        </span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[
          { k: "Frequência", v: "94%" },
          { k: "Entregas", v: "88%" },
          { k: "Alertas", v: "3" },
        ].map((item) => (
          <div key={item.k} className="rounded-xl bg-[#F4F6FB] p-2.5">
            <div className="text-[10px] text-[#4A5368]">{item.k}</div>
            <div className="mt-0.5 text-base font-bold text-[#080B18]">{item.v}</div>
          </div>
        ))}
      </div>
      <div className="mt-2.5 flex items-center justify-between rounded-xl border border-[#2E5BFF]/20 bg-[#2E5BFF]/5 px-3 py-2 text-[11px]">
        <span className="font-medium text-[#080B18]">Mural de Comunicados</span>
        <span className="font-semibold text-[#2E5BFF]">96% lido</span>
      </div>
    </div>
  )
}

export default function SlarkLanding() {
  const heroRef = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const targetHeroProgressRef = useRef(0)
  const displayHeroProgressRef = useRef(0)

  const [videoReady, setVideoReady] = useState(false)
  const [stage1Active, setStage1Active] = useState(true)
  const [stage3Active, setStage3Active] = useState(false)
  const [openService, setOpenService] = useState<number>(0)
  const [hoveredService, setHoveredService] = useState<number | null>(null)
  const [activeVoice, setActiveVoice] = useState<number>(0)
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

  // Auto-advance testimonials carousel every 7s (like Overstory)
  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveVoice((prev) => (prev + 1) % VOICES.length)
    }, 7000)
    return () => window.clearInterval(id)
  }, [])

  // Reverse-scrubbed chess video controller (duration -> 0) inside Hero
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
        setStage1Active(pHero < 0.26)
        setStage3Active(pHero > 0.72)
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

  // Synchronized hero stages
  const stage1Opacity = useTransform(heroProgress, [0, 0.18, 0.27], [1, 1, 0])
  const stage1Y = useTransform(heroProgress, [0, 0.27], [0, -40])

  const stage2Opacity = useTransform(heroProgress, [0.32, 0.42, 0.58, 0.68], [0, 1, 1, 0])
  const stage2Y = useTransform(heroProgress, [0.32, 0.48, 0.68], [32, 0, -28])

  const stage3Opacity = useTransform(heroProgress, [0.74, 0.85, 1], [0, 1, 1])
  const stage3Y = useTransform(heroProgress, [0.74, 0.86, 1], [32, 0, 0])

  const bottomVeilOpacity = useTransform(heroProgress, [0.82, 1], [0, 1])

  const safeServiceIndex =
    hoveredService !== null && hoveredService >= 0
      ? hoveredService
      : openService >= 0
      ? openService
      : 0
  const previewService = METHOD_SERVICES[safeServiceIndex] ?? METHOD_SERVICES[0]

  return (
    <div
      className="min-h-screen bg-[#F4F6FB] text-[#080B18] antialiased selection:bg-[#2E5BFF] selection:text-white"
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif" }}
    >
      <style>{`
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
        @keyframes slark-bar-fill {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
        .slark-voice-bar {
          transform-origin: left;
          animation: slark-bar-fill 7s linear forwards;
        }
      `}</style>

      {/* Barra fina de progresso no topo (#2E5BFF) */}
      <motion.div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-50 h-[2.5px] origin-left bg-[#2E5BFF]"
        style={{ scaleX: smoothPageProgress }}
      />

      {/* 0. Barra de menu Halden — INTACTA */}
      <SlarkHeader />

      {/* 1. Hero Scrollytelling com animação reversa do xadrez (400vh) */}
      <section
        id="topo"
        ref={heroRef}
        aria-label="Apresentação Slark"
        className="relative h-[400vh] w-full bg-[#070B1E]"
      >
        <div className="sticky top-0 flex h-screen w-full items-center justify-center overflow-hidden">
          <img
            src="/landing/chess-aerial.jpg"
            alt=""
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ${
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
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-black/15 to-black/55"
          />

          {/* Soft mist veil rising at the very end into Overstory light paper */}
          <motion.div
            aria-hidden="true"
            style={{ opacity: bottomVeilOpacity }}
            className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#F4F6FB] via-[#F4F6FB]/75 to-transparent"
          />

          {/* 0% – 25%: Primeira tela aprovada */}
          <motion.div
            style={{
              opacity: stage1Opacity,
              y: stage1Y,
              willChange: "transform, opacity",
            }}
            className={`absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center ${
              stage1Active ? "pointer-events-auto" : "pointer-events-none"
            }`}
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

          {/* 35% – 65%: Transição */}
          <motion.div
            style={{
              opacity: stage2Opacity,
              y: stage2Y,
              willChange: "transform, opacity",
            }}
            className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center"
          >
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-[0.22em] text-white/85 uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)]">
                ( ✦ ) Método Slark em Movimento
              </p>
              <h2 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-white drop-shadow-[0_6px_30px_rgba(0,0,0,0.75)] sm:text-5xl lg:text-6xl">
                A IA conecta cada estudante à sua melhor jornada.
              </h2>
            </div>
          </motion.div>

          {/* 80% – 100%: Pouso exato no tabuleiro */}
          <motion.div
            style={{
              opacity: stage3Opacity,
              y: stage3Y,
              willChange: "transform, opacity",
            }}
            className={`absolute inset-0 z-20 flex flex-col items-center justify-end px-5 pb-20 text-center sm:px-8 sm:pb-24 ${
              stage3Active ? "pointer-events-auto" : "pointer-events-none"
            }`}
          >
            <div className="max-w-3xl">
              <h2 className="text-3xl font-semibold tracking-[-0.03em] text-white drop-shadow-[0_6px_30px_rgba(0,0,0,0.75)] sm:text-5xl">
                Estratégia pedagógica viva para escolas que lideram o futuro.
              </h2>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={WHATSAPP_DEMO}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#2E5BFF] px-7 py-3 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(46,91,255,0.45)] transition-transform hover:-translate-y-0.5 hover:bg-[#4770FF]"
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
      {/* 2. ( 01 ) MANIFESTO & STATS — Overstory Light Paper (#F4F6FB)         */}
      {/* ===================================================================== */}
      <section className="bg-[#F4F6FB] py-24 sm:py-32">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-10">
          <div className="flex items-center gap-3 text-[13px] font-medium text-[#4A5368]">
            <span className="font-semibold text-[#2E5BFF]">( 01 )</span>
            <span>Sobre o Método Slark</span>
          </div>

          {/* Editorial Manifesto with inline pills (signature Overstory motif) */}
          <motion.p
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6 }}
            className="mt-8 max-w-5xl text-[clamp(28px,4vw,58px)] font-medium leading-[1.12] tracking-[-0.035em] text-[#080B18]"
          >
            Somos um método de educação personalizada para o Ensino Médio.{" "}
            <span className="inline-flex -space-x-2 align-middle">
              {[
                { label: "O", bg: "#2E5BFF" },
                { label: "D", bg: "#0F172A" },
                { label: "C", bg: "#1D4ED8" },
                { label: "R", bg: "#3B82F6" },
              ].map((badge) => (
                <span
                  key={badge.label}
                  className="inline-flex h-[0.88em] w-[0.88em] items-center justify-center rounded-full border-2 border-[#F4F6FB] text-[0.38em] font-bold text-white"
                  style={{ backgroundColor: badge.bg }}
                >
                  {badge.label}
                </span>
              ))}
            </span>{" "}
            Transformamos salas passivas em times que resolvem problemas reais{" "}
            <span className="inline-flex h-[0.82em] items-center rounded-full bg-[#2E5BFF] px-3.5 align-middle">
              <svg
                width="34"
                height="16"
                viewBox="0 0 34 16"
                fill="none"
                aria-hidden="true"
                className="h-[0.42em] w-auto"
              >
                <path
                  d="M2 13L10 7L17 10L31 2"
                  stroke="#FFFFFF"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>{" "}
            com inteligência artificial, dados ao vivo e autonomia para professores e gestores.
          </motion.p>

          {/* 4-Column Stats Grid with hairline top rules */}
          <div className="mt-16 grid grid-cols-2 gap-x-8 gap-y-10 lg:grid-cols-4">
            {STATS.map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                className="border-t border-[#080B18]/12 pt-5"
              >
                <div className="text-[clamp(36px,4.2vw,60px)] font-semibold leading-none tracking-[-0.04em] text-[#080B18] tabular-nums">
                  {stat.value}
                </div>
                <p className="mt-3 text-sm leading-snug text-[#4A5368]">
                  {stat.label}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 3. ( 02 ) MÉTODO SLARK — Interactive Services Accordion               */}
      {/* ===================================================================== */}
      <section id="metodo" className="bg-[#F4F6FB] py-20 sm:py-28">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <div className="flex items-center gap-3 text-[13px] font-medium text-[#4A5368]">
                <span className="font-semibold text-[#2E5BFF]">( 02 )</span>
                <span>Método Slark</span>
              </div>
              <h2 className="mt-4 text-[clamp(32px,4.2vw,56px)] font-semibold leading-[1.06] tracking-[-0.04em] text-[#080B18]">
                Uma metodologia completa para o aluno, o docente e a gestão.
              </h2>
            </div>

            {/* Subtle floating preview card (Overstory hover preview motif) */}
            <div className="hidden w-[250px] shrink-0 rounded-2xl border border-[#080B18]/10 bg-white p-4 shadow-[0_14px_34px_rgba(8,11,24,0.07)] lg:block">
              <div className="flex items-center justify-between text-[10px] font-semibold tracking-[0.16em] text-[#2E5BFF] uppercase">
                <span>{previewService.previewLabel}</span>
                <span>{previewService.code}</span>
              </div>
              <div className="mt-2 text-base font-semibold tracking-tight text-[#080B18]">
                {previewService.previewStat}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {previewService.chips.slice(0, 3).map((chip) => (
                  <span
                    key={chip}
                    className="rounded-full bg-[#F4F6FB] px-2.5 py-0.5 text-[10px] font-medium text-[#4A5368]"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* 5-Row Accordion List */}
          <div className="mt-14 border-t border-[#080B18]/12">
            {METHOD_SERVICES.map((svc, idx) => {
              const isOpen = openService === idx
              return (
                <div
                  key={svc.code}
                  onMouseEnter={() => setHoveredService(idx)}
                  onMouseLeave={() => setHoveredService(null)}
                  className={`border-b border-[#080B18]/12 transition-colors duration-300 ${
                    isOpen ? "bg-[#2E5BFF]/[0.05]" : "hover:bg-[#2E5BFF]/[0.035]"
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenService(isOpen ? -1 : idx)}
                    className="grid w-full grid-cols-[44px_1fr_auto] items-center gap-4 px-2 py-6 text-left sm:grid-cols-[70px_1fr_140px_48px] sm:px-4 sm:py-7"
                  >
                    <span className="font-mono text-xs font-semibold text-[#2E5BFF]">
                      {svc.code}
                    </span>
                    <span
                      className={`text-[clamp(22px,3vw,42px)] font-medium leading-tight tracking-[-0.03em] text-[#080B18] transition-transform duration-300 ${
                        isOpen ? "translate-x-2" : "group-hover:translate-x-2"
                      }`}
                    >
                      {svc.title}
                    </span>
                    <span className="hidden text-right text-sm font-medium text-[#4A5368] sm:block">
                      {svc.duration}
                    </span>
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-full border transition-all duration-300 ${
                        isOpen
                          ? "rotate-45 border-[#080B18] bg-[#080B18] text-white"
                          : "border-[#080B18]/20 bg-white text-[#080B18]"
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
                        transition={{ duration: 0.28, ease: "easeOut" }}
                        className="overflow-hidden"
                      >
                        <div className="pb-7 pl-2 pr-4 sm:pl-[86px] sm:pr-16">
                          <p className="max-w-2xl text-sm leading-relaxed text-[#4A5368] sm:text-base">
                            {svc.description}
                          </p>
                          <div className="mt-4 flex flex-wrap gap-2">
                            {svc.chips.map((chip) => (
                              <span
                                key={chip}
                                className="rounded-full border border-[#080B18]/12 bg-white px-3.5 py-1 text-xs font-medium text-[#080B18]"
                              >
                                {chip}
                              </span>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 4. ( 03 ) ECOSSISTEMA DO PRODUTO — Overstory Card Showcase + Mockups  */}
      {/* ===================================================================== */}
      <section id="ecossistema" className="bg-[#F4F6FB] py-20 sm:py-28">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="flex items-center gap-3 text-[13px] font-medium text-[#4A5368]">
                <span className="font-semibold text-[#2E5BFF]">( 03 )</span>
                <span>Ecossistema do Produto</span>
              </div>
              <h2 className="mt-4 text-[clamp(32px,4.2vw,56px)] font-semibold leading-[1.06] tracking-[-0.04em] text-[#080B18]">
                Interfaces que alunos e escolas amam usar.
              </h2>
            </div>
            <span className="font-mono text-xs font-medium text-[#4A5368]">
              04 frentes integradas
            </span>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            {ECOSYSTEM_WORK.map((card, idx) => (
              <motion.article
                key={card.id}
                id={card.anchor}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: idx * 0.06 }}
                className="group overflow-hidden rounded-[28px] border border-[#080B18]/10 bg-white shadow-[0_12px_36px_rgba(8,11,24,0.04)] transition-shadow duration-300 hover:shadow-[0_24px_60px_rgba(8,11,24,0.1)]"
              >
                {/* Top artwork zone with embedded UI mockup */}
                <div
                  className={`relative flex min-h-[250px] items-center justify-center bg-gradient-to-br ${card.tint} p-6 sm:min-h-[280px] sm:p-8`}
                >
                  <div className="transition-transform duration-300 group-hover:-translate-y-2">
                    <ProductMockup type={card.mockType} />
                  </div>
                </div>

                {/* Bottom Overstory card footer */}
                <div className="flex flex-col justify-between gap-5 p-6 sm:flex-row sm:items-end sm:p-8">
                  <div className="max-w-md">
                    <div className="flex items-center gap-2.5 text-xs font-semibold text-[#4A5368]">
                      <span className="text-[#080B18]">{card.client}</span>
                      <span>·</span>
                      <span>{card.category}</span>
                    </div>
                    <h3 className="mt-2 text-xl font-semibold leading-snug tracking-[-0.02em] text-[#080B18] sm:text-2xl">
                      {card.headline}
                    </h3>
                  </div>

                  <div className="shrink-0 sm:text-right">
                    <div className="text-2xl font-bold tracking-tight text-[#2E5BFF] sm:text-3xl">
                      {card.metric}
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-[#4A5368]">
                      {card.metricLabel}
                    </div>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>

          {/* Closing Accent CTA Card (signature Overstory card #5) */}
          <div className="mt-6 flex flex-col items-start justify-between gap-6 rounded-[28px] bg-[#2E5BFF] p-8 text-white sm:flex-row sm:items-center sm:p-10">
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] text-white/75 uppercase">
                PRÓXIMO PASSO
              </p>
              <h3 className="mt-2 text-2xl font-semibold tracking-[-0.03em] sm:text-4xl">
                Sua escola, a próxima a operar com a Slark.
              </h3>
            </div>
            <a
              href={WHATSAPP_DEMO}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#080B18] px-7 py-3.5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5"
            >
              Agendar demonstração
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 5. ( 04 ) ECOSSISTEMA RUNAWAY — Overstory Sticky 2-Column Process     */}
      {/* ===================================================================== */}
      <section
        id="runaway"
        className="border-t border-[#080B18]/10 bg-gradient-to-b from-[#F4F6FB] to-[#EAF0FF] py-24 sm:py-32"
      >
        <div className="mx-auto max-w-[1240px] px-5 sm:px-10">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3 text-[13px] font-medium text-[#4A5368]">
              <span className="font-semibold text-[#2E5BFF]">( 04 )</span>
              <span>Ecossistema Runaway</span>
            </div>
            <h2 className="mt-4 text-[clamp(32px,4.2vw,56px)] font-semibold leading-[1.06] tracking-[-0.04em] text-[#080B18]">
              Conteúdo que abre caminhos dentro e fora da sala.
            </h2>
          </div>

          <div className="mt-14 grid gap-12 lg:grid-cols-12">
            {/* Left Sticky Visual Column */}
            <div className="lg:col-span-5">
              <div className="sticky top-28 rounded-[28px] border border-[#080B18]/10 bg-white p-7 shadow-[0_20px_50px_rgba(8,11,24,0.06)] sm:p-9">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#2E5BFF]/10 px-3 py-1 text-xs font-semibold text-[#2E5BFF]">
                  Material Didático + IA
                </span>
                <h3 className="mt-5 text-2xl font-semibold tracking-[-0.025em] text-[#080B18]">
                  Do livro físico ao pódio do Slark Live.
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#4A5368]">
                  O Runaway integra apostilas físicas, mapas mentais, trilhas digitais e quizzes ao vivo em um único fluxo contínuo de aprendizagem.
                </p>

                {/* Visual flow diagram */}
                <div className="mt-7 space-y-3">
                  {[
                    { n: "01", t: "Apostilas Integradas", sub: "Problemas reais do Ensino Médio" },
                    { n: "02", t: "Mapas Mentais & Trilhas", sub: "Revisão visual + barra de trabalhos" },
                    { n: "03", t: "Quizzes no Slark Live", sub: "Dinâmicas em equipe por PIN" },
                  ].map((node) => (
                    <div
                      key={node.n}
                      className="flex items-center gap-3.5 rounded-2xl border border-[#080B18]/8 bg-[#F4F6FB] p-3.5"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2E5BFF] font-mono text-xs font-semibold text-white">
                        {node.n}
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-[#080B18]">{node.t}</div>
                        <div className="text-xs text-[#4A5368]">{node.sub}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Steps Column */}
            <div className="space-y-10 lg:col-span-7">
              {RUNAWAY_STEPS.map((step, idx) => (
                <motion.div
                  key={step.code}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ duration: 0.5, delay: idx * 0.06 }}
                  className="border-t border-[#080B18]/15 pt-8"
                >
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-xs font-semibold text-[#4A5368]">
                        {step.code}
                      </span>
                      <span className="text-lg font-medium italic text-[#2E5BFF]">
                        {step.stage}
                      </span>
                    </div>
                    <span className="text-xs font-semibold tracking-wider text-[#4A5368] uppercase">
                      {step.timing}
                    </span>
                  </div>
                  <h3 className="mt-4 text-[clamp(28px,3.4vw,46px)] font-semibold leading-[1.08] tracking-[-0.03em] text-[#080B18]">
                    {step.title}
                  </h3>
                  <p className="mt-4 max-w-xl text-base leading-relaxed text-[#4A5368]">
                    {step.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 6. ( ✦ ) DARK CANOPY BAND — Overstory Quote Carousel (#070B1E)        */}
      {/* ===================================================================== */}
      <section className="relative overflow-hidden bg-[#070B1E] py-24 text-white sm:py-32">
        {/* Subtle blurred chessboard texture + blue ambient glow */}
        <img
          src="/landing/chess-ground.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-15 blur-xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-[#2E5BFF]/25 blur-[110px]"
        />

        <div className="relative mx-auto max-w-[1240px] px-5 sm:px-10">
          <div className="flex items-center gap-3 text-[13px] font-medium text-white/70">
            <span className="font-semibold text-[#5B82FF]">( ✦ )</span>
            <span>Depoimentos</span>
          </div>

          <div className="mt-10 min-h-[210px] sm:min-h-[230px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeVoice}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.35 }}
              >
                <blockquote className="max-w-4xl text-[clamp(26px,3.6vw,52px)] font-medium leading-[1.15] tracking-[-0.03em] text-white">
                  “{VOICES[activeVoice].quote}”
                </blockquote>

                <div className="mt-10 flex flex-wrap items-center gap-5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#2E5BFF] to-[#5B82FF] text-sm font-bold text-white">
                    {VOICES[activeVoice].initials}
                  </div>
                  <div>
                    <div className="text-base font-semibold text-white">
                      {VOICES[activeVoice].author}
                    </div>
                    <div className="text-xs text-white/65">
                      {VOICES[activeVoice].role}
                    </div>
                  </div>
                  <span className="hidden h-7 w-px bg-white/20 sm:block" />
                  <span className="rounded-full border border-white/20 bg-white/5 px-3.5 py-1 text-xs font-semibold text-white/90">
                    {VOICES[activeVoice].tag}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Carousel Controls */}
          <div className="mt-12 flex items-center gap-4">
            <button
              type="button"
              aria-label="Anterior"
              onClick={() =>
                setActiveVoice((prev) => (prev - 1 + VOICES.length) % VOICES.length)
              }
              className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:bg-white hover:text-[#070B1E]"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2.5">
              {VOICES.map((v, idx) => (
                <button
                  key={v.author}
                  type="button"
                  aria-label={`Depoimento ${idx + 1}`}
                  aria-pressed={activeVoice === idx}
                  onClick={() => setActiveVoice(idx)}
                  className="relative h-[3px] w-12 overflow-hidden rounded-full bg-white/20"
                >
                  {activeVoice === idx && (
                    <span
                      key={`bar-${activeVoice}`}
                      className="slark-voice-bar absolute inset-0 rounded-full bg-[#2E5BFF]"
                    />
                  )}
                </button>
              ))}
            </div>

            <button
              type="button"
              aria-label="Próximo"
              onClick={() => setActiveVoice((prev) => (prev + 1) % VOICES.length)}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:bg-white hover:text-[#070B1E]"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 7. ( 05 ) PLANOS — Overstory Cards (ZERO PREÇOS)                      */}
      {/* ===================================================================== */}
      <section id="precos" className="bg-[#F4F6FB] py-24 sm:py-32">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-10">
          <div className="mx-auto max-w-2xl text-center">
            <div className="inline-flex items-center gap-3 text-[13px] font-medium text-[#4A5368]">
              <span className="font-semibold text-[#2E5BFF]">( 05 )</span>
              <span>Planos</span>
            </div>
            <h2 className="mt-4 text-[clamp(32px,4.2vw,56px)] font-semibold leading-[1.06] tracking-[-0.04em] text-[#080B18]">
              Planos claros para o momento da sua instituição.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#4A5368]">
              Escolha entre <strong className="font-semibold text-[#080B18]">Slark Base</strong> e{" "}
              <strong className="font-semibold text-[#080B18]">Slark Pro</strong> — proposta sob medida para a realidade da sua escola.
            </p>
          </div>

          <div className="mx-auto mt-14 grid max-w-5xl gap-6 lg:grid-cols-2">
            {PLANS.map((plan, idx) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                className={`flex flex-col justify-between rounded-[26px] border p-8 sm:p-10 ${
                  plan.featured
                    ? "border-[#2E5BFF] bg-[#070B1E] text-white shadow-[0_24px_60px_rgba(7,11,30,0.22)]"
                    : "border-[#080B18]/12 bg-white text-[#080B18]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-3xl font-semibold tracking-[-0.03em]">
                      {plan.name}
                    </h3>
                    <span
                      className={`rounded-full px-3.5 py-1 text-xs font-semibold ${
                        plan.featured
                          ? "bg-[#2E5BFF] text-white"
                          : "bg-[#F4F6FB] text-[#4A5368]"
                      }`}
                    >
                      {plan.badge}
                    </span>
                  </div>

                  <p
                    className={`mt-5 border-b pb-6 text-sm leading-relaxed ${
                      plan.featured
                        ? "border-white/12 text-white/75"
                        : "border-[#080B18]/10 text-[#4A5368]"
                    }`}
                  >
                    {plan.tagline}
                  </p>

                  <ul className="mt-6 space-y-3.5">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className={`flex items-start gap-3 text-sm ${
                          plan.featured ? "text-white/90" : "text-[#080B18]/85"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                            plan.featured
                              ? "bg-[#2E5BFF]/25 text-[#5B82FF]"
                              : "bg-[#2E5BFF]/10 text-[#2E5BFF]"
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
                      : "border border-[#080B18]/20 bg-white text-[#080B18] hover:border-[#080B18] hover:bg-[#080B18] hover:text-white"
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

      {/* ===================================================================== */}
      {/* 8. ( 06 ) FAQ — Overstory 2-Column Asymmetric Split                   */}
      {/* ===================================================================== */}
      <section id="faq" className="border-t border-[#080B18]/10 bg-[#F4F6FB] py-24 sm:py-32">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-10">
          <div className="grid gap-12 lg:grid-cols-12">
            {/* Left Column + Contact Card */}
            <div className="lg:col-span-5">
              <div className="flex items-center gap-3 text-[13px] font-medium text-[#4A5368]">
                <span className="font-semibold text-[#2E5BFF]">( 06 )</span>
                <span>Dúvidas</span>
              </div>
              <h2 className="mt-4 text-[clamp(32px,4vw,52px)] font-semibold leading-[1.06] tracking-[-0.04em] text-[#080B18]">
                O que gestores perguntam primeiro.
              </h2>

              <div className="mt-8 rounded-[22px] border border-[#080B18]/10 bg-white p-6 shadow-[0_12px_32px_rgba(8,11,24,0.04)]">
                <p className="text-sm font-medium leading-relaxed text-[#4A5368]">
                  Ficou alguma dúvida sobre implantação ou turmas? Converse direto com nosso time.
                </p>
                <a
                  href={WHATSAPP_DEMO}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#080B18]/20 px-5 py-2.5 text-sm font-semibold text-[#080B18] transition-colors hover:border-[#080B18] hover:bg-[#080B18] hover:text-white"
                >
                  Chamar no WhatsApp
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>

            {/* Right Column: Accordion */}
            <div className="border-t border-[#080B18]/12 lg:col-span-7">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx
                return (
                  <div key={item.q} className="border-b border-[#080B18]/12 py-5">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 text-left"
                    >
                      <span className="text-base font-semibold text-[#080B18] sm:text-lg">
                        {item.q}
                      </span>
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                          isOpen
                            ? "rotate-45 border-[#080B18] bg-[#080B18] text-white"
                            : "border-[#080B18]/20 bg-white text-[#080B18]"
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
                          <p className="pt-3 pr-10 text-sm leading-relaxed text-[#4A5368] sm:text-base">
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
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 9. BOOKING FINALE CTA — Overstory Framed Chessboard Window            */}
      {/* ===================================================================== */}
      <section className="bg-[#F4F6FB] px-4 pb-10 sm:px-8 sm:pb-14">
        <div className="relative mx-auto max-w-[1360px] overflow-hidden rounded-[32px] bg-[#070B1E] px-6 py-24 text-center text-white sm:px-12 sm:py-32">
          <img
            src="/landing/chess-ground.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-55"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070B1E]/60 via-[#070B1E]/45 to-[#070B1E]/80"
          />

          <div className="relative mx-auto max-w-3xl">
            <h2 className="text-[clamp(36px,5.5vw,84px)] font-semibold leading-[1.02] tracking-[-0.04em] text-white drop-shadow-[0_6px_30px_rgba(0,0,0,0.6)]">
              Leve a Slark para a sua escola!
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
              Agende uma demonstração estratégica com nosso time e descubra como a personalização por IA transforma engajamento, desempenho e gestão escolar.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <a
                href={WHATSAPP_DEMO}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#2E5BFF] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_14px_34px_rgba(46,91,255,0.45)] transition-transform hover:-translate-y-0.5 hover:bg-[#4770FF]"
              >
                Agendar Demonstração
                <ArrowUpRight className="h-4 w-4" />
              </a>
              <a
                href="/login"
                className="hero-glass-btn inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold"
              >
                Entrar na plataforma
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 10. FOOTER — Overstory Deep Navy + Giant Display Wordmark             */}
      {/* ===================================================================== */}
      <footer id="contato" className="overflow-hidden bg-[#070B1E] pt-20 text-white">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-10">
          <div className="grid gap-12 lg:grid-cols-12">
            {/* Left brand column */}
            <div className="lg:col-span-5">
              <img
                src="/landing/logo.svg"
                alt="Slark"
                width={108}
                height={24}
                className="h-6 w-auto"
              />
              <p className="mt-5 max-w-sm text-lg font-medium leading-snug text-white/85">
                O método de educação que faz o aluno querer estudar.
              </p>
              <a
                href={WHATSAPP_DEMO}
                target="_blank"
                rel="noreferrer"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#2E5BFF] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#4770FF]"
              >
                Falar com a Slark
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>

            {/* Right 3 link columns */}
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
              <div>
                <h4 className="text-xs font-semibold tracking-[0.16em] text-white/45 uppercase">
                  Plataforma
                </h4>
                <ul className="mt-4 space-y-2.5 text-sm text-white/80">
                  <li>
                    <a href="#metodo" className="transition-colors hover:text-white">
                      Método Slark
                    </a>
                  </li>
                  <li>
                    <a href="#ecossistema" className="transition-colors hover:text-white">
                      App & Aula Slark
                    </a>
                  </li>
                  <li>
                    <a href="#slark-live" className="transition-colors hover:text-white">
                      Slark Live
                    </a>
                  </li>
                  <li>
                    <a href="#dashboard" className="transition-colors hover:text-white">
                      Dashboard
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-semibold tracking-[0.16em] text-white/45 uppercase">
                  Ecossistema
                </h4>
                <ul className="mt-4 space-y-2.5 text-sm text-white/80">
                  <li>
                    <a href="#runaway" className="transition-colors hover:text-white">
                      Ecossistema Runaway
                    </a>
                  </li>
                  <li>
                    <a href="#precos" className="transition-colors hover:text-white">
                      Planos
                    </a>
                  </li>
                  <li>
                    <a href="/documentacao" className="transition-colors hover:text-white">
                      Documentação
                    </a>
                  </li>
                  <li>
                    <a href="/login" className="transition-colors hover:text-white">
                      Entrar no app
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-semibold tracking-[0.16em] text-white/45 uppercase">
                  Canais
                </h4>
                <ul className="mt-4 space-y-2.5 text-sm text-white/80">
                  <li>
                    <a
                      href={SITE_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="transition-colors hover:text-white"
                    >
                      slark.site ↗
                    </a>
                  </li>
                  <li>
                    <a
                      href={INSTAGRAM_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="transition-colors hover:text-white"
                    >
                      @larkedu ↗
                    </a>
                  </li>
                  <li>
                    <a
                      href={WHATSAPP_DEMO}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 transition-colors hover:text-white"
                    >
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      WhatsApp ↗
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Signature Giant Official SLARK SVG Wordmark */}
          <div aria-hidden="true" className="mt-16 select-none px-1 sm:mt-20">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 884.84 176.18"
              className="mx-auto h-auto w-full max-w-[1160px]"
              fill="url(#slarkFooterGrad)"
            >
              <defs>
                <linearGradient id="slarkFooterGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5B82FF" />
                  <stop offset="58%" stopColor="#2E5BFF" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#070B1E" stopOpacity="0.08" />
                </linearGradient>
              </defs>
              <path d="M132.13,54.37h33.55s-3.1-29.42-33.55-45.42S48,3.28,48,3.28C48,3.28,0,13.08,8.78,64.18c0,0-3.61,29.42,67.1,36.13,18.71,1.78,32.3,2.4,41.35,4.58,11.02,2.66,21.32,8.52,20.28,21.31-1.65,20.43-23.39,25.18-40.23,25.85-9.73.39-19.5-.39-29.15-1.67,0,0-34.58-5.16-35.1-33.03H0s-2.06,58.84,82.84,58.84,85.94-49.55,85.94-49.55c0,0,20.13-50.06-93.94-53.68,0,0-37.23-3.05-36.65-22.19.52-17.03,17.03-30.97,61.42-24.26,0,0,30.97,2.58,32.52,27.87Z" />
              <rect x="183.23" y="2.24" width="29.94" height="169.29" />
              <rect x="723.96" y="2.24" width="29.94" height="172.23" />
              <polygon points="803.74 108.31 847.21 176.18 877.15 176.18 834.32 108.31 803.74 108.31" />
              <polygon points="884.84 2.24 753.9 174.47 723.96 174.47 854.26 2.24 884.84 2.24" />
              <polygon points="183.23 171.53 183.23 141.6 317.94 141.6 304 171.53 183.23 171.53" />
              <polygon points="419.59 138.88 373.22 136.44 318.74 174.47 349.62 104.7 419.59 138.88" />
              <path d="M440.48,5.18h-38.61l-34.27,68.29-49.66,1.23,204.72,99.77L440.48,5.18ZM419.59,26.89l38.02,82.45-61.76-29.96,23.74-52.49Z" />
              <path d="M710.9,174.47l-47.39-72.18c17.82-8.39,30.24-24.75,31.32-43.8.05-.9.08-1.8.08-2.7,0-.99-.04-1.98-.1-2.96-.01-.2-.04-.4-.05-.6-.06-.81-.14-1.61-.24-2.41-.02-.15-.04-.31-.07-.46-.12-.87-.26-1.74-.43-2.59-.01-.07-.03-.14-.04-.21-.19-.95-.4-1.89-.65-2.82h0s0,0,0,0c-6.01-22.89-28.74-40-56.03-40.43v-.02h-101.56v75.1h-65.8v29.94h65.8v66.16h29.94v-66.16h71.26l44.02,66.16h29.95ZM565.68,33.21h63.8v.17c.99-.07,1.99-.12,3-.12,17.45,0,31.71,8.71,32.57,22.53-.87,13.81-15.12,22.52-32.57,22.52-.15,0-.31.02-.46.05h-66.34v-45.16Z" />
            </svg>
          </div>

          {/* Bottom Legal Bar */}
          <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-white/12 py-7 text-xs text-white/55 sm:flex-row">
            <span>© {new Date().getFullYear()} Slark Educação.</span>
            <span>Cada mente é um universo.</span>
            <a
              href="#topo"
              className="inline-flex items-center gap-1.5 font-medium text-white/80 transition-colors hover:text-white"
            >
              Voltar ao topo
              <ArrowUp className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
