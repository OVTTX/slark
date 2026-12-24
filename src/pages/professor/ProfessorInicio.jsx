import { PainelLoading } from '../../components/SlarkLoading'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { salasDoProfessor } from '../../lib/salasProfessor'
import {
  BentoCard,
  BentoDotNumber,
  BentoAnimatedNumber,
  BentoHalfGauge,
  BentoTickBar,
  BentoCapsuleBars,
} from '../../../components/ui/slark-bento-primitives'
import {
  Users, GraduationCap, BookOpen, ArrowRight, ArrowUpRight, ChevronRight,
  Trophy, Star, AlertTriangle, Send, CalendarDays,
} from 'lucide-react'

const META_APRENDIZADO = 80 // meta estipulada pra média geral das turmas
const CORTE_APROVACAO = 60 // aprendizado mais recente >= isso conta como "aprovado"

function tempoRelativo(iso) {
  if (!iso) return ''
  const diffMs = Date.now() - new Date(iso).getTime()
  const min = Math.floor(diffMs / 60000)
  if (min < 1) return 'agora mesmo'
  if (min < 60) return `há ${min} min`
  const horas = Math.floor(min / 60)
  if (horas < 24) return `${horas}h atrás`
  const dias = Math.floor(horas / 24)
  if (dias === 1) return 'ontem'
  return `há ${dias} dias`
}

function rotuloData(iso) {
  const data = new Date(iso)
  const hoje = new Date()
  const amanha = new Date(hoje.getTime() + 86400000)
  const mesmodia = (a, b) => a.toDateString() === b.toDateString()
  if (mesmodia(data, hoje)) return 'Hoje'
  if (mesmodia(data, amanha)) return 'Amanhã'
  return data.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}

export default function ProfessorInicio() {
  const { perfil } = useAuth()
  const navigate = useNavigate()
  const [carregando, setCarregando] = useState(true)
  const [stats, setStats] = useState({ totalAlunos: 0, mediaGeral: null, taxaAprovacao: null, ministradas: 0, previstas: 0 })
  const [turmas, setTurmas] = useState([])
  const [proximasAulas, setProximasAulas] = useState([])
  const [atividades, setAtividades] = useState([])

  useEffect(() => {
    if (!perfil?.id) return
    async function carregar() {
      setCarregando(true)
      try {
        const { data: salasData } = await salasDoProfessor(perfil.id, 'id, nome')
        const salas = salasData || []
        const salaIds = salas.map((s) => s.id)

        if (salaIds.length === 0) {
          setStats({ totalAlunos: 0, mediaGeral: null, taxaAprovacao: null, ministradas: 0, previstas: 0 })
          setTurmas([])
          setProximasAulas([])
          setAtividades([])
          return
        }

        const [
          { data: alunosData },
          { data: materiasData },
          { data: avaliacoesData },
          { data: trilhasData },
          { data: eventosData },
          { data: presencasData },
        ] = await Promise.all([
          supabase.from('alunos').select('id, nome, sala_id, pontos').in('sala_id', salaIds),
          supabase.from('sala_materias').select('sala_id, materias(nome)').in('sala_id', salaIds),
          supabase.from('avaliacoes_aprendizado').select('aluno_id, sala_id, valor, data').in('sala_id', salaIds),
          supabase.from('trilhas').select('id, sala_id, trilha_blocos(id)').eq('professor_id', perfil.id),
          supabase.from('eventos').select('*').in('sala_id', salaIds).gte('inicio', new Date().toISOString()).order('inicio').limit(4),
          supabase.from('presencas').select('sala_id, data').eq('professor_id', perfil.id),
        ])

        const alunos = alunosData || []
        const alunoIds = alunos.map((a) => a.id)
        const salaPorId = Object.fromEntries(salas.map((s) => [s.id, s]))

        // matéria(s) por sala
        const materiasPorSala = {}
        for (const m of materiasData || []) {
          if (!materiasPorSala[m.sala_id]) materiasPorSala[m.sala_id] = []
          if (m.materias?.nome) materiasPorSala[m.sala_id].push(m.materias.nome)
        }

        // média geral + taxa de aprovação (aprendizado mais recente de cada aluno)
        const maisRecentePorAluno = {}
        for (const a of avaliacoesData || []) {
          const atual = maisRecentePorAluno[a.aluno_id]
          if (!atual || a.data > atual.data) maisRecentePorAluno[a.aluno_id] = a
        }
        const valoresRecentes = Object.values(maisRecentePorAluno).map((a) => a.valor)
        const mediaGeral = valoresRecentes.length ? Math.round(valoresRecentes.reduce((s, v) => s + v, 0) / valoresRecentes.length) : null
        const taxaAprovacao = valoresRecentes.length
          ? Math.round((valoresRecentes.filter((v) => v >= CORTE_APROVACAO).length / valoresRecentes.length) * 100)
          : null

        // aulas ministradas (dias distintos com chamada feita) vs previstas (+ aulas futuras já agendadas)
        const diasMinistrados = new Set((presencasData || []).map((p) => `${p.sala_id}_${p.data}`))
        const ministradas = diasMinistrados.size
        const { count: futurasCount } = await supabase
          .from('eventos').select('id', { count: 'exact', head: true }).in('sala_id', salaIds).gte('inicio', new Date().toISOString())
        const previstas = ministradas + (futurasCount || 0)

        // por turma: alunos, média, meta de conteúdo (progresso médio nas trilhas da sala)
        const blocosPorSala = {}
        for (const t of trilhasData || []) {
          const chaveSalas = t.sala_id ? [t.sala_id] : salaIds // trilha sem sala = vale pra todas as turmas do professor
          for (const sid of chaveSalas) {
            if (!blocosPorSala[sid]) blocosPorSala[sid] = new Set()
            for (const b of t.trilha_blocos || []) blocosPorSala[sid].add(b.id)
          }
        }
        // conta quantas conclusões de bloco (aluno x bloco) realmente valem pra
        // sala dele, pra tirar a média de % de conteúdo visto por aluno
        let progressoPorSala = {}
        if (alunoIds.length) {
          const { data: progressoData } = await supabase.from('trilha_bloco_progresso').select('aluno_id, bloco_id').in('aluno_id', alunoIds)
          for (const p of progressoData || []) {
            const aluno = alunos.find((a) => a.id === p.aluno_id)
            if (!aluno) continue
            const sid = aluno.sala_id
            if (!blocosPorSala[sid]?.has(p.bloco_id)) continue
            progressoPorSala[sid] = (progressoPorSala[sid] || 0) + 1
          }
        }

        const turmasMontadas = salas.map((s) => {
          const alunosDaSala = alunos.filter((a) => a.sala_id === s.id)
          const avaliacoesDaSala = (avaliacoesData || []).filter((a) => a.sala_id === s.id)
          const mediaSala = avaliacoesDaSala.length
            ? Math.round(avaliacoesDaSala.reduce((sum, a) => sum + a.valor, 0) / avaliacoesDaSala.length)
            : null
          const totalBlocos = blocosPorSala[s.id]?.size || 0
          const feitos = progressoPorSala[s.id] || 0
          const metaConteudo = totalBlocos ? Math.round((feitos / (totalBlocos * Math.max(1, alunosDaSala.length))) * 100) : 0
          return {
            id: s.id,
            nome: s.nome,
            materia: materiasPorSala[s.id]?.[0] || 'Sem matéria',
            alunos: alunosDaSala.length,
            media: mediaSala,
            metaConteudo: Math.min(100, metaConteudo),
          }
        })
        setTurmas(turmasMontadas)

        setProximasAulas((eventosData || []).map((e) => ({ ...e, salaNome: salaPorId[e.sala_id]?.nome || '' })))

        setStats({ totalAlunos: alunos.length, mediaGeral, taxaAprovacao, ministradas, previstas })

        // feed de atividades recentes: pontos, trilhas concluídas, entregas enviadas
        const alunoPorId = Object.fromEntries(alunos.map((a) => [a.id, a]))
        let feed = []
        if (alunoIds.length) {
          const [{ data: pontData }, { data: conclusoesData }, { data: entregasData }] = await Promise.all([
            supabase.from('pontuacoes').select('aluno_id, pontos, motivo, criada_em').in('aluno_id', alunoIds).order('criada_em', { ascending: false }).limit(5),
            supabase.from('trilha_conclusoes').select('aluno_id, trilha_id, concluida_em, trilhas(titulo)').in('aluno_id', alunoIds).order('concluida_em', { ascending: false }).limit(5),
            supabase.from('entregas').select('aluno_id, atividade_id, entregue_em, status, atividades(titulo)').in('aluno_id', alunoIds).eq('status', 'entregue').order('entregue_em', { ascending: false }).limit(5),
          ])

          for (const p of pontData || []) {
            feed.push({
              tipo: 'pontos', quando: p.criada_em,
              texto: `${alunoPorId[p.aluno_id]?.nome || 'Aluno'} ${p.pontos >= 0 ? 'ganhou' : 'perdeu'} pontos`,
              sub: p.motivo || 'Pontuação lançada', badge: `${p.pontos >= 0 ? '+' : ''}${p.pontos} pts`,
              salaNome: salaPorId[alunoPorId[p.aluno_id]?.sala_id]?.nome,
            })
          }
          for (const c of conclusoesData || []) {
            feed.push({
              tipo: 'trilha', quando: c.concluida_em,
              texto: `${alunoPorId[c.aluno_id]?.nome || 'Aluno'} completou a trilha`,
              sub: c.trilhas?.titulo || '', badge: null,
              salaNome: salaPorId[alunoPorId[c.aluno_id]?.sala_id]?.nome,
            })
          }
          for (const e of entregasData || []) {
            feed.push({
              tipo: 'entrega', quando: e.entregue_em,
              texto: `${alunoPorId[e.aluno_id]?.nome || 'Aluno'} enviou uma atividade`,
              sub: e.atividades?.titulo || '', badge: null,
              salaNome: salaPorId[alunoPorId[e.aluno_id]?.sala_id]?.nome,
            })
          }
          feed = feed.filter((f) => f.quando).sort((a, b) => new Date(b.quando) - new Date(a.quando)).slice(0, 3)

          const alunosEmRisco = alunosData?.filter((a) => (a.pontos || 0) === 0).length || 0
          if (alunosEmRisco > 0) {
            feed.push({
              tipo: 'alerta', quando: null,
              texto: `${alunosEmRisco} aluno${alunosEmRisco === 1 ? '' : 's'} em risco de progresso lento`,
              sub: 'Ainda sem nenhuma pontuação', badge: 'Alerta',
            })
          }
        }
        setAtividades(feed)
      } catch (e) {
        console.error(e)
      } finally {
        setCarregando(false)
      }
    }
    carregar()
  }, [perfil?.id])

  const mediaConteudoGeral = turmas.length
    ? Math.round(turmas.reduce((s, t) => s + (t.metaConteudo || 0), 0) / turmas.length)
    : 0
  const progressoAulas = stats.previstas > 0
    ? Math.min(100, Math.round((stats.ministradas / stats.previstas) * 100))
    : 0
  const barrasTurmas = turmas.slice(0, 6).map((t, idx) => ({
    label: t.nome.length > 10 ? t.nome.slice(0, 9) + '…' : t.nome,
    value: t.media ?? t.metaConteudo ?? 0,
    accent: idx === 0,
  }))

  return (
    <div className="sfb">
      <header className="sfb-top">
        <div className="sfb-title-group">
          <h1 className="sfb-title">Olá, {perfil?.nome?.split(' ')[0] || 'Professor'}!</h1>
          <p className="sfb-subtitle">Bem-vindo à Slark, a nova educação.</p>
        </div>
        <div className="sfb-actions">
          <button
            type="button"
            onClick={() => navigate('/professor/salas')}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-semibold hover:bg-white/[0.12] transition"
          >
            Ver todas as turmas <ArrowRight size={13} />
          </button>
        </div>
      </header>

      {carregando ? (
        <PainelLoading />
      ) : (
        <div className="sfb-grid">
          {/* Hero Azul (8 cols): Média Geral + barras por turma */}
          <BentoCard tone="blue" span="sfb-span-8" index={0} label="Média Geral das Turmas" className="min-h-[340px] justify-between">
            <div>
              <div className="sfb-row">
                <h2 className="sfb-ttl flex items-center gap-2">
                  <GraduationCap size={18} className="opacity-85" /> Média Geral
                </h2>
                <span className="sfb-chip">Meta {META_APRENDIZADO}%</span>
              </div>

              <div className="mt-5 flex flex-wrap items-end gap-4">
                <BentoDotNumber value={stats.mediaGeral} suffix="%" pitch={7} />
                <div className="pb-1">
                  <div className="sfb-delta">
                    {stats.mediaGeral != null
                      ? stats.mediaGeral >= META_APRENDIZADO
                        ? '↑ Acima da meta'
                        : `${META_APRENDIZADO - stats.mediaGeral}% para a meta`
                      : 'Sem avaliações'}
                  </div>
                  <div className="sfb-muted mt-0.5">
                    {turmas.length} turma{turmas.length === 1 ? '' : 's'} · {stats.totalAlunos} alunos
                  </div>
                </div>
              </div>
            </div>

            {barrasTurmas.length > 0 ? (
              <div className="mt-4">
                <BentoCapsuleBars items={barrasTurmas} max={100} suffix="%" />
              </div>
            ) : (
              <p className="sfb-muted mt-6">Você ainda não tem turmas cadastradas.</p>
            )}
          </BentoCard>

          {/* Grafite Gauge (4 cols): Taxa de Aprovação */}
          <BentoCard tone="graph" span="sfb-span-4" index={1} label="Taxa de Aprovação" className="min-h-[340px] justify-between">
            <div className="sfb-row">
              <h2 className="sfb-ttl">Taxa de Aprovação</h2>
              <span className="sfb-chip sfb-chip-soft">Corte ≥ {CORTE_APROVACAO}%</span>
            </div>

            <BentoHalfGauge percent={stats.taxaAprovacao} caption={`aprendizado ≥ ${CORTE_APROVACAO}%`} />

            <ul className="sfb-list mt-1">
              <li className="sfb-list-row">
                <i className="sfb-dot" style={{ background: 'var(--sfb-c1)' }} />
                <span className="flex-1 font-semibold">Total de Alunos</span>
                <span className="font-mono text-xs">{stats.totalAlunos}</span>
              </li>
              <li className="sfb-list-row">
                <i className="sfb-dot" style={{ background: 'var(--sfb-c2)' }} />
                <span className="flex-1 font-semibold">Turmas Ativas</span>
                <span className="font-mono text-xs">{turmas.length}</span>
              </li>
              <li className="sfb-list-row">
                <i className="sfb-dot" style={{ background: 'var(--sfb-c3)' }} />
                <span className="flex-1 font-semibold">Aulas Ministradas</span>
                <span className="font-mono text-xs">{stats.ministradas}/{stats.previstas}</span>
              </li>
            </ul>
          </BentoCard>

          {/* KPI Row (4 × 3 cols) */}
          <BentoCard tone="lime" span="sfb-span-3" index={2} label="Total de Alunos" className="min-h-[168px] justify-between">
            <div className="sfb-row">
              <span className="sfb-cap">Total de Alunos</span>
              <span className="sfb-chip">Ativos</span>
            </div>
            <div className="my-3 flex items-center gap-2.5">
              <Users size={24} className="opacity-90 shrink-0" />
              <span className="sfb-big">
                <BentoAnimatedNumber value={stats.totalAlunos} />
              </span>
            </div>
            <div className="sfb-muted text-[11px]">Alunos ativos cadastrados</div>
          </BentoCard>

          <BentoCard tone="glass" span="sfb-span-3" index={3} label="Aulas Ministradas" className="min-h-[168px] justify-between">
            <div className="sfb-row">
              <span className="sfb-cap">Aulas Ministradas</span>
              <BookOpen size={15} className="opacity-60" />
            </div>
            <div className="my-2 flex items-baseline justify-between gap-2">
              <span className="sfb-big text-[2rem]">
                <BentoAnimatedNumber value={stats.ministradas} />
              </span>
              <span className="sfb-muted text-[11px]">de {stats.previstas} previstas</span>
            </div>
            <BentoTickBar percent={progressoAulas} />
          </BentoCard>

          <BentoCard tone="glass" span="sfb-span-3" index={4} label="Meta de Conteúdo" className="min-h-[168px] justify-between">
            <div className="sfb-row">
              <span className="sfb-cap">Meta de Conteúdo</span>
              <span className="sfb-muted text-[11px]">{turmas.length} turmas</span>
            </div>
            <div className="my-2 flex items-baseline justify-between gap-2">
              <span className="sfb-big text-[2rem]">
                <BentoAnimatedNumber value={mediaConteudoGeral} format={(n) => `${Math.round(n)}%`} />
              </span>
              <span className="sfb-muted text-[11px]">média das trilhas</span>
            </div>
            <BentoTickBar percent={mediaConteudoGeral} />
          </BentoCard>

          <BentoCard tone="glass" span="sfb-span-3" index={5} label="Próximas Aulas" className="min-h-[168px] justify-between">
            <div className="sfb-row">
              <span className="sfb-cap">Agenda</span>
              <CalendarDays size={15} className="opacity-60" />
            </div>
            <div className="my-2 flex items-baseline justify-between gap-2">
              <span className="sfb-big text-[2rem]">
                <BentoAnimatedNumber value={proximasAulas.length} />
              </span>
              <span className="sfb-muted text-[11px] truncate max-w-[60%] text-right">
                {proximasAulas[0] ? rotuloData(proximasAulas[0].inicio) : 'Sem eventos'}
              </span>
            </div>
            <div className="sfb-muted text-[11px] truncate">
              {proximasAulas[0]?.titulo || 'Nenhuma aula agendada'}
            </div>
          </BentoCard>

          {/* Bottom Row: Turmas Ativas (Pink 5) + Atividades Recentes (Copper 4) + Próximas Aulas (Green 3) */}
          <BentoCard tone="pink" span="sfb-span-5" index={6} label="Turmas Ativas" className="min-h-[320px] justify-between">
            <div>
              <div className="sfb-row mb-3">
                <h2 className="sfb-ttl">Turmas Ativas</h2>
                <button type="button" onClick={() => navigate('/professor/salas')} className="sfb-arrow-btn">
                  Ver todas <ArrowUpRight size={14} />
                </button>
              </div>

              {turmas.length === 0 ? (
                <p className="sfb-muted py-6">Você ainda não tem turmas cadastradas.</p>
              ) : (
                <div className="space-y-4">
                  {turmas.slice(0, 3).map((t) => (
                    <div key={t.id} className="pt-3 first:pt-0 border-t first:border-t-0 border-white/15">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-white text-sm truncate">{t.nome}</div>
                          <div className="text-[11px] text-white/65 truncate">{t.materia} · {t.alunos} alunos</div>
                        </div>
                        <div className="shrink-0 text-right font-mono text-xs">
                          <span className="text-white font-semibold">{t.media != null ? `${t.media}%` : '—'}</span>
                          <span className="text-white/60 ml-2">trilha {t.metaConteudo}%</span>
                        </div>
                      </div>
                      <div className="mt-2">
                        <BentoTickBar percent={t.metaConteudo} ticks={32} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </BentoCard>

          <BentoCard tone="copper" span="sfb-span-4" index={7} label="Atividades Recentes dos Alunos" className="min-h-[320px] justify-between">
            <div>
              <div className="sfb-row mb-3">
                <h2 className="sfb-ttl">Atividades Recentes</h2>
                <span className="sfb-chip sfb-chip-soft">{atividades.length}</span>
              </div>

              {atividades.length === 0 ? (
                <p className="sfb-muted py-6">Nenhuma atividade recente.</p>
              ) : (
                <ul className="sfb-list">
                  {atividades.map((a, i) => {
                    const Icone = a.tipo === 'trilha' ? Star : a.tipo === 'pontos' ? Trophy : a.tipo === 'alerta' ? AlertTriangle : Send
                    return (
                      <li key={i} className="sfb-list-row items-start">
                        <span className="shrink-0 w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-white mt-0.5">
                          <Icone size={14} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs sm:text-sm font-semibold text-white leading-snug">{a.texto}</div>
                          <div className="text-[11px] text-white/60 mt-0.5 truncate">
                            {[a.salaNome, a.sub, tempoRelativo(a.quando)].filter(Boolean).join(' • ')}
                          </div>
                        </div>
                        {a.badge && <span className="sfb-chip shrink-0">{a.badge}</span>}
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('/professor/relatorios')}
              className="sfb-arrow-btn mt-4"
            >
              Ver histórico completo <ChevronRight size={13} />
            </button>
          </BentoCard>

          <BentoCard tone="green" span="sfb-span-3" index={8} label="Próximas Aulas Agendadas" className="min-h-[320px] justify-between">
            <div>
              <div className="sfb-row mb-3">
                <h2 className="sfb-ttl">Próximas Aulas</h2>
                <CalendarDays size={16} className="opacity-80" />
              </div>

              {proximasAulas.length === 0 ? (
                <p className="sfb-muted py-6">Nenhuma aula agendada.</p>
              ) : (
                <ul className="sfb-list">
                  {proximasAulas.map((ev) => (
                    <li key={ev.id} className="sfb-list-row items-start">
                      <span className="sfb-chip shrink-0">
                        {new Date(ev.inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs sm:text-sm font-semibold text-white truncate">{ev.titulo}</div>
                        <div className="text-[11px] text-white/65 truncate">
                          {[rotuloData(ev.inicio), ev.salaNome].filter(Boolean).join(' · ')}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </BentoCard>
        </div>
      )}
    </div>
  )
}
