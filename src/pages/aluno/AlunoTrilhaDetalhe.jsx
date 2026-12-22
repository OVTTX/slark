import { useEffect, useState } from 'react'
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
  const [atividadesTrilha, setAtividadesTrilha] = useState([])
  const [atividadesPorBloco, setAtividadesPorBloco] = useState({}) // bloco_id -> atividade
  const [entregasPorAtividade, setEntregasPorAtividade] = useState({}) // atividade_id -> entrega
  const [alunoId, setAlunoId] = useState(null)
  const [progresso, setProgresso] = useState(new Set())
  const [tudoConcluido, setTudoConcluido] = useState(false)
  const [selecionado, setSelecionado] = useState(null) // { bloco, i }
  const [mostrarPrep, setMostrarPrep] = useState(false)
  const [mostrarTodas, setMostrarTodas] = useState(false)
  const [trabalhosAberto, setTrabalhosAberto] = useState(false)
  const [verTodosNoModal, setVerTodosNoModal] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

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
        setAtividadesTrilha(todasAtividades)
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

  useEffect(() => {
    setTrabalhosAberto(false)
    setVerTodosNoModal(false)
  }, [selecionado?.bloco?.id])

  useEffect(() => {
    if (!trabalhosAberto) return
    const onKey = (e) => { if (e.key === 'Escape') setTrabalhosAberto(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [trabalhosAberto])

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

  const LIMITE_GRADE = 3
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

  const ordemBloco = new Map(trilha.blocos.map((b, i) => [b.id, i]))
  const trabalhosDaTrilha = [...atividadesTrilha]
    .sort((a, b) => {
      const ia = a.bloco_id ? (ordemBloco.get(a.bloco_id) ?? 999) : -1
      const ib = b.bloco_id ? (ordemBloco.get(b.bloco_id) ?? 999) : -1
      return ia - ib
    })
    .map((atividade) => {
      if (!atividade.bloco_id) {
        return { atividade, origem: 'Projeto da trilha' }
      }
      const idx = ordemBloco.get(atividade.bloco_id)
      const bloco = idx != null ? trilha.blocos[idx] : null
      const origem = bloco
        ? (ehIntroducao(bloco) ? 'Introdução' : `Aula ${numeroAula(trilha.blocos, idx)}`)
        : 'Missão de aula'
      return { atividade, origem }
    })

  const mostrandoTodosNoModal = !selecionado || verTodosNoModal
  const itensModal = mostrandoTodosNoModal
    ? trabalhosDaTrilha
    : (atividadeDaAula
        ? [{ atividade: atividadeDaAula, origem: ehIntroducao(selecionado.bloco) ? 'Introdução' : `Aula ${numeroAula(trilha.blocos, selecionado.i)}` }]
        : [])

  function abrirTrabalhos(mostrarTodos = false) {
    setVerTodosNoModal(mostrarTodos)
    setTrabalhosAberto(true)
  }

  function BarraTrabalhos({ sub, fixed = false, className = '', mostrarTodos = false }) {
    return (
      <div
        className={fixed ? 'fixed left-4 right-4 z-40 sm:static sm:mt-6' : className}
        style={fixed ? { bottom: 'calc(max(1rem, env(safe-area-inset-bottom)) + 4.5rem)' } : undefined}
      >
        <button
          type="button"
          onClick={() => abrirTrabalhos(mostrarTodos)}
          className="slark-trabalhos-bar group w-full rounded-full bg-[#141634]/92 backdrop-blur-xl border border-white/15 p-1 flex items-center gap-1.5 shadow-[0_14px_34px_rgba(0,0,20,0.55)] active:scale-[0.99] transition text-left"
        >
          <span className="slark-trabalhos-pill flex-1 h-12 sm:h-14 rounded-full bg-[#2B2D4A]/90 border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] px-6 flex items-center justify-center sm:justify-between">
            <span className="text-[1.2rem] sm:text-xl font-bold italic text-white leading-none tracking-tight">
              Trabalhos
            </span>
            {sub && <span className="hidden sm:block text-xs text-texto/55">{sub}</span>}
          </span>
          <span className="slark-trabalhos-arrow shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#2B2D4A]/90 border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] flex items-center justify-center text-white group-hover:bg-white/15 transition">
            <ArrowRight size={20} strokeWidth={2.2} />
          </span>
        </button>
      </div>
    )
  }

  return (
    <div>
      {erro && <p className="mb-4 text-sm text-red-400 bg-red-400/10 px-4 py-3 rounded-xl">{erro}</p>}

      {!selecionado && (
        <>
          {/* Cabeçalho Trilhas | Matéria */}
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={() => navigate('/aluno/trilhas')}
              className="flex items-center gap-2 text-[1.15rem] sm:text-sm font-bold italic sm:font-normal sm:not-italic text-white sm:text-texto/60 hover:text-white transition tracking-tight"
            >
              <ArrowLeft size={15} className="hidden sm:inline" />
              <span>Trilhas</span>
              {materiaNome && (
                <>
                  <span className="text-white/40 font-light not-italic sm:hidden">|</span>
                  <span className="sm:hidden">{materiaNome}</span>
                </>
              )}
            </button>
            <SininhoNotificacoes />
          </div>

          {/* Capa hero da trilha (dissolve no fundo escuro como no mockup) */}
          <div className="mt-3 -mx-4 sm:mx-0 relative overflow-hidden sm:rounded-[30px] sm:border sm:border-white/10">
            <div className="relative h-56 sm:h-64 w-full overflow-hidden">
              {trilha.capa_url ? (
                <img src={trilha.capa_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#353C8E] via-[#171A52] to-[#000026]">
                  <div className="absolute -top-16 -right-10 w-64 h-64 rounded-full bg-[#0651C3]/40 blur-3xl" />
                  <div className="absolute top-10 left-8 w-44 h-44 rounded-full bg-[#EA7A2E]/20 blur-3xl" />
                  <div className="absolute -bottom-12 left-1/3 w-56 h-56 rounded-full bg-[#5B4CFF]/25 blur-3xl" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[rgb(var(--c-bg))] via-[rgb(var(--c-bg))]/55 to-transparent" />
            </div>

            <div className="relative -mt-20 px-4 sm:px-8 pb-2 sm:pb-7 flex items-start justify-between gap-3">
              <h1 className="!text-[1.75rem] sm:!text-5xl font-bold italic text-white tracking-tight leading-[1.06]">
                {trilha.titulo}
              </h1>
              {materiaNome && (
                <span className="shrink-0 mt-1 px-3 py-0.5 rounded-full bg-[#EA7A2E] text-white text-[11px] font-medium lowercase">
                  {materiaNome}
                </span>
              )}
            </div>
          </div>

          {/* Barra Trabalhos: clicando abre TODOS os trabalhos desta trilha */}
          <BarraTrabalhos
            className="mt-4"
            mostrarTodos
            sub={
              trabalhosDaTrilha.length > 0
                ? `${trabalhosDaTrilha.length} trabalho${trabalhosDaTrilha.length === 1 ? '' : 's'} nesta trilha`
                : 'Nenhum trabalho publicado ainda'
            }
          />

          {/* Aulas em cápsula agrupada (1, 2, 3) + botão (…) + barra de progresso */}
          <div className="mt-4 sm:mt-7">
            <h2 className="hidden sm:block text-lg font-bold text-white">Aulas</h2>
            {trilha.blocos.length === 0 ? (
              <p className="mt-3 text-sm text-texto/45">Essa trilha ainda não tem aulas publicadas.</p>
            ) : (
              <>
                {/* Mobile: cápsula agrupando 1, 2, 3 + cápsula … ao lado */}
                <div className="mt-2 flex items-center gap-2 sm:hidden">
                  <div className="slark-trabalhos-bar flex items-center gap-1.5 rounded-full bg-[#141634]/92 border border-white/15 p-1 overflow-x-auto max-w-full">
                    {aulasVisiveis.map((b) => {
                      const i = trilha.blocos.indexOf(b)
                      const feito = progresso.has(b.id)
                      return (
                        <button
                          key={b.id}
                          onClick={() => setSelecionado({ bloco: b, i })}
                          className={`relative shrink-0 w-14 h-14 rounded-full border flex items-center justify-center transition active:scale-95 ${feito ? 'bg-[#36395E]/90 border-[#3FD08A]/45' : 'slark-trabalhos-pill bg-[#2B2D4A]/90 border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'}`}
                        >
                          {feito && <CheckCircle2 size={12} className="absolute top-1 right-1 text-[#3FD08A]" />}
                          {ehIntroducao(b) ? (
                            <Hand size={22} className="text-[#F5C451]" />
                          ) : (
                            <span className="text-xl font-medium italic text-white leading-none">{numeroAula(trilha.blocos, i)}</span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                  {temMais && (
                    <button
                      onClick={() => setMostrarTodas(true)}
                      aria-label="Ver todas as aulas"
                      className="slark-trabalhos-pill shrink-0 flex-1 min-w-[72px] h-[64px] rounded-full bg-[#2B2D4A]/90 border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] flex items-center justify-center active:scale-95 transition"
                    >
                      <span className="text-2xl font-semibold text-white leading-none tracking-widest">…</span>
                    </button>
                  )}
                </div>

                {/* Desktop: grade completa */}
                <div className="hidden sm:grid sm:grid-cols-3 lg:grid-cols-4 gap-4 mt-3">
                  {aulasVisiveis.map((b) => {
                    const i = trilha.blocos.indexOf(b)
                    const feito = progresso.has(b.id)
                    return (
                      <button
                        key={b.id}
                        onClick={() => setSelecionado({ bloco: b, i })}
                        className={`relative h-40 rounded-[24px] border flex flex-col items-center justify-between p-4 transition active:scale-95 ${feito ? 'bg-[#36395E]/90 border-[#3FD08A]/45' : 'bg-[#2B2D4A]/85 border-white/15'} hover:bg-white/[0.14]`}
                      >
                        {feito && <CheckCircle2 size={13} className="absolute top-2.5 right-2.5 text-[#3FD08A]" />}
                        <ArrowUpLeft size={16} className="text-white/40 self-start" />
                        {ehIntroducao(b) ? (
                          <Hand size={36} className="text-[#F5C451]" />
                        ) : (
                          <span className="text-6xl font-bold text-white leading-none">{numeroAula(trilha.blocos, i)}</span>
                        )}
                      </button>
                    )
                  })}
                  {temMais && (
                    <button
                      onClick={() => setMostrarTodas(true)}
                      aria-label="Ver todas as aulas"
                      className="h-40 rounded-[24px] border bg-[#2B2D4A]/85 border-white/15 hover:bg-white/[0.14] transition flex items-center justify-center"
                    >
                      <span className="text-6xl font-bold text-white leading-none tracking-widest">…</span>
                    </button>
                  )}
                </div>
              </>
            )}

            {/* Barra de progresso contornada logo abaixo dos círculos */}
            <div className="mt-3 sm:mt-5">
              <div className="hidden sm:flex items-center justify-between text-xs text-texto/50 mb-2">
                <span>Seu progresso</span>
                <span className="text-white font-semibold">{percentualTrilha}%</span>
              </div>
              <div className="w-1/2 sm:w-full h-2.5 sm:h-1.5 rounded-full border border-white/25 sm:border-0 bg-transparent sm:bg-white/10 overflow-hidden p-[1px] sm:p-0">
                <div
                  className="h-full rounded-full transition-all bg-[#4B4E73] sm:bg-gradient-to-r sm:from-[#0651C3] sm:to-[#5B4CFF]"
                  style={{ width: `${Math.max(percentualTrilha, 14)}%` }}
                />
              </div>
            </div>
          </div>

          <p className="mt-5 text-[15px] leading-relaxed text-white/75">
            {trilha.descricao || `E aí, turma! Chegou a hora de mergulhar em ${trilha.titulo}. Percorra as aulas abaixo no seu ritmo — qualquer dúvida, chama seu professor.`}
          </p>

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
        <div className="pb-24 sm:pb-0">
          {/* Topo da aula: título da trilha + selo laranja da matéria */}
          <div className="flex items-start justify-between gap-3">
            <button
              onClick={() => setSelecionado(null)}
              className="group text-left flex items-start gap-2 min-w-0"
            >
              <ArrowLeft size={16} className="shrink-0 mt-1 text-texto/60 group-hover:text-white transition hidden sm:inline" />
              <span className="text-[1.35rem] sm:text-2xl font-bold italic text-white leading-[1.08] tracking-tight">
                {trilha.titulo}
              </span>
            </button>
            <div className="flex items-center gap-2 shrink-0">
              {materiaNome && (
                <span className="px-3 py-0.5 rounded-full bg-[#EA7A2E] text-white text-[11px] font-medium lowercase">
                  {materiaNome}
                </span>
              )}
              <div className="hidden sm:block">
                <SininhoNotificacoes />
              </div>
            </div>
          </div>

          {/* Círculo com o número da aula */}
          <div className="mt-3.5 flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-[#2B2D4A]/85 border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] flex items-center justify-center text-xl font-semibold italic text-white">
              {ehIntroducao(selecionado.bloco) ? <Hand size={20} className="text-[#F5C451]" /> : numeroAula(trilha.blocos, selecionado.i)}
            </div>
            {jaFeito && (
              <span className="inline-flex items-center gap-1 text-xs text-[#3FD08A]">
                <CheckCircle2 size={13} /> concluída
              </span>
            )}
          </div>

          {selecionado.bloco.tipo === 'texto' ? (
            <>
              {tituloAula && (
                <h1 className="mt-5 !text-[1.45rem] sm:!text-4xl !font-light !not-italic sm:!font-bold sm:!italic text-white leading-[1.2] tracking-tight">
                  {tituloAula}
                </h1>
              )}
              <p className="mt-4 text-[1.15rem] sm:text-lg font-light text-white/95 leading-[1.38] text-justify sm:text-left whitespace-pre-wrap">{corpoAula}</p>
            </>
          ) : (
            <a href={selecionado.bloco.conteudo?.url} target="_blank" rel="noopener" className="mt-5 inline-block text-lg text-azul hover:underline break-all">
              {selecionado.bloco.conteudo?.url}
            </a>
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

          {/* Barra Trabalhos fixa acima do dock no mobile; clique abre o trabalho da aula */}
          <BarraTrabalhos
            fixed
            sub={
              atividadeDaAula
                ? (atividadeDaAula.revelado ? 'Missão dessa aula' : 'Seu professor libera em breve')
                : 'Ver trabalhos'
            }
          />
        </div>
      )}

      {/* Modal / Sheet de Trabalhos ao clicar na barra */}
      {trabalhosAberto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Trabalhos"
          className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setTrabalhosAberto(false)}
        >
          <div
            className="w-full sm:max-w-lg max-h-[85vh] overflow-y-auto rounded-t-[30px] sm:rounded-[28px] bg-[#0B0C2E] border border-white/15 p-5 sm:p-6 shadow-2xl"
            style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold italic text-white">Trabalhos</h2>
                <p className="text-xs text-texto/55 mt-0.5">
                  {mostrandoTodosNoModal
                    ? `${trabalhosDaTrilha.length} trabalho${trabalhosDaTrilha.length === 1 ? '' : 's'} nesta trilha`
                    : (ehIntroducao(selecionado.bloco) ? 'Missão da Introdução' : `Missão da Aula ${numeroAula(trilha.blocos, selecionado.i)}`)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTrabalhosAberto(false)}
                aria-label="Fechar trabalhos"
                className="shrink-0 w-9 h-9 rounded-full bg-white/[0.08] border border-white/10 flex items-center justify-center text-white/80 hover:text-white transition"
              >
                <XIcon size={16} />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {itensModal.length === 0 ? (
                <div className="rounded-[22px] bg-white/[0.04] border border-white/10 p-5 text-center">
                  <p className="text-sm text-texto/60">
                    {mostrandoTodosNoModal
                      ? 'Nenhum trabalho publicado nesta trilha ainda.'
                      : 'Nenhum trabalho específico para esta aula ainda.'}
                  </p>
                  {!mostrandoTodosNoModal && trabalhosDaTrilha.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setVerTodosNoModal(true)}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#2B2D4A]/90 border border-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/15 transition"
                    >
                      Ver todos os {trabalhosDaTrilha.length} trabalhos da trilha <ArrowRight size={13} />
                    </button>
                  )}
                </div>
              ) : (
                itensModal.map(({ atividade, origem }) => (
                  <div key={atividade.id} className="space-y-2">
                    <div className="flex items-center justify-between gap-2 px-1">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/[0.08] border border-white/10 text-[11px] font-medium text-white/85">
                        {origem}
                      </span>
                      {atividade.prazo && (
                        <span className={`text-[11px] text-texto/50 ${!atividade.revelado ? 'blur-[3px] select-none' : ''}`}>
                          Entrega até {formatarData(atividade.prazo)}
                        </span>
                      )}
                    </div>
                    {atividade.revelado ? (
                      <CardAtividade
                        atividade={atividade}
                        entrega={entregasPorAtividade[atividade.id]}
                        alunoId={alunoId}
                        onEnviar={(dados) => enviarEntrega(atividade, dados)}
                      />
                    ) : (
                      <div className="rounded-[22px] bg-white/[0.04] border border-white/10 p-4 flex items-center gap-3">
                        <Lock size={16} className="text-texto/40 shrink-0" />
                        <p className="text-sm text-texto/55">
                          {atividade.bloco_id
                            ? `Seu professor ainda vai liberar a missão (${origem}).`
                            : 'Seu professor ainda vai liberar o projeto dessa trilha.'}
                        </p>
                      </div>
                    )}
                  </div>
                ))
              )}

              {!mostrandoTodosNoModal && trabalhosDaTrilha.length > 1 && (
                <button
                  type="button"
                  onClick={() => setVerTodosNoModal(true)}
                  className="w-full rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] py-2.5 text-xs font-medium text-white/80 transition"
                >
                  Ver todos os trabalhos desta trilha ({trabalhosDaTrilha.length})
                </button>
              )}
            </div>
          </div>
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
              : 'Falta entregar o projeto dessa trilha — clique em "Trabalhos" para enviar.'}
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
