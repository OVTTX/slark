import { PainelLoading } from '../../components/SlarkLoading'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import StatCard from '../../components/StatCard'
import SininhoNotificacoes from '../../components/SininhoNotificacoes'
import { Rocket, GraduationCap, Flame, Clock3, ArrowRight, CheckCircle2 } from 'lucide-react'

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

  return (
    <div className="slark-student-dashboard slark-bento">
      <div className="slark-dashboard-heading flex items-center sm:items-start justify-between gap-3">
        <div>
          <p className="hidden sm:block text-[13px] text-texto/45">Boas-vindas à Slark, a nova educação.</p>
          <h1 className="sm:mt-1 !text-[1.15rem] !font-normal !not-italic !tracking-[-0.015em] text-white/95 leading-snug sm:!text-4xl sm:!font-bold sm:!italic sm:!tracking-tight">
            Seja bem-vindo de volta, {primeiroNome}.
          </h1>
        </div>
        <SininhoNotificacoes />
      </div>

      <div className="slark-dashboard-grid">
        <div className="slark-dashboard-stats mt-5 sm:mt-8 grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
          <div className="slark-home-tile slark-home-pontos">
            <StatCard icon={Rocket} label="Sua Pontuação" value={aluno.pontos} sub="Pontos acumulados" />
          </div>
          <div className="slark-home-tile slark-home-progresso">
            <StatCard
              icon={GraduationCap}
              label="Progresso médio das matérias"
              value={progressoMedio != null ? `${progressoMedio}%` : '—'}
              sub={materiaDestaque ? `${Math.round(materiaDestaque.media)}% é de ${materiaDestaque.nome}` : 'Ainda sem avaliações lançadas'}
            />
          </div>
          <div className="slark-home-tile slark-home-pia">
            <StatCard
              icon={Flame}
              label="PIA"
              value={pia != null ? `${pia}%` : '—'}
              sub="Porcentagem Imediata de Aprendizado"
            />
          </div>
          <div className="slark-home-tile slark-home-trait">
            <StatCard
              icon={Clock3}
              label="Sua característica"
              value={aluno.caracteristicas?.nome || '—'}
              sub="Este mês"
            />
          </div>
        </div>

        <div className="slark-dashboard-details mt-5 sm:mt-8 grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
          <div className="slark-dashboard-trail lg:col-span-2">
            <h2 className="text-[1.05rem] sm:text-lg font-normal sm:font-bold text-white/95 mb-2.5 sm:mb-3">Sua trilha recomendada</h2>
            <div className="slark-home-trail-card rounded-[24px] bg-white/[0.08] sm:bg-white/[0.045] backdrop-blur-xl border border-white/10 p-5 sm:p-6">
              {trilhaRetomar ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-white/10 text-[10px] font-bold uppercase tracking-wider text-texto/70">
                      Recomendada
                    </span>
                    {trilhaRetomar.trilha.materias?.nome && (
                      <span className="px-2.5 py-1 rounded-full bg-[#EA7A2E] text-white text-[10px] font-semibold lowercase tracking-wide">
                        {trilhaRetomar.trilha.materias.nome}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 text-xl sm:text-3xl font-bold italic sm:not-italic text-white leading-tight">
                    {trilhaRetomar.trilha.titulo}
                  </h3>
                  {trilhaRetomar.trilha.descricao && (
                    <p className="mt-2 text-xs sm:text-sm text-texto/55 leading-relaxed line-clamp-2">
                      {trilhaRetomar.trilha.descricao}
                    </p>
                  )}

                  <div className="mt-4 sm:mt-5 flex items-center justify-between text-xs text-texto/50">
                    <span>{totalAulas} aula{totalAulas === 1 ? '' : 's'}</span>
                    <span className="text-white font-semibold">{trilhaRetomar.percentual}% concluído</span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${trilhaRetomar.percentual}%`, background: 'linear-gradient(to right, #0651C3, #5B4CFF)' }}
                    />
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3">
                    <p className="text-[11px] text-texto/45 leading-snug max-w-[55%]">
                      Esteja preparado antes de entrar na sala (não é obrigatório, mas é bom :))
                    </p>
                    <button
                      onClick={() => navigate(`/aluno/trilhas/${trilhaRetomar.trilha.id}`)}
                      className="shrink-0 flex items-center gap-2 pl-4 pr-1.5 py-1.5 rounded-full bg-white text-profundo font-semibold text-xs sm:text-sm active:scale-[0.98] transition"
                    >
                      Continuar
                      <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-profundo text-white flex items-center justify-center">
                        <ArrowRight size={14} />
                      </span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-sm text-texto/50 py-6 text-center">Nenhuma trilha disponível pra recomendar agora.</div>
              )}
            </div>
          </div>

          <div className="slark-dashboard-activity">
            <h2 className="hidden sm:block text-lg font-bold text-white mb-3">Atividades Recentes</h2>
            <div className="slark-home-activity-card rounded-[24px] bg-white/[0.08] sm:bg-white/[0.045] backdrop-blur-xl border border-white/10 p-4 sm:p-6 flex flex-col justify-between h-full">
              <div>
                <div className="sm:hidden text-[11px] font-medium text-texto/60 mb-3">Atividades Recentes</div>
                {pontuacoesRecentes.length === 0 ? (
                  <p className="text-xs sm:text-sm text-texto/45 leading-relaxed">Ainda sem atividades pontuadas.</p>
                ) : (
                  <div className="space-y-3">
                    {pontuacoesRecentes.map((p, i) => (
                      <div key={i} className="flex items-start gap-2.5 sm:gap-3">
                        <span className="hidden sm:flex shrink-0 w-9 h-9 rounded-full bg-white/[0.06] border border-white/10 items-center justify-center text-white/90 mt-0.5">
                          <CheckCircle2 size={14} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs sm:text-sm text-white truncate">{p.motivo || 'Pontuação'}</div>
                          <div className="text-[10px] sm:text-xs text-texto/45">{tempoRelativo(p.criada_em)}</div>
                        </div>
                        <span className="shrink-0 text-[10px] sm:text-xs font-semibold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-white/10 text-white">
                          {p.pontos >= 0 ? '+' : ''}{p.pontos}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <button
                onClick={() => navigate('/aluno/competencias')}
                className="mt-4 flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-azul hover:opacity-80 transition text-left"
              >
                Ver histórico completo <ArrowRight size={12} className="shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
