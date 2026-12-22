import { usePlano } from '../lib/usePlano'
import MobileOrbitMenu from './MobileOrbitMenu'
import { FloatingDock } from '../../components/ui/floating-dock'
import { usePersonalizacao } from '../context/PersonalizacaoContext'
import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import {
  Menu as MenuIcon, X, LayoutGrid, School, Users, Eye, UsersRound, Target, Trophy,
  BarChart3, BookOpen, GraduationCap, DollarSign,
  Calendar, FileText, Building2, CreditCard, LogOut,
  Kanban, UserPlus, Wallet, ShieldCheck, Sun, Moon,
  ClipboardList, Bell, CalendarClock, CalendarDays, CalendarRange, Wrench,
} from 'lucide-react'

// Menus por perfil (espelham as telas do app real)
const MENUS = {
  admin_slark: [
    { to: '/admin', label: 'Visão Geral', icon: LayoutGrid, end: true },
    { to: '/admin/metricas', label: 'Métricas', icon: BarChart3 },
    { to: '/admin/escolas', label: 'Escolas', icon: Building2 },
    { to: '/admin/turmas', label: 'Turmas', icon: School },
    { to: '/admin/professores', label: 'Professores', icon: GraduationCap },
    { to: '/admin/alunos', label: 'Alunos e Turmas', icon: Users },
    { to: '/admin/pontuacao', label: 'Pontuação Global', icon: Trophy },
    { to: '/admin/financeiro', label: 'Financeiro', icon: Wallet },
    { to: '/admin/leads', label: 'Leads', icon: UserPlus },
    { to: '/admin/usuarios', label: 'Usuários Admin', icon: ShieldCheck },
  ],
  diretor: [
    { to: '/diretor', label: 'Início', icon: LayoutGrid, end: true },
    { to: '/diretor/alunos', label: 'Alunos', icon: Users },
    { to: '/diretor/salas', label: 'Salas', icon: School },
    { to: '/diretor/professores', label: 'Professores', icon: Users },
    { to: '/diretor/materias', label: 'Matérias', icon: BookOpen },
    { to: '/diretor/financeiro', label: 'Financeiro', icon: DollarSign },
    { to: '/diretor/calendario', label: 'Calendário', icon: Calendar },
    { to: '/diretor/aprendizado', label: 'Aprendizado', icon: FileText },
    { to: '/diretor/ranking', label: 'Ranking', icon: Trophy },
    { to: '/diretor/cronograma', label: 'Cronograma', icon: CalendarRange },
  ],
  professor: [
    { to: '/professor/ferramentas', label: 'Ferramentas', icon: Wrench },
    { to: '/professor/notificacoes', label: 'Notificações', icon: Bell },
    { to: '/professor', label: 'Dashboard', icon: LayoutGrid, end: true },
    { to: '/professor/salas', label: 'Salas', icon: School },
    { to: '/professor/observacoes', label: 'Observações', icon: Eye },
    { to: '/professor/desafios', label: 'Desafios', icon: Target },
    { to: '/professor/relatorios', label: 'Relatórios', icon: BarChart3 },
    { to: '/professor/trilhas', label: 'Trilhas', icon: BookOpen },
    { to: '/professor/aprendizado', label: 'Aprendizado', icon: ClipboardList },
    { to: '/professor/aula-slark', label: 'Aula Slark', icon: GraduationCap },
    { to: '/professor/grade', label: 'Minha Grade', icon: CalendarDays },
    { to: '/professor/disponibilidade', label: 'Disponibilidade', icon: CalendarClock },
    { to: '/professor/ranking', label: 'Ranking', icon: Trophy },
  ],
  aluno: [
    { to: '/aluno', label: 'Meu Painel', icon: LayoutGrid, end: true },
    { to: '/aluno/notificacoes', label: 'Notificações', icon: Bell },
    { to: '/aluno/boletim', label: 'Boletim', icon: ClipboardList },
    { to: '/aluno/competencias', label: 'Mapa de Competências', icon: Target },
    { to: '/aluno/trilhas', label: 'Trilhas', icon: BookOpen },
    { to: '/aluno/grade', label: 'Grade de Aulas', icon: CalendarDays },
    { to: '/aluno/time', label: 'Meu Time', icon: UsersRound },
    { to: '/aluno/ranking', label: 'Ranking', icon: Trophy },
  ],
}

export default function BottomNav() {
  const { perfil, sair } = useAuth()
  const { temLive } = usePlano()
  const { tema, alternarTema } = useTheme()
  const { preferencias } = usePersonalizacao()
  const gold = preferencias.skin === 'ouro'
  const noir = preferencias.skin === 'noir'
  const slarkLiveUrl = `/${perfil?.perfil === 'admin_slark' ? 'admin' : perfil?.perfil || 'aluno'}/slark-live`
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const menu = MENUS[perfil?.perfil] || []
  const landing = import.meta.env.VITE_LANDING_URL || '#'
  const [aberto, setAberto] = useState(false)
  const mobileMenu = useRef(null)
  const toggle = useRef(null)

  useEffect(() => { setAberto(false) }, [pathname])

  useEffect(() => {
    if (!aberto) return
    const before = document.body.style.overflow
    const htmlBefore = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    const controls = () => [toggle.current, ...Array.from(mobileMenu.current?.querySelectorAll('a[href],button:not(:disabled)') || [])].filter(Boolean)
    toggle.current?.focus({ preventScroll: true })
    const onKeyDown = event => {
      if (event.key === 'Escape') setAberto(false)
      if (event.key !== 'Tab') return
      const items = controls()
      const index = items.indexOf(document.activeElement)
      if ((event.shiftKey && index <= 0) || (!event.shiftKey && index === items.length - 1)) {
        event.preventDefault()
        items[event.shiftKey ? items.length - 1 : 0]?.focus()
      }
    }
    const onResize=()=>{if(window.innerWidth>=640)setAberto(false)}
    window.addEventListener('resize',onResize)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.documentElement.style.overflow = htmlBefore
      document.body.style.overflow = before
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize',onResize)
      toggle.current?.focus({ preventScroll: true })
    }
  }, [aberto])

  const handleSair = async () => {
    setAberto(false)
    await sair()
    navigate('/login')
  }

  const homeUrl = perfil?.perfil === 'admin_slark' ? '/admin' : `/${perfil?.perfil || 'aluno'}`
  const inicialPerfil = perfil?.nome?.[0]?.toUpperCase() || 'U'
  const themeTitle = gold
    ? 'Slark Gold usa visual claro'
    : noir
      ? 'Noir usa visual preto'
      : tema === 'claro'
        ? 'Mudar para modo escuro'
        : 'Mudar para modo claro'

  const desktopDockItems = [
    {
      id: 'slark-site',
      title: 'Site da Slark',
      href: 'https://slark.site',
      external: true,
      itemClassName: 'slark-floating-dock-brand',
      icon: (
        <svg viewBox="181 0 139 110" fill="currentColor" aria-hidden="true">
          <path d="M249.903 82.7699L222.285 81.3157L189.838 103.981L208.229 62.3992L249.903 82.7699Z" />
          <path d="M262.345 3.08719H239.349L218.938 43.7868L189.361 44.5198L311.29 103.981L262.345 3.08719ZM249.903 16.0259L272.547 65.1646L235.764 47.309L249.903 16.0259Z" />
        </svg>
      ),
    },
    ...(temLive
      ? [{
          id: 'slark-live',
          title: 'Abrir Slark Live',
          to: slarkLiveUrl,
          itemClassName: 'slark-live-link',
          icon: <img src="/slark-live.svg" alt="" className="w-full h-full object-contain" />,
        }]
      : []),
    { id: 'divider-left', divider: true },
    ...menu.map(({ to, label, icon: Icon, end }) => ({
      id: to,
      title: label,
      to,
      end,
      icon: <Icon strokeWidth={1.85} />,
    })),
    { id: 'divider-right', divider: true },
    {
      id: 'perfil',
      title: perfil?.nome || 'Perfil',
      to: '/perfil',
      noIconScale: true,
      itemClassName: 'slark-floating-dock-avatar app-profile-avatar',
      icon: perfil?.avatar_url ? (
        <img src={perfil.avatar_url} alt="" className="w-full h-full object-cover" />
      ) : (
        <span className="w-full h-full flex items-center justify-center font-semibold text-xs">
          {inicialPerfil}
        </span>
      ),
    },
    {
      id: 'tema',
      title: themeTitle,
      onClick: alternarTema,
      disabled: gold || noir,
      icon: tema === 'claro' ? <Moon strokeWidth={1.85} /> : <Sun strokeWidth={1.85} />,
    },
    {
      id: 'sair',
      title: 'Sair',
      onClick: handleSair,
      itemClassName: 'slark-floating-dock-logout',
      icon: <LogOut strokeWidth={1.85} />,
    },
  ]

  return (
    <>
      {/* Desktop/tablet: Floating Dock com magnificação elástica e tooltips */}
      <nav
        aria-label="Navegação do aplicativo"
        className="hidden sm:block fixed left-1/2 -translate-x-1/2 z-50 max-w-[96vw]"
        style={{ bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      >
        <FloatingDock
          items={desktopDockItems}
          showMobile={false}
          compact={menu.length > 9}
        />
      </nav>

      {/* Mobile: dock flutuante centralizado em pílula (Logo Slark · Perfil · Menu) */}
      {!aberto ? (
        <nav
          aria-label="Navegação rápida mobile"
          className="slark-mobile-dock sm:hidden fixed left-1/2 -translate-x-1/2 z-[60] flex items-center gap-1.5 p-1.5 rounded-full backdrop-blur-xl shadow-2xl shadow-black/50"
          style={{ bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          <NavLink
            to={homeUrl}
            end
            aria-label="Ir para o início"
            className="slark-mobile-dock-home w-11 h-11 rounded-full flex items-center justify-center transition active:scale-95"
          >
            <svg viewBox="181 0 139 110" className="w-6 h-6" fill="currentColor" aria-hidden="true">
              <path d="M249.903 82.7699L222.285 81.3157L189.838 103.981L208.229 62.3992L249.903 82.7699Z" />
              <path d="M262.345 3.08719H239.349L218.938 43.7868L189.361 44.5198L311.29 103.981L262.345 3.08719ZM249.903 16.0259L272.547 65.1646L235.764 47.309L249.903 16.0259Z" />
            </svg>
          </NavLink>

          <NavLink
            to="/perfil"
            aria-label="Abrir meu perfil"
            className={({ isActive }) =>
              `slark-mobile-dock-avatar app-profile-avatar !w-11 !h-11 rounded-full flex items-center justify-center font-semibold text-sm overflow-hidden transition active:scale-95 ${isActive ? 'ring-2 ring-white/70' : ''}`
            }
          >
            {perfil?.avatar_url ? (
              <img src={perfil.avatar_url} alt="" className="w-full h-full object-cover" />
            ) : (
              <span>{inicialPerfil}</span>
            )}
          </NavLink>

          <button
            ref={toggle}
            onClick={() => setAberto(true)}
            aria-label="Abrir menu"
            aria-expanded={aberto}
            aria-controls="slark-app-mobile-menu"
            className={`${perfil?.perfil === 'admin_slark' ? 'mobile-admin-orb ' : ''}slark-mobile-toggle w-11 h-11 rounded-full bg-azul text-white flex items-center justify-center active:scale-95 transition`}
          >
            {perfil?.perfil === 'admin_slark' ? <ShieldCheck size={20} /> : <MenuIcon size={20} />}
          </button>
        </nav>
      ) : (
        <button
          ref={toggle}
          onClick={() => setAberto(false)}
          aria-label="Fechar menu"
          aria-expanded={aberto}
          aria-controls="slark-app-mobile-menu"
          className={`${perfil?.perfil === 'admin_slark' ? 'mobile-admin-orb ' : ''}slark-mobile-toggle sm:hidden fixed right-4 z-[60] w-12 h-12 rounded-full bg-azul text-white font-display font-semibold shadow-2xl shadow-azul/40 border border-white/15 flex items-center justify-center active:scale-95 transition`}
          style={{ top: '1rem' }}
        >
          <X size={21} />
        </button>
      )}

      {aberto && (
        <div ref={mobileMenu} id="slark-app-mobile-menu" role="dialog" aria-modal="true" aria-label="Menu do aplicativo" className="slark-mobile-menu sm:hidden fixed inset-0 z-50 bg-bg/97 backdrop-blur-xl flex flex-col" onClick={() => setAberto(false)}>
          <div onClick={event => event.stopPropagation()}>
            <MobileOrbitMenu items={menu} liveUrl={temLive ? slarkLiveUrl : null} perfil={perfil} landing={landing} tema={tema} themeLocked={gold || noir} onTheme={alternarTema} onClose={() => setAberto(false)} onLogout={handleSair} />
          </div>
        </div>
      )}
    </>
  )
}
