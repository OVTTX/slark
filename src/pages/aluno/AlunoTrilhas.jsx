import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { BookOpen, CheckCircle2, ArrowRight } from 'lucide-react'
import { ehIntroducao } from '../../lib/blocosAula'

export default function AlunoTrilhas() {
  const { perfil } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [trilhas, setTrilhas] = useState([])
  const [concluidas, setConcluidas] = useState(new Set())
  const [materiaFiltro, setMateriaFiltro] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  async function carregar() {
    if (!perfil?.id) return
    setCarregando(true)
    setErro('')
    try {
      const { data: alunoData, error: eAluno } = await supabase.from('alunos').select('id, sala_id').eq('usuario_id', perfil.id).maybeSingle()
      if (eAluno) throw eAluno
      if (!alunoData) { setTrilhas([]); return }

      const { data: trilhasData, error: eTrilhas } = await supabase
        .from('trilhas')
        .select('*, materias(nome), trilha_blocos(*)')
        .eq('escola_id', perfil.escola_id)
        .eq('status', 'publicado')
        .or(`sala_id.eq.${alunoData.sala_id},sala_id.is.null`)
        .order('criada_em', { ascending: false })
      if (eTrilhas) throw eTrilhas

      const { data: conclusoesData, error: eConc } = await supabase
        .from('trilha_conclusoes').select('trilha_id').eq('aluno_id', alunoData.id)
      if (eConc) throw eConc

      const trilhasProntas = (trilhasData || []).map((t) => ({ ...t, blocos: (t.trilha_blocos || []).sort((a, b) => a.ordem - b.ordem) }))
      setTrilhas(trilhasProntas)
      setConcluidas(new Set((conclusoesData || []).map((c) => c.trilha_id)))

      // Retomar de onde parou: se veio da Home com uma trilha específica, abre direto
      const idParaAbrir = location.state?.abrirTrilhaId
      if (idParaAbrir) {
        navigate(`/aluno/trilhas/${idParaAbrir}`, { replace: true })
      }
    } catch (e) {
      console.error(e)
      setErro('Não foi possível carregar as trilhas. Confira a conexão com o Supabase.')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => { carregar() }, [perfil?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const materiasDisponiveis = Array.from(
    new Set(trilhas.map((t) => t.materias?.nome).filter(Boolean))
  )
  const trilhasFiltradas = materiaFiltro
    ? trilhas.filter((t) => t.materias?.nome === materiaFiltro)
    : trilhas

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="!text-[2rem] leading-[1.08] font-bold italic text-white tracking-tight sm:!text-4xl">Trilhas</h1>
          {materiasDisponiveis.length > 0 && (
            <select
              aria-label="Filtrar por matéria"
              value={materiaFiltro}
              onChange={(e) => setMateriaFiltro(e.target.value)}
              className="!min-h-[34px] !h-[34px] !rounded-full !bg-[#2B2D4A]/85 !border-white/10 !px-3.5 !py-0 !text-xs text-white/90 lowercase cursor-pointer"
            >
              <option value="">todas</option>
              {materiasDisponiveis.map((nome) => (
                <option key={nome} value={nome}>{nome.toLowerCase()}</option>
              ))}
            </select>
          )}
        </div>
      </div>
      <p className="hidden sm:block mt-1.5 text-[13px] text-texto/50">Conteúdos preparados pelo seu professor.</p>

      {erro && <p className="mt-6 text-sm text-red-400 bg-red-400/10 px-4 py-3 rounded-xl">{erro}</p>}

      {carregando ? (
        <div className="mt-10 text-texto/50">Carregando trilhas…</div>
      ) : trilhasFiltradas.length === 0 ? (
        <div className="mt-8 rounded-[26px] border border-dashed border-azul/30 bg-card/40 p-12 text-center">
          <BookOpen className="mx-auto text-azul/60" size={40} />
          <p className="mt-4 text-texto/70 max-w-md mx-auto leading-relaxed">Nenhuma trilha disponível ainda.</p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-5">
          {trilhasFiltradas.map((t) => {
            const feita = concluidas.has(t.id)
            return (
              <button
                key={t.id}
                onClick={() => navigate(`/aluno/trilhas/${t.id}`)}
                className="group text-left sm:rounded-2xl sm:bg-card sm:border sm:border-white/10 sm:p-6 sm:transition sm:hover:-translate-y-1 sm:hover:border-azul/40 active:scale-[0.99]"
              >
                {/* Mobile: título + selo laranja acima de pílula + botão circular → */}
                <div className="sm:hidden">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-bold italic text-white text-[1.15rem] leading-[1.15] tracking-tight">
                        {t.titulo}
                      </span>
                      {feita && <CheckCircle2 size={15} className="text-[#3FD08A] shrink-0" />}
                    </div>
                    {t.materias?.nome && (
                      <span className="shrink-0 mt-0.5 px-3 py-0.5 rounded-full bg-[#EA7A2E] text-white text-[11px] font-medium lowercase">
                        {t.materias.nome}
                      </span>
                    )}
                  </div>

                  <div className="rounded-full bg-[#141634]/90 border border-white/15 p-1 flex items-center gap-1.5">
                    <span className="flex-1 h-11 rounded-full bg-[#2B2D4A]/90 border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] px-5 flex items-center justify-center text-white/90 text-sm font-medium italic">
                      {t.blocos.length} aula{t.blocos.length === 1 ? '' : 's'}
                    </span>
                    <span className="shrink-0 w-11 h-11 rounded-full bg-[#2B2D4A]/90 border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] flex items-center justify-center text-white group-active:bg-white/15 transition">
                      <ArrowRight size={18} />
                    </span>
                  </div>
                </div>

                {/* Desktop: cartão completo */}
                <div className="hidden sm:block">
                  <div className="flex items-center gap-2">
                    <div className="font-bold text-white text-lg leading-snug">{t.titulo}</div>
                    {feita && <CheckCircle2 size={16} className="text-[#3FD08A] shrink-0" />}
                  </div>

                  <div className="mt-3 flex items-center gap-2 flex-wrap">
                    {t.materias?.nome && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EA7A2E] text-white text-[11px] font-semibold lowercase">
                        {t.materias.nome}
                      </span>
                    )}
                    <span className="text-[11px] text-texto/45">
                      {t.blocos.length} aula{t.blocos.length === 1 ? '' : 's'}{t.blocos.some(ehIntroducao) ? ' (com introdução)' : ''}
                    </span>
                  </div>

                  {t.descricao && (
                    <p className="text-texto/60 text-sm mt-2 line-clamp-2">{t.descricao}</p>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
