import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import {
  ArrowLeft, ArrowRight, ArrowUpLeft, CheckCircle2,
  Loader2, PartyPopper, Hand, Lock, Send, Paperclip, X as XIcon,
} from 'lucide-react'
import { ehIntroducao, numeroAula, proximoNumeroAula } from '../../lib/blocosAula'
import SininhoNotificacoes from '../../components/SininhoNotificacoes'

function formatarData(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
}

const STATUS_ROTULO = { pendente: 'Pendente', entregue: 'Entregue', corrigida: 'Corrigida', atrasada: 'Atrasada' }
const STATUS_COR = { pendente: '#8892B0', entregue: '#0651C3', corrigida: '#3FD08A', atrasada: '#FF6B6B' }

// Card compacto de atividade com formulário de entrega inline. Usado tanto
// pro projeto final da trilha quanto pras atividades dentro de uma aula.
function CardAtividade({ atividade, entrega, alunoId, onEnviar }) {
  const [texto, setTexto] = useState(entrega?.texto || '')
  const [arquivoUrl, setArquivoUrl] = useState(entrega?.arquivo_url || '')
  const [arquivo, setArquivo] = useState(null) // File escolhido agora, ainda não enviado
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  const status = entrega?.status || 'pendente'
  const corrigida = status === 'corrigida'

  async function enviar(e) {
    e.preventDefault()
    if (!texto.trim() && !arquivoUrl.trim() && !arquivo) return
    setEnviando(true)
    setErro('')
    try {
      let urlFinal = arquivoUrl || null
      if (arquivo) {
        const extensao = arquivo.name.split('.').pop()
        const caminho = `${alunoId}/${atividade.id}-${Date.now()}.${extensao}`
        const { error: eUpload } = await supabase.storage.from('entregas').upload(caminho, arquivo, { upsert: true })
        if (eUpload) throw eUpload
        const { data: publicUrlData } = supabase.storage.from('entregas').getPublicUrl(caminho)
        urlFinal = publicUrlData.publicUrl
      }
      await onEnviar({ texto: texto || null, arquivo_url: urlFinal })
      setArquivoUrl(urlFinal || '')
      setArquivo(null)
    } catch (e) {
      console.error(e)
      setErro('Não foi possível enviar sua entrega. Tente um arquivo menor (até 10MB).')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-semibold text-white">{atividade.titulo}</div>
          {atividade.prazo && <div className="text-xs text-texto/45 mt-0.5">Prazo: {formatarData(atividade.prazo)}</div>}
        </div>
        <span
          className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
          style={{ background: `${STATUS_COR[status]}22`, color: STATUS_COR[status] }}
        >
          {STATUS_ROTULO[status]}
        </span>
      </div>

      {atividade.descricao && <p className="text-sm text-texto/60 mt-2 whitespace-pre-wrap">{atividade.descricao}</p>}

      {corrigida ? (
        <div className="mt-3 rounded-xl bg-[#3FD08A]/10 border border-[#3FD08A]/30 p-3.5">
          <div className="flex items-center gap-2 text-[#3FD08A] font-semibold text-sm">
            <CheckCircle2 size={14} /> Corrigida — {Math.round(Number(entrega.nota))}%
          </div>
          {entrega.feedback_ia && <p className="text-sm text-white/80 mt-1.5">{entrega.feedback_ia}</p>}
        </div>
      ) : (
        <form onSubmit={enviar} className="mt-3 space-y-2.5">
          {erro && <p className="text-xs text-red-400">{erro}</p>}
          <textarea
            value={texto} onChange={(e) => setTexto(e.target.value)}
            placeholder="Seu pitch"
            rows={3}
            className="w-full px-3.5 py-2.5 rounded-xl bg-card border border-azul/15 text-white text-sm placeholder:text-texto/30 focus:outline-none focus:border-azul transition resize-none"
          />

          <div>
            <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-card border border-dashed border-azul/25 text-texto/60 text-sm cursor-pointer hover:border-azul/50 hover:text-white transition">
              <Paperclip size={14} className="shrink-0" />
              <span className="truncate">{arquivo ? arquivo.name : 'Anexar documentação (opcional)'}</span>
              <input
                type="file" className="hidden"
                onChange={(e) => setArquivo(e.target.files?.[0] || null)}
              />
            </label>
            {!arquivo && arquivoUrl && (
              <div className="mt-1.5 flex items-center gap-2 text-xs text-texto/50">
                <a href={arquivoUrl} target="_blank" rel="noopener" className="text-azul hover:underline truncate">Ver arquivo já enviado</a>
                <button type="button" onClick={() => setArquivoUrl('')} className="text-texto/40 hover:text-red-400 transition shrink-0">
                  <XIcon size={12} />
                </button>
              </div>
            )}
          </div>

          <button
            type="submit" disabled={enviando}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-azul hover:bg-azul-puro text-white text-sm font-semibold transition disabled:opacity-60"
          >
            {enviando ? <Loader2 size={15} className="animate-spin" /> : <Send size={13} />}
            {enviando ? 'Enviando…' : entrega ? 'Reenviar entrega' : 'Enviar entrega'}
          </button>
        </form>
      )}
    </div>
  )
}

export default function AlunoTrilhaDetalhe() {
  const { id } = useParams()
  const { perfil } = useAuth()
  const navigate = useNavigate()

  const [trilha, setTrilha] = useState(null)
  const [projeto, setProjeto] = useState(null)
  const [atividadesPorBloco, setAtividadesPorBloco] = useState({}) // bloco_id -> atividade
  const [entregasPorAtividade, setEntregasPorAtividade] = useState({}) // atividade_id -> entrega
  const [alunoId, setAlunoId] = useState(null)
  const [progresso, setProgresso] = useState(new Set())
  const [tudoConcluido, setTudoConcluido] = useState(false)
  const [selecionado, setSelecionado] = useState(null) // { bloco, i }
  const [mostrarPrep, setMostrarPrep] = useState(false)
  const [mostrarTodas, setMostrarTodas] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const projetoRef = useRef(null)

  useEffect(() => {
    async function carregar() {
      if (!perfil?.id) return
      setCarregando(true)
      setErro('')
      try {
        const { data: alunoData, error: eAluno } = await supabase.from('alunos').select('id').eq('usuario_id', perfil.id).maybeSingle()
        if (eAluno) throw eAluno
        setAlunoId(alunoData?.id || null)

        const { data: trilhaData, error: eTrilha } = await supabase
          .from('trilhas').select('*, materias(nome), trilha_blocos(*)').eq('id', id).maybeSingle()
        if (eTrilha) throw eTrilha
        if (!trilhaData) { setErro('Trilha não encontrada.'); return }

        const blocos = (trilhaData.trilha_blocos || []).sort((a, b) => a.ordem - b.ordem)
        setTrilha({ ...trilhaData, blocos })

        const { data: atividadesData } = await supabase
          .from('atividades').select('*').eq('trilha_id', id).order('criada_em', { ascending: false })
        const todasAtividades = atividadesData || []
        const projetoAtual = todasAtividades.find((a) => !a.bloco_id) || null
        setProjeto(projetoAtual)

        const porBloco = {}
        for (const a of todasAtividades) {
          if (a.bloco_id && !porBloco[a.bloco_id]) porBloco[a.bloco_id] = a
        }
        setAtividadesPorBloco(porBloco)

        if (alunoData?.id) {
          const atividadeIds = todasAtividades.map((a) => a.id)
          const [{ data: progressoData }, { data: conclusaoData }, { data: entregasData }] = await Promise.all([
            supabase.from('trilha_bloco_progresso').select('bloco_id').eq('trilha_id', id).eq('aluno_id', alunoData.id),
            supabase.from('trilha_conclusoes').select('id').eq('trilha_id', id).eq('aluno_id', alunoData.id).maybeSingle(),
            atividadeIds.length
              ? supabase.from('entregas').select('*').eq('aluno_id', alunoData.id).in('atividade_id', atividadeIds)
              : Promise.resolve({ data: [] }),
          ])
          const feitos = new Set((progressoData || []).map((p) => p.bloco_id))
          setProgresso(feitos)
          setTudoConcluido(!!conclusaoData)
          setEntregasPorAtividade(Object.fromEntries((entregasData || []).map((e) => [e.atividade_id, e])))
        }
      } catch (e) {
        console.error(e)
        setErro('Não foi possível carregar essa trilha. Confira a conexão com o Supabase.')
      } finally {
        setCarregando(false)
      }
    }
    carregar()
  }, [id, perfil?.id])

  const entregaProjeto = projeto ? entregasPorAtividade[projeto.id] : null
  // Só considera a entrega válida se realmente foi enviada (não basta ter uma
  // linha "pendente" criada só por abrir o formulário).
  const entregaValida = entregaProjeto && ['entregue', 'corrigida'].includes(entregaProjeto.status)
  const projetoPendente = !!projeto && (!projeto.revelado || !entregaValida)

  async function enviarEntrega(atividade, dados) {
    const entregaAtual = entregasPorAtividade[atividade.id]
    if (entregaAtual) {
      const { error } = await supabase.from('entregas').update({
        ...dados, status: 'entregue', entregue_em: new Date().toISOString(),
      }).eq('id', entregaAtual.id)
      if (error) throw error
    } else {
      const { error } = await supabase.from('entregas').insert({
        atividade_id: atividade.id, aluno_id: alunoId, ...dados, status: 'entregue', entregue_em: new Date().toISOString(),
      })
      if (error) throw error
    }
    const { data } = await supabase.from('entregas').select('*').eq('atividade_id', atividade.id).eq('aluno_id', alunoId).maybeSingle()
    setEntregasPorAtividade((prev) => ({ ...prev, [atividade.id]: data }))
  }

  async function marcarTrilhaConcluida() {
    if (!alunoId || !trilha || projetoPendente) return
    setSalvando(true)
    setErro('')
    try {
      const { error } = await supabase.from('trilha_conclusoes').insert({ trilha_id: trilha.id, aluno_id: alunoId })
      if (error && error.code !== '23505') throw error
      setTudoConcluido(true)
    } catch (e) {
      console.error(e)
      setErro('Não foi possível concluir a trilha agora.')
    } finally {
      setSalvando(false)
    }
  }

  async function concluirEContinuar() {
    if (!selecionado || !alunoId || !trilha) return
    setSalvando(true)
    setErro('')
    try {
      const { error } = await supabase.from('trilha_bloco_progresso').insert({
        aluno_id: alunoId, bloco_id: selecionado.bloco.id, trilha_id: trilha.id,
      })
      if (error && error.code !== '23505') throw error

      const novoProgresso = new Set([...progresso, selecionado.bloco.id])
      setProgresso(novoProgresso)

      const proximoIdx = trilha.blocos.findIndex((b) => !novoProgresso.has(b.id))
      if (proximoIdx === -1) {
        // Todas as aulas feitas. Só marca a trilha como concluída de verdade
        // se não houver projeto pendente (revelado + entregue).
        if (!projetoPendente) {
          const { error: eConc } = await supabase.from('trilha_conclusoes').insert({ trilha_id: trilha.id, aluno_id: alunoId })
          if (eConc && eConc.code !== '23505') throw eConc
          setTudoConcluido(true)
        }
        setSelecionado(null)
      } else {
        setSelecionado({ bloco: trilha.blocos[proximoIdx], i: proximoIdx })
      }
    } catch (e) {
      console.error(e)
      setErro('Não foi possível salvar seu progresso.')
    } finally {
      setSalvando(false)
    }
  }

  if (carregando) return <div className="text-texto/50">Carregando trilha…</div>

  if (erro && !trilha) {
    return (
      <div>
        <button onClick={() => navigate('/aluno/trilhas')} className="flex items-center gap-1.5 text-sm text-texto/60 hover:text-white transition mb-4">
          <ArrowLeft size={15} /> Trilhas
        </button>
        <p className="text-sm text-red-400 bg-red-400/10 px-4 py-3 rounded-xl">{erro}</p>
      </div>
    )
  }

  const idxAtual = trilha.blocos.findIndex((b) => !progresso.has(b.id))
  // aulas em ordem natural (Introdução, Aula 1, Aula 2…), como nas telas do app
  const aulasParaGrade = trilha.blocos
  const proximoNumero = proximoNumeroAula(trilha.blocos)
  const jaFeito = selecionado && progresso.has(selecionado.bloco.id)
  const atividadeDaAula = selecionado ? atividadesPorBloco[selecionado.bloco.id] : null

  const blocosCompletos = trilha.blocos.length > 0 && idxAtual === -1

  const LIMITE_GRADE = 5
  const aulasVisiveis = mostrarTodas ? aulasParaGrade : aulasParaGrade.slice(0, LIMITE_GRADE)
  const temMais = !mostrarTodas && aulasParaGrade.length > LIMITE_GRADE

  const totalAulas = trilha.blocos.length
  const percentualTrilha = totalAulas ? Math.round((progresso.size / totalAulas) * 100) : 0
  const materiaNome = trilha.materias?.nome

  // A primeira linha curta do texto vira o título da aula (como nas telas do app).
  const textoAula = selecionado?.bloco?.tipo === 'texto' ? (selecionado.bloco.conteudo?.texto || '') : ''
  const quebraTexto = textoAula.indexOf('\n')
  const primeiraLinha = quebraTexto === -1 ? textoAula : textoAula.slice(0, quebraTexto)
  const tituloAula = primeiraLinha.trim() && primeiraLinha.trim().length <= 70 ? primeiraLinha.trim() : null
  const corpoAula = tituloAula ? textoAula.slice(quebraTexto + 1).trim() : textoAula

  return (
    <div>
      <button
        onClick={() => (selecionado ? setSelecionado(null) : navigate('/aluno/trilhas'))}
        className="flex items-center gap-1.5 text-sm text-texto/60 hover:text-white transition"
      >
        <ArrowLeft size={15} /> {selecionado ? 'Aulas' : 'Trilhas'}
      </button>

      {erro && <p className="mt-4 text-sm text-red-400 bg-red-400/10 px-4 py-3 rounded-xl">{erro}</p>}

      {!selecionado && (
        <>
          {/* Capa da trilha */}
          <div className="mt-3 relative overflow-hidden rounded-[30px] border border-white/10">
            <div className="absolute inset-0 bg-gradient-to-br from-[#2A2F7A] via-[#12143F] to-[#000026]" />
            <div className="absolute -top-20 -right-12 w-56 h-56 rounded-full bg-azul/25 blur-3xl" />
            <div className="absolute -bottom-16 -left-10 w-48 h-48 rounded-full bg-[#5B4CFF]/20 blur-3xl" />

            <div className="relative p-5 sm:p-8">
              <div className="flex items-start justify-between gap-3">
                <span className="text-[10px] uppercase tracking-[0.22em] text-white/50">Trilha</span>
                <SininhoNotificacoes />
              </div>

              <h1 className="mt-8 !text-[2rem] sm:!text-5xl font-bold text-white tracking-tight leading-[1.05]">
                {trilha.titulo}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {materiaNome && (
                  <span className="px-3 py-1 rounded-full bg-[#F5A03C] text-profundo text-[10px] font-bold uppercase tracking-wider">
                    {materiaNome}
                  </span>
                )}
                <span className="px-3 py-1 rounded-full bg-white/10 text-white/70 text-[10px] font-semibold uppercase tracking-wider">
                  {totalAulas} aula{totalAulas === 1 ? '' : 's'}
                </span>
              </div>
            </div>
          </div>

          <p className="mt-5 text-[15px] leading-relaxed text-white/75">
            {trilha.descricao || `E aí, turma! Chegou a hora de mergulhar em ${trilha.titulo}. Percorra as aulas abaixo no seu ritmo — qualquer dúvida, chama seu professor.`}
          </p>

          {/* Atalho para os trabalhos */}
          {projeto && (
            <button
              onClick={() => projetoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="mt-5 w-full flex items-center gap-3 rounded-full bg-white/[0.06] border border-white/10 p-1.5 pl-6 text-left active:scale-[0.99] transition"
            >
              <span className="flex-1 min-w-0">
                <span className="block text-[17px] font-semibold text-white leading-tight">Trabalhos</span>
                <span className="block text-[11px] text-texto/45 mt-0.5 truncate">
                  {projeto.revelado
                    ? (entregaValida ? 'Entrega enviada' : 'Entrega pendente')
                    : 'Seu professor libera em breve'}
                </span>
              </span>
              <span className="shrink-0 w-12 h-12 rounded-full bg-white/[0.08] border border-white/10 flex items-center justify-center text-white">
                <ArrowRight size={18} />
              </span>
            </button>
          )}

          {/* Progresso */}
          <div className="mt-6">
            <div className="flex items-center justify-between text-xs text-texto/50">
              <span>Seu progresso</span>
              <span className="text-white font-semibold">{percentualTrilha}%</span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${percentualTrilha}%`, background: 'linear-gradient(to right, #0651C3, #5B4CFF)' }}
              />
            </div>
          </div>

          {/* Aulas */}
          <div className="mt-7">
            <h2 className="text-lg font-bold text-white">Aulas</h2>
            {trilha.blocos.length === 0 ? (
              <p className="mt-3 text-sm text-texto/45">Essa trilha ainda não tem aulas publicadas.</p>
            ) : (
              <div className="mt-3 flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-3 lg:grid-cols-4 sm:gap-4 sm:overflow-visible">
                {aulasVisiveis.map((b) => {
                  const i = trilha.blocos.indexOf(b)
                  const feito = progresso.has(b.id)
                  return (
                    <button
                      key={b.id}
                      onClick={() => setSelecionado({ bloco: b, i })}
                      className={`relative shrink-0 w-24 h-24 sm:w-auto sm:h-40 rounded-[24px] border flex flex-col items-center justify-center sm:justify-between sm:p-4 transition active:scale-95 ${feito ? 'bg-white/[0.07] border-white/15' : 'bg-white/[0.045] border-white/10'} hover:bg-white/[0.08]`}
                    >
                      {feito && <CheckCircle2 size={13} className="absolute top-2.5 right-2.5 text-[#3FD08A]" />}
                      <ArrowUpLeft size={16} className="hidden sm:block text-white/40 self-start" />
                      {ehIntroducao(b) ? (
                        <Hand size={26} className="sm:w-10 sm:h-10 text-[#F5C451]" />
                      ) : (
                        <span className="text-3xl sm:text-6xl font-bold text-white leading-none">{numeroAula(trilha.blocos, i)}</span>
                      )}
                    </button>
                  )
                })}
                {temMais && (
                  <button
                    onClick={() => setMostrarTodas(true)}
                    className="shrink-0 w-24 h-24 sm:w-auto sm:h-40 rounded-[24px] border bg-white/[0.045] border-white/10 hover:bg-white/[0.08] transition flex items-center justify-center"
                  >
                    <span className="text-3xl sm:text-6xl font-bold text-white leading-none">…</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Trabalhos / projeto */}
          {projeto && (
            <div ref={projetoRef} className="mt-8 scroll-mt-24">
              <div className="flex items-end justify-between gap-3">
                <h2 className="text-lg font-bold text-white">Trabalhos</h2>
                <span className={`text-xs text-texto/50 ${!projeto.revelado ? 'blur-[3px] select-none' : ''}`}>
                  Entrega até {formatarData(projeto.prazo)}
                </span>
              </div>
              {projeto.revelado ? (
                <div className="mt-3">
                  <CardAtividade atividade={projeto} entrega={entregaProjeto} alunoId={alunoId} onEnviar={(dados) => enviarEntrega(projeto, dados)} />
                </div>
              ) : (
                <div className="mt-3 rounded-[24px] bg-white/[0.04] border border-white/10 p-5 flex items-center gap-3">
                  <Lock size={16} className="text-texto/40 shrink-0" />
                  <p className="text-sm text-texto/50">Seu professor ainda vai liberar o projeto dessa trilha.</p>
                </div>
              )}
            </div>
          )}

          {/* Preparação */}
          {trilha.preparacao_texto && (
            <div className="mt-8">
              <button
                onClick={() => setMostrarPrep((v) => !v)}
                className="w-full rounded-[26px] bg-white/[0.045] border border-white/10 p-5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.06] transition"
              >
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-texto/40">Preparação</div>
                  <div className="mt-1 text-base font-semibold text-white">Acesse: preparação pra aula {proximoNumero}</div>
                </div>
                <span className="shrink-0 w-11 h-11 rounded-full bg-white/[0.07] border border-white/10 flex items-center justify-center">
                  <ArrowRight size={18} className={`text-white transition-transform ${mostrarPrep ? 'rotate-90' : ''}`} />
                </span>
              </button>
              {mostrarPrep && (
                <div className="mt-2 rounded-[22px] bg-white/[0.02] border border-white/10 p-4 text-sm text-texto/70 leading-relaxed whitespace-pre-wrap">
                  {trilha.preparacao_texto}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {selecionado && (
        <div className="mt-4">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[13px] text-texto/45 leading-snug">{trilha.titulo}</p>
            <SininhoNotificacoes />
          </div>

          <div className="mt-4 flex items-center gap-2 flex-wrap">
            {materiaNome && (
              <span className="px-3 py-1 rounded-full bg-[#F5A03C] text-profundo text-[10px] font-bold uppercase tracking-wider">
                {materiaNome}
              </span>
            )}
            <span className="text-[11px] text-texto/45">
              {ehIntroducao(selecionado.bloco) ? 'Aula 0 — Introdução' : `Aula ${numeroAula(trilha.blocos, selecionado.i)}`}
            </span>
            {jaFeito && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#3FD08A]">
                <CheckCircle2 size={12} /> concluída
              </span>
            )}
          </div>

          <div className="mt-4 w-12 h-12 rounded-full border border-white/20 flex items-center justify-center text-xl font-semibold text-white">
            {ehIntroducao(selecionado.bloco) ? <Hand size={20} className="text-[#F5C451]" /> : numeroAula(trilha.blocos, selecionado.i)}
          </div>

          {selecionado.bloco.tipo === 'texto' ? (
            <>
              {tituloAula && (
                <h1 className="mt-5 !text-[2rem] sm:!text-4xl font-bold text-white leading-[1.1] tracking-tight">{tituloAula}</h1>
              )}
              <p className="mt-4 text-[17px] sm:text-lg text-white/85 leading-relaxed whitespace-pre-wrap">{corpoAula}</p>
            </>
          ) : (
            <a href={selecionado.bloco.conteudo?.url} target="_blank" rel="noopener" className="mt-5 inline-block text-lg text-azul hover:underline break-all">
              {selecionado.bloco.conteudo?.url}
            </a>
          )}

          {atividadeDaAula && (
            <button
              onClick={() => document.getElementById('trabalhos-aula')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="mt-6 w-full flex items-center gap-3 rounded-full bg-white/[0.06] border border-white/10 p-1.5 pl-6 text-left active:scale-[0.99] transition"
            >
              <span className="flex-1 min-w-0">
                <span className="block text-[17px] font-semibold text-white leading-tight">Trabalhos</span>
                <span className="block text-[11px] text-texto/45 mt-0.5 truncate">
                  {atividadeDaAula.revelado ? 'Missão dessa aula' : 'Seu professor libera em breve'}
                </span>
              </span>
              <span className="shrink-0 w-12 h-12 rounded-full bg-white/[0.08] border border-white/10 flex items-center justify-center text-white">
                <ArrowRight size={18} />
              </span>
            </button>
          )}

          {atividadeDaAula && (
            <div id="trabalhos-aula" className="mt-4 scroll-mt-24">
              {atividadeDaAula.revelado ? (
                <CardAtividade
                  atividade={atividadeDaAula}
                  entrega={entregasPorAtividade[atividadeDaAula.id]}
                  alunoId={alunoId}
                  onEnviar={(dados) => enviarEntrega(atividadeDaAula, dados)}
                />
              ) : (
                <div className="rounded-[22px] bg-white/[0.04] border border-white/10 p-4 flex items-center gap-3">
                  <Lock size={16} className="text-texto/40 shrink-0" />
                  <p className="text-sm text-texto/50">Seu professor ainda vai liberar a missão dessa aula.</p>
                </div>
              )}
            </div>
          )}

          {!jaFeito && (
            <button
              onClick={concluirEContinuar}
              disabled={salvando}
              className="mt-6 w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-azul hover:bg-azul-puro text-white font-semibold transition shadow-lg shadow-azul/40 disabled:opacity-60"
            >
              {salvando ? <Loader2 size={18} className="animate-spin" /> : <ArrowRight size={16} />}
              {salvando
                ? 'Salvando…'
                : idxAtual !== trilha.blocos.length - 1
                  ? 'Concluir e continuar'
                  : projetoPendente ? 'Concluir última aula' : 'Concluir trilha'}
            </button>
          )}
        </div>
      )}

      {tudoConcluido && !selecionado ? (
        <div className="mt-8 rounded-[26px] border border-[#3FD08A]/25 bg-[#3FD08A]/[0.07] p-6 text-center">
          <PartyPopper className="mx-auto text-[#3FD08A]" size={36} />
          <p className="mt-3 text-white font-semibold">Trilha concluída!</p>
          <p className="mt-1 text-sm text-texto/60">Você passou por todas as aulas dessa trilha.</p>
        </div>
      ) : blocosCompletos && !selecionado && projetoPendente ? (
        <div className="mt-8 rounded-[26px] bg-white/[0.045] border border-white/10 p-6 text-center">
          <Lock className="mx-auto text-[#F5C451]" size={32} />
          <p className="mt-3 text-white font-semibold">Você terminou todas as aulas!</p>
          <p className="mt-1 text-sm text-texto/60 max-w-md mx-auto leading-relaxed">
            {!projeto.revelado
              ? 'Falta seu professor revelar o projeto dessa trilha pra você poder concluir.'
              : 'Falta entregar o projeto dessa trilha — o formulário está logo acima, na seção "Trabalhos".'}
          </p>
        </div>
      ) : blocosCompletos && !selecionado ? (
        <div className="mt-8 rounded-[26px] bg-white/[0.045] border border-white/10 p-6 text-center">
          <PartyPopper className="mx-auto text-[#3FD08A]" size={32} />
          <p className="mt-3 text-white font-semibold">Você terminou todas as aulas e já entregou o projeto!</p>
          <button
            onClick={marcarTrilhaConcluida} disabled={salvando}
            className="mt-5 inline-flex items-center gap-2 px-5 py-3 rounded-full bg-azul hover:bg-azul-puro text-white font-semibold transition disabled:opacity-60"
          >
            {salvando ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
            Concluir trilha
          </button>
        </div>
      ) : null}
    </div>
  )
}
