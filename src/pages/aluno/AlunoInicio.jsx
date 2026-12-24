import { PainelLoading } from '../../components/SlarkLoading'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import SininhoNotificacoes from '../../components/SininhoNotificacoes'
import {
  BentoCard,
  BentoDotNumber,
  BentoAnimatedNumber,
  BentoHalfGauge,
  BentoTickBar,
  BentoWaveSpark,
} from '../../../components/ui/slark-bento-primitives'
import { Rocket, GraduationCap, Flame, Clock3, ArrowRight, ArrowUpRight, CheckCircle2 } from 'lucide-react'

function tempoRelativo(iso) {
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

export default function AlunoInicio() {
  const { perfil } = useAuth()
  const navigate = useNavigate()
  const [aluno, setAluno] = useState(null)
  const [trilhaRetomar, setTrilhaRetomar] = useState(null) // { trilha, percentual }
  const [materiaPorId, setMateriaPorId] = useState({})
  const [aprendizado, setAprendizado] = useState([]) // avaliacoes_aprendizado do aluno
  const [pontuacoesRecentes, setPontuacoesRecentes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (!perfil?.id) return
    async function carregar() {
      setCarregando(true)
      setErro('')
      try {
        const { data: alunoData, error: eAluno } = await supabase
          .from('alunos').select('*, caracteristicas(nome, cor, descricao)').eq('usuario_id', perfil.id).maybeSingle()
        if (eAluno) throw eAluno
        setAluno(alunoData)

        if (alunoData?.id) {
          const [{ data: materiasData }, { data: aprendizadoData }, { data: pontData }] = await Promise.all([
            supabase.from('materias').select('id, nome').eq('escola_id', perfil.escola_id),
            supabase.from('avaliacoes_aprendizado').select('materia_id, valor, data').eq('aluno_id', alunoData.id),
            supabase.from('pontuacoes').select('pontos, motivo, criada_em').eq('aluno_id', alunoData.id).order('criada_em', { ascending: false }).limit(4),
          ])
          setMateriaPorId(Object.fromEntries((materiasData || []).map((m) => [m.id, m.nome])))
          setAprendizado(aprendizadoData || [])
          setPontuacoesRecentes(pontData || [])

          await carregarTrilhaParaRetomar(alunoData)
        }
      } catch (e) {
        console.error(e)
        setErro('Não foi possível carregar seu painel. Confira a conexão com o Supabase.')
      } finally {
        setCarregando(false)
      }
    }

    async function carregarTrilhaParaRetomar(alunoData) {
      const { data: trilhasData } = await supabase
        .from('trilhas').select('*, materias(nome), trilha_blocos(*)')
        .eq('escola_id', perfil.escola_id).eq('status', 'publicado')
        .or(`sala_id.eq.${alunoData.sala_id},sala_id.is.null`)
        .order('criada_em', { ascending: false })

      const trilhas = (trilhasData || [])
        .map((t) => ({ ...t, blocos: (t.trilha_blocos || []).sort((a, b) => a.ordem - b.ordem) }))
        .filter((t) => t.blocos.length > 0)
      if (trilhas.length === 0) return

      const { data: conclusoesData } = await supabase.from('trilha_conclusoes').select('trilha_id').eq('aluno_id', alunoData.id)
      const concluidas = new Set((conclusoesData || []).map((c) => c.trilha_id))
      const pendentes = trilhas.filter((t) => !concluidas.has(t.id))
      if (pendentes.length === 0) return

      const { data: progressoData } = await supabase
        .from('trilha_bloco_progresso').select('bloco_id, trilha_id')
        .eq('aluno_id', alunoData.id).in('trilha_id', pendentes.map((t) => t.id))

      const progressoPorTrilha = {}
      for (const p of progressoData || []) {
        if (!progressoPorTrilha[p.trilha_id]) progressoPorTrilha[p.trilha_id] = new Set()
        progressoPorTrilha[p.trilha_id].add(p.bloco_id)
      }

      // prioriza uma trilha já iniciada; senão, a mais recente disponível
      const emAndamento = pendentes.find((t) => progressoPorTrilha[t.id]?.size > 0)
      const escolhida = emAndamento || pendentes[0]
      const feitos = progressoPorTrilha[escolhida.id]?.size || 0
      const percentual = escolhida.blocos.length ? Math.round((feitos / escolhida.blocos.length) * 100) : 0
      setTrilhaRetomar({ trilha: escolhida, percentual })
    }

    carregar()
  }, [perfil?.id, perfil?.escola_id])

  if (carregando) return <PainelLoading withTitle />

  if (!aluno) {
    return (
      <div>
        <h1 className="text-4xl font-bold text-white tracking-tight">Meu Painel</h1>
        <p className="mt-4 text-texto/60">{erro || 'Ainda não encontramos seu cadastro de aluno. Fale com seu professor.'}</p>
      </div>
    )
  }

  // Progresso médio das matérias: média geral de todas as avaliações de aprendizado já lançadas.
  const porMateria = {}
  for (const a of aprendizado) {
    if (!porMateria[a.materia_id]) porMateria[a.materia_id] = []
    porMateria[a.materia_id].push(a.valor)
  }
  const mediasPorMateria = Object.entries(porMateria).map(([id, vals]) => ({
    nome: materiaPorId[id] || 'Matéria',
    media: vals.reduce((s, v) => s + v, 0) / vals.length,
  }))
  const progressoMedio = mediasPorMateria.length
    ? Math.round(mediasPorMateria.reduce((s, m) => s + m.media, 0) / mediasPorMateria.length)
    : null
  const materiaDestaque = mediasPorMateria.length
    ? mediasPorMateria.reduce((a, b) => (b.media > a.media ? b : a))
    : null

  // PIA (Porcentagem Imediata de Aprendizado): média só do lançamento mais recente de cada matéria.
  const maisRecentePorMateria = {}
  for (const a of aprendizado) {
    const atual = maisRecentePorMateria[a.materia_id]
    if (!atual || a.data > atual.data) maisRecentePorMateria[a.materia_id] = a
  }
  const valoresRecentes = Object.values(maisRecentePorMateria).map((a) => a.valor)
  const pia = valoresRecentes.length
    ? Math.round(valoresRecentes.reduce((s, v) => s + v, 0) / valoresRecentes.length)
    : null

  const primeiroNome = aluno.nome.split(' ')[0]
  const totalAulas = trilhaRetomar?.trilha.blocos.length || 0

  const avaliacoesOrdenadas = [...aprendizado]
    .filter((a) => a.valor != null)
    .sort((a, b) => String(a.data).localeCompare(String(b.data)))
  const curvaValores = avaliacoesOrdenadas.slice(-8).map((a) => Math.round(Number(a.valor)))
  const curvaRotulos = avaliacoesOrdenadas.slice(-8).map((a) =>
    a.data ? new Date(`${a.data}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }) : ''
  )

  const materiasOrdenadas = [...mediasPorMateria].sort((a, b) => b.media - a.media)
  const somaMedias = materiasOrdenadas.reduce((s, m) => s + m.media, 0)
  const coresGauge = ['var(--sfb-c1)', 'var(--sfb-c2)', 'var(--sfb-c3)', 'var(--sfb-c4)']
  const segmentosGauge = somaMedias > 0
    ? materiasOrdenadas.slice(0, 4).map((m, i) => ({
        share: m.media / somaMedias,
        color: coresGauge[i % coresGauge.length],
      }))
    : undefined

  const ultimoPonto = pontuacoesRecentes[0]

  return (
    <div className="sfb slark-student-dashboard">
      <header className="sfb-top">
        <div className="sfb-title-group">
          <h1 className="sfb-title">Seja bem-vindo de volta, {primeiroNome}.</h1>
          <p className="sfb-subtitle">Boas-vindas à Slark, a nova educação.</p>
        </div>
        <div className="sfb-actions">
          <SininhoNotificacoes />
        </div>
      </header>

      <div className="sfb-grid">
        {/* Hero Azul (8 cols): Sua Pontuação + curva de evolução */}
        <BentoCard tone="blue" span="sfb-span-8" index={0} label="Sua Pontuação" className="min-h-[320px] justify-between">
          <div>
            <div className="sfb-row">
              <h2 className="sfb-ttl flex items-center gap-2">
                <Rocket size={17} className="opacity-80" /> Sua Pontuação
              </h2>
              <span className="sfb-chip">Pontos acumulados</span>
            </div>

            <div className="mt-5 flex flex-wrap items-end gap-4">
              <BentoDotNumber value={aluno.pontos ?? 0} pitch={7} />
              <div className="pb-1">
                {ultimoPonto ? (
                  <div className="sfb-delta">
                    {ultimoPonto.pontos >= 0 ? '↑ +' : '↓ '}
                    {ultimoPonto.pontos} pts
                  </div>
                ) : (
                  <div className="sfb-delta">Ativo</div>
                )}
                <div className="sfb-muted mt-0.5">
                  {ultimoPonto?.motivo || 'Evolução do seu aprendizado'}
                </div>
              </div>
            </div>
          </div>

          {curvaValores.length >= 2 ? (
            <BentoWaveSpark values={curvaValores} labels={curvaRotulos} suffix="%" />
          ) : (
            <div className="mt-6 flex items-center justify-between gap-4 pt-4 border-t border-white/15">
              <span className="sfb-muted">Complete trilhas e atividades para acompanhar sua curva de evolução.</span>
              <button type="button" onClick={() => navigate('/aluno/competencias')} className="sfb-arrow-btn shrink-0">
                Competências <ArrowUpRight size={14} />
              </button>
            </div>
          )}
        </BentoCard>

        {/* Grafite Gauge (4 cols): Progresso médio das matérias */}
        <BentoCard tone="graph" span="sfb-span-4" index={1} label="Progresso médio das matérias" className="min-h-[320px] justify-between">
          <div className="sfb-row">
            <h2 className="sfb-ttl">Progresso médio</h2>
            <span className="sfb-chip sfb-chip-soft">
              {mediasPorMateria.length} matéria{mediasPorMateria.length === 1 ? '' : 's'}
            </span>
          </div>

          <BentoHalfGauge percent={progressoMedio} caption="das matérias" segments={segmentosGauge} />

          <ul className="sfb-list mt-2">
            {materiasOrdenadas.length > 0 ? (
              materiasOrdenadas.slice(0, 3).map((m, i) => (
                <li key={m.nome} className="sfb-list-row">
                  <i className="sfb-dot" style={{ background: coresGauge[i % coresGauge.length] }} />
                  <span className="flex-1 font-semibold truncate">{m.nome}</span>
                  <span className="font-mono text-xs text-white/85">{Math.round(m.media)}%</span>
                </li>
              ))
            ) : (
              <li className="sfb-muted text-center py-2">Ainda sem avaliações lançadas.</li>
            )}
          </ul>
        </BentoCard>

        {/* KPI Row (4 × 3 cols) */}
        <BentoCard tone="lime" span="sfb-span-3" index={2} label="PIA" className="min-h-[168px] justify-between">
          <div className="sfb-row">
            <span className="sfb-cap">PIA</span>
            <span className="sfb-chip">Imediata</span>
          </div>
          <div className="my-3 flex items-center gap-2">
            <Flame size={24} className="opacity-90 shrink-0" />
            <span className="sfb-big">
              {pia != null ? <BentoAnimatedNumber value={pia} format={(n) => `${Math.round(n)}%`} /> : '—'}
            </span>
          </div>
          <div className="sfb-muted text-[11px]">Porcentagem Imediata de Aprendizado</div>
        </BentoCard>

        <BentoCard tone="glass" span="sfb-span-3" index={3} label="Sua característica" className="min-h-[168px] justify-between">
          <div className="sfb-row">
            <span className="sfb-cap">Sua característica</span>
            <Clock3 size={15} className="opacity-60" />
          </div>
          <div className="my-3 text-2xl sm:text-3xl font-light tracking-tight leading-none truncate">
            {aluno.caracteristicas?.nome || '—'}
          </div>
          <div className="sfb-muted text-[11px]">Este mês</div>
        </BentoCard>

        <BentoCard tone="glass" span="sfb-span-3" index={4} label="Matéria destaque" className="min-h-[168px] justify-between">
          <div className="sfb-row">
            <span className="sfb-cap">Matéria destaque</span>
            <GraduationCap size={15} className="opacity-60" />
          </div>
          <div className="my-2 flex items-baseline justify-between gap-2">
            <span className="sfb-big text-[2rem]">
              {materiaDestaque ? <BentoAnimatedNumber value={Math.round(materiaDestaque.media)} format={(n) => `${Math.round(n)}%`} /> : '—'}
            </span>
            <span className="sfb-muted truncate max-w-[55%] text-right">
              {materiaDestaque ? materiaDestaque.nome : 'Sem dados'}
            </span>
          </div>
          <BentoTickBar percent={materiaDestaque ? Math.round(materiaDestaque.media) : 0} />
        </BentoCard>

        <BentoCard tone="glass" span="sfb-span-3" index={5} label="Progresso na trilha" className="min-h-[168px] justify-between">
          <div className="sfb-row">
            <span className="sfb-cap">Trilha atual</span>
            <span className="sfb-muted text-[11px]">{totalAulas} aula{totalAulas === 1 ? '' : 's'}</span>
          </div>
          <div className="my-2 flex items-baseline justify-between gap-2">
            <span className="sfb-big text-[2rem]">
              {trilhaRetomar ? <BentoAnimatedNumber value={trilhaRetomar.percentual} format={(n) => `${Math.round(n)}%`} /> : '—'}
            </span>
            <span className="sfb-muted text-[11px]">concluído</span>
          </div>
          <BentoTickBar percent={trilhaRetomar?.percentual ?? 0} />
        </BentoCard>

        {/* Bottom Row: Trilha Recomendada (Pink 7 cols) + Atividades Recentes (Copper 5 cols) */}
        <BentoCard tone="pink" span="sfb-span-7" index={6} label="Sua Trilha Recomendada" className="min-h-[280px] justify-between">
          {trilhaRetomar ? (
            <>
              <div>
                <div className="sfb-row flex-wrap">
                  <span className="sfb-cap">Sua Trilha Recomendada</span>
                  <div className="flex items-center gap-2">
                    <span className="sfb-chip">Recomendada</span>
                    {trilhaRetomar.trilha.materias?.nome && (
                      <span className="sfb-chip sfb-chip-soft lowercase">
                        {trilhaRetomar.trilha.materias.nome}
                      </span>
                    )}
                  </div>
                </div>

                <h2 className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight">
                  {trilhaRetomar.trilha.titulo}
                </h2>
                {trilhaRetomar.trilha.descricao && (
                  <p className="mt-2 text-sm text-white/75 leading-relaxed line-clamp-2">
                    {trilhaRetomar.trilha.descricao}
                  </p>
                )}
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-between text-xs text-white/75 mb-2">
                  <span>{totalAulas} aula{totalAulas === 1 ? '' : 's'}</span>
                  <span className="font-mono font-semibold text-white">{trilhaRetomar.percentual}% concluído</span>
                </div>
                <BentoTickBar percent={trilhaRetomar.percentual} ticks={42} />

                <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                  <p className="text-[11px] text-white/65 leading-snug max-w-[34ch]">
                    Esteja preparado antes de entrar na sala (não é obrigatório, mas é bom :))
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate(`/aluno/trilhas/${trilhaRetomar.trilha.id}`)}
                    className="shrink-0 flex items-center gap-2 pl-5 pr-1.5 py-1.5 rounded-full bg-white text-[#120410] font-semibold text-sm active:scale-[0.98] transition"
                  >
                    Continuar
                    <span className="w-8 h-8 rounded-full bg-[#120410] text-white flex items-center justify-center">
                      <ArrowRight size={14} />
                    </span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="my-auto text-center py-8">
              <span className="sfb-cap">Sua Trilha Recomendada</span>
              <p className="mt-3 text-sm text-white/75">Nenhuma trilha disponível pra recomendar agora.</p>
            </div>
          )}
        </BentoCard>

        <BentoCard tone="copper" span="sfb-span-5" index={7} label="Atividades Recentes" className="min-h-[280px] justify-between">
          <div>
            <div className="sfb-row mb-3">
              <h2 className="sfb-ttl">Atividades Recentes</h2>
              <span className="sfb-chip sfb-chip-soft">{pontuacoesRecentes.length} recentes</span>
            </div>

            {pontuacoesRecentes.length === 0 ? (
              <p className="sfb-muted py-6">Ainda sem atividades pontuadas.</p>
            ) : (
              <ul className="sfb-list">
                {pontuacoesRecentes.map((p, i) => (
                  <li key={i} className="sfb-list-row">
                    <span className="shrink-0 w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-white">
                      <CheckCircle2 size={14} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-white truncate">{p.motivo || 'Pontuação'}</div>
                      <div className="text-[11px] text-white/60">{tempoRelativo(p.criada_em)}</div>
                    </div>
                    <span className="sfb-chip">
                      {p.pontos >= 0 ? '+' : ''}{p.pontos} pts
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate('/aluno/competencias')}
            className="sfb-arrow-btn mt-4"
          >
            Ver histórico completo de pontos <ArrowRight size={13} />
          </button>
        </BentoCard>
      </div>
    </div>
  )
}
