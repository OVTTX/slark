import { useEffect, useMemo, useRef, useState } from 'react'
import * as XLSX from 'xlsx'
import { supabase } from '../../lib/supabase'
import {
  criarLinhaVazia,
  gerarCsvModelo,
  linhaEstaVazia,
  parsePlanilhaBuffer,
  parseTextoColado,
  validarLinhasAlunos,
} from '../../lib/adminAlunosPlanilha'
import {
  X,
  Table2,
  UploadCloud,
  UserPlus,
  Plus,
  Trash2,
  Download,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Copy,
  Check,
  FileSpreadsheet,
  Sparkles,
  RotateCcw,
} from 'lucide-react'

const SENHA_PADRAO = 'Slark@2026'
const LINHAS_INICIAIS = 5

function criarLinhasIniciais(salaPadraoId = '') {
  return Array.from({ length: LINHAS_INICIAIS }, () => criarLinhaVazia(salaPadraoId))
}

export default function AdminAdicionarAlunosModal({
  aberto,
  escola,
  salas = [],
  caracteristicas = [],
  salaPadraoId = '',
  onFechar,
  onConcluido,
}) {
  const [aba, setAba] = useState('planilha') // 'planilha' | 'importar' | 'formulario'
  const [linhas, setLinhas] = useState(() => criarLinhasIniciais(salaPadraoId))
  const [avisoPlanilha, setAvisoPlanilha] = useState('')
  const [erro, setErro] = useState('')
  const [arrastando, setArrastando] = useState(false)
  const [lendoArquivo, setLendoArquivo] = useState(false)

  // Formulário individual
  const [formIndividual, setFormIndividual] = useState({
    nome: '',
    email: '',
    sala_id: salaPadraoId || '',
    caracteristica_id: '',
  })
  const [sucessoIndividual, setSucessoIndividual] = useState(null)

  // Envio em lote / individual
  const [enviando, setEnviando] = useState(false)
  const [progresso, setProgresso] = useState({ atual: 0, total: 0 })
  const [resultadoLote, setResultadoLote] = useState(null) // { criados: [], falhas: [] }
  const [copiado, setCopiado] = useState(false)

  const fileInputRef = useRef(null)
  const quickFileInputRef = useRef(null)

  useEffect(() => {
    if (!aberto) return
    setAba('planilha')
    setLinhas(criarLinhasIniciais(salaPadraoId))
    setAvisoPlanilha('')
    setErro('')
    setArrastando(false)
    setLendoArquivo(false)
    setFormIndividual({
      nome: '',
      email: '',
      sala_id: salaPadraoId || '',
      caracteristica_id: '',
    })
    setSucessoIndividual(null)
    setEnviando(false)
    setProgresso({ atual: 0, total: 0 })
    setResultadoLote(null)
  }, [aberto, escola?.id, salaPadraoId])

  useEffect(() => {
    if (!aberto) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !enviando) onFechar?.()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [aberto, enviando, onFechar])

  const validacao = useMemo(() => validarLinhasAlunos(linhas), [linhas])
  const salaPadrao = useMemo(
    () => salas.find((s) => s.id === salaPadraoId) || null,
    [salas, salaPadraoId],
  )

  if (!aberto || !escola) return null

  function atualizarLinha(id, campo, valor) {
    setLinhas((prev) =>
      prev.map((l) => {
        if (l.id !== id) return l
        const atualizada = { ...l, [campo]: valor }
        if (campo === 'sala_id') atualizada.salaTextoNaoEncontrado = ''
        return atualizada
      }),
    )
  }

  function adicionarLinhas(qtd = 1) {
    setLinhas((prev) => [
      ...prev,
      ...Array.from({ length: qtd }, () => criarLinhaVazia(salaPadraoId)),
    ])
  }

  function removerLinha(id) {
    setLinhas((prev) => {
      const restantes = prev.filter((l) => l.id !== id)
      return restantes.length > 0 ? restantes : [criarLinhaVazia(salaPadraoId)]
    })
  }

  function limparVazias() {
    setLinhas((prev) => {
      const preenchidas = prev.filter((l) => !linhaEstaVazia(l))
      return preenchidas.length > 0 ? preenchidas : criarLinhasIniciais(salaPadraoId)
    })
  }

  function aplicarSalaEmTodas(novaSalaId) {
    setLinhas((prev) =>
      prev.map((l) => ({
        ...l,
        sala_id: novaSalaId,
        salaTextoNaoEncontrado: '',
      })),
    )
  }

  function mesclarLinhasImportadas(novas, origemTexto) {
    if (!novas.length) {
      setErro('Nenhuma linha com dados de alunos foi encontrada.')
      return
    }
    setLinhas((prev) => {
      const existentesPreenchidas = prev.filter((l) => !linhaEstaVazia(l))
      return [...existentesPreenchidas, ...novas]
    })
    const comSalaNaoEncontrada = novas.filter((n) => n.salaTextoNaoEncontrado).length
    setAvisoPlanilha(
      `${novas.length} linha${novas.length === 1 ? '' : 's'} carregada${novas.length === 1 ? '' : 's'} de ${origemTexto}.${
        comSalaNaoEncontrada > 0
          ? ` ${comSalaNaoEncontrada} com sala não reconhecida — ajuste no seletor abaixo.`
          : ' Revise e clique em cadastrar.'
      }`,
    )
    setErro('')
    setAba('planilha')
  }

  function handlePasteNaCelula(e, indiceLinha) {
    const texto = e.clipboardData?.getData('text') || ''
    const temMultiLinhas = /\r?\n/.test(texto.trim())
    const temDelimitador = texto.includes('\t') || texto.includes(';') || (texto.includes(',') && texto.includes('@'))
    if (!temMultiLinhas && !temDelimitador) return

    e.preventDefault()
    const coladas = parseTextoColado(texto, {
      salas,
      caracteristicas,
      salaPadraoId,
    })
    if (coladas.length === 0) return

    setLinhas((prev) => {
      const antes = prev.slice(0, indiceLinha)
      const atual = prev[indiceLinha]
      const depois = prev.slice(indiceLinha + 1)
      const manterAntes = atual && !linhaEstaVazia(atual) ? [...antes, atual] : antes
      const depoisPreenchidas = depois.filter((l) => !linhaEstaVazia(l))
      const combinadas = [...manterAntes, ...coladas, ...depoisPreenchidas]
      return combinadas.length > 0 ? combinadas : criarLinhasIniciais(salaPadraoId)
    })
    setAvisoPlanilha(
      `${coladas.length} linha${coladas.length === 1 ? '' : 's'} colada${coladas.length === 1 ? '' : 's'} na planilha. Confira os dados antes de cadastrar.`,
    )
    setErro('')
  }

  function lerArquivo(arquivo) {
    if (!arquivo) return
    setErro('')
    setLendoArquivo(true)
    const leitor = new FileReader()
    leitor.onload = (ev) => {
      try {
        const novas = parsePlanilhaBuffer(ev.target.result, arquivo.name, {
          salas,
          caracteristicas,
          salaPadraoId,
        })
        if (novas.length === 0) {
          setErro('O arquivo não contém linhas de alunos. Verifique se há colunas "nome" e "email".')
        } else {
          mesclarLinhasImportadas(novas, arquivo.name)
        }
      } catch (err) {
        console.error(err)
        setErro('Não foi possível ler esse arquivo. Use um .xlsx, .xls ou .csv válido.')
      } finally {
        setLendoArquivo(false)
        if (fileInputRef.current) fileInputRef.current.value = ''
        if (quickFileInputRef.current) quickFileInputRef.current.value = ''
      }
    }
    leitor.onerror = () => {
      setErro('Não foi possível ler esse arquivo.')
      setLendoArquivo(false)
    }
    leitor.readAsArrayBuffer(arquivo)
  }

  function baixarModeloXlsx() {
    const salaExemplo = salaPadrao?.nome || salas[0]?.nome || '2A'
    const caracExemplo = caracteristicas[0]?.nome || ''
    const ws = XLSX.utils.aoa_to_sheet([
      ['nome', 'email', 'sala', 'caracteristica'],
      ['Maria Silva', 'maria.silva@escola.com', salaExemplo, caracExemplo],
      ['João Santos', 'joao.santos@escola.com', salaExemplo, ''],
    ])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Alunos')
    XLSX.writeFile(wb, `modelo-alunos-${escola.nome.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.xlsx`)
  }

  function baixarModeloCsv() {
    const salaExemplo = salaPadrao?.nome || salas[0]?.nome || '2A'
    const caracExemplo = caracteristicas[0]?.nome || ''
    const conteudo = gerarCsvModelo(salaExemplo, caracExemplo)
    const blob = new Blob([conteudo], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `modelo-alunos-${escola.nome.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  async function criarAlunoNoServidor(item) {
    const { data, error } = await supabase.functions.invoke('admin-usuarios', {
      body: {
        acao: 'criar_aluno',
        nome: item.nome.trim(),
        email: item.email.trim().toLowerCase(),
        escola_id: escola.id,
        sala_id: item.sala_id || null,
        caracteristica_id: item.caracteristica_id || null,
      },
    })
    if (error) throw error
    if (data?.error) throw new Error(data.error)
    return data
  }

  async function cadastrarPlanilha() {
    if (validacao.prontos.length === 0) return
    setEnviando(true)
    setErro('')
    const fila = validacao.prontos
    setProgresso({ atual: 0, total: fila.length })

    const criados = []
    const falhas = validacao.comProblema.map((l) => ({
      ...l,
      motivo: l.motivo,
    }))

    for (let i = 0; i < fila.length; i += 1) {
      const item = fila[i]
      try {
        await criarAlunoNoServidor(item)
        criados.push(item)
      } catch (e) {
        console.error(e)
        falhas.push({
          ...item,
          motivo: e?.message || 'Erro ao cadastrar aluno',
        })
      }
      setProgresso({ atual: i + 1, total: fila.length })
    }

    setResultadoLote({ criados, falhas })
    setEnviando(false)
    if (criados.length > 0) {
      onConcluido?.()
    }
  }

  async function cadastrarIndividual(e, manterAberto = false) {
    e.preventDefault()
    setEnviando(true)
    setErro('')
    setSucessoIndividual(null)
    try {
      const nome = formIndividual.nome.trim()
      const email = formIndividual.email.trim().toLowerCase()
      await criarAlunoNoServidor({
        nome,
        email,
        sala_id: formIndividual.sala_id || null,
        caracteristica_id: formIndividual.caracteristica_id || null,
      })
      onConcluido?.()
      if (manterAberto) {
        setSucessoIndividual({ nome, email })
        setFormIndividual((prev) => ({
          ...prev,
          nome: '',
          email: '',
        }))
      } else {
        setResultadoLote({
          criados: [{ nome, email }],
          falhas: [],
        })
      }
    } catch (err) {
      console.error(err)
      setErro(err?.message || 'Não foi possível cadastrar o aluno.')
    } finally {
      setEnviando(false)
    }
  }

  function voltarComFalhas() {
    if (!resultadoLote?.falhas?.length) return
    setLinhas(
      resultadoLote.falhas.map((f) => ({
        ...criarLinhaVazia(f.sala_id, f.caracteristica_id),
        nome: f.nome || '',
        email: f.email || '',
        salaTextoNaoEncontrado: f.salaTextoNaoEncontrado || '',
      })),
    )
    setResultadoLote(null)
    setAvisoPlanilha('Linhas não cadastradas restauradas para você corrigir e tentar novamente.')
    setAba('planilha')
  }

  function copiarSenha() {
    navigator.clipboard?.writeText(SENHA_PADRAO)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 1500)
  }

  const nomeSalaPorId = Object.fromEntries(salas.map((s) => [s.id, s.nome]))

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-sm"
      onClick={() => !enviando && onFechar?.()}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl bg-bg-2 border border-azul/20 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="px-5 sm:px-7 pt-5 pb-4 border-b border-white/10 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-bold text-white">Adicionar alunos</h2>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-azul/15 text-azul border border-azul/25">
                {escola.nome}
                {salaPadrao ? ` · ${salaPadrao.nome}` : ''}
              </span>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-texto/60">
              Preencha direto na planilha nativa, importe um arquivo CSV/XLSX ou cadastre um aluno no formulário.
            </p>
          </div>
          <button
            type="button"
            disabled={enviando}
            onClick={onFechar}
            className="p-1.5 rounded-lg text-texto/50 hover:text-white hover:bg-white/5 transition disabled:opacity-40"
            aria-label="Fechar modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Abas de modo (ocultas na tela final de resultado) */}
        {!resultadoLote && (
          <div className="px-5 sm:px-7 pt-4 flex items-center justify-between gap-3 flex-wrap">
            <div className="inline-flex rounded-xl bg-card border border-azul/15 p-1">
              <button
                type="button"
                disabled={enviando}
                onClick={() => { setAba('planilha'); setErro('') }}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
                  aba === 'planilha' ? 'bg-azul text-white shadow' : 'text-texto/60 hover:text-white'
                }`}
              >
                <Table2 size={15} /> Planilha nativa
                {validacao.preenchidas.length > 0 && (
                  <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[11px] ${aba === 'planilha' ? 'bg-white/20 text-white' : 'bg-azul/15 text-azul'}`}>
                    {validacao.preenchidas.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                disabled={enviando}
                onClick={() => { setAba('importar'); setErro('') }}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
                  aba === 'importar' ? 'bg-azul text-white shadow' : 'text-texto/60 hover:text-white'
                }`}
              >
                <UploadCloud size={15} /> Importar CSV / XLSX
              </button>
              <button
                type="button"
                disabled={enviando}
                onClick={() => { setAba('formulario'); setErro('') }}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
                  aba === 'formulario' ? 'bg-azul text-white shadow' : 'text-texto/60 hover:text-white'
                }`}
              >
                <UserPlus size={15} /> Formulário
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-texto/60 bg-white/[0.03] border border-white/10 rounded-xl px-3 py-1.5">
              <span>Senha provisória:</span>
              <span className="font-mono text-white font-semibold">{SENHA_PADRAO}</span>
              <button
                type="button"
                onClick={copiarSenha}
                className="p-1 rounded hover:bg-white/10 text-texto/60 hover:text-white transition"
                title="Copiar senha provisória"
              >
                {copiado ? <Check size={13} className="text-[#3FD08A]" /> : <Copy size={13} />}
              </button>
            </div>
          </div>
        )}

        {/* Corpo rolável */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-4 space-y-4">
          {erro && (
            <div className="text-sm text-red-400 bg-red-400/10 border border-red-400/20 px-4 py-3 rounded-xl flex items-start gap-2">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <span>{erro}</span>
            </div>
          )}

          {/* RESULTADO FINAL */}
          {resultadoLote ? (
            <div className="space-y-4 py-2">
              <div className="rounded-2xl bg-[#3FD08A]/10 border border-[#3FD08A]/25 p-5">
                <div className="flex items-center gap-2 text-[#3FD08A] font-semibold text-base">
                  <CheckCircle2 size={18} />
                  {resultadoLote.criados.length} aluno{resultadoLote.criados.length === 1 ? '' : 's'} cadastrado{resultadoLote.criados.length === 1 ? '' : 's'} com sucesso
                </div>
                <p className="mt-1.5 text-sm text-texto/75">
                  Os alunos já podem entrar usando o e-mail cadastrado e a senha provisória{' '}
                  <span className="font-mono text-white font-semibold">{SENHA_PADRAO}</span>.
                </p>
              </div>

              {resultadoLote.falhas.length > 0 && (
                <div className="rounded-2xl bg-red-400/5 border border-red-400/20 p-5">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2 text-red-400 font-semibold text-sm">
                      <AlertTriangle size={16} />
                      {resultadoLote.falhas.length} não cadastrado{resultadoLote.falhas.length === 1 ? '' : 's'}
                    </div>
                    <button
                      type="button"
                      onClick={voltarComFalhas}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-white transition"
                    >
                      <RotateCcw size={13} /> Corrigir na planilha
                    </button>
                  </div>
                  <ul className="mt-3 space-y-1.5 text-xs text-texto/75 max-h-52 overflow-y-auto">
                    {resultadoLote.falhas.map((f, idx) => (
                      <li key={idx} className="flex items-baseline justify-between gap-2 border-b border-white/5 pb-1.5 last:border-0">
                        <span className="truncate">
                          <strong className="text-white">{f.nome || '(sem nome)'}</strong>
                          {f.email ? ` · ${f.email}` : ''}
                        </span>
                        <span className="text-red-300 shrink-0">{f.motivo}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setResultadoLote(null)
                    setLinhas(criarLinhasIniciais(salaPadraoId))
                    setAvisoPlanilha('')
                  }}
                  className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition"
                >
                  Adicionar mais alunos
                </button>
                <button
                  type="button"
                  onClick={onFechar}
                  className="px-6 py-2.5 rounded-full bg-azul hover:bg-azul-puro text-white text-sm font-semibold transition shadow-lg shadow-azul/30"
                >
                  Concluir
                </button>
              </div>
            </div>
          ) : aba === 'planilha' ? (
            /* ABA 1: PLANILHA NATIVA */
            <>
              {avisoPlanilha && (
                <div className="text-xs sm:text-sm text-[#3FD08A] bg-[#3FD08A]/10 border border-[#3FD08A]/20 px-4 py-2.5 rounded-xl flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2">
                    <Sparkles size={15} className="shrink-0" />
                    {avisoPlanilha}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAvisoPlanilha('')}
                    className="text-xs text-texto/60 hover:text-white shrink-0"
                  >
                    Fechar
                  </button>
                </div>
              )}

              {/* Barra de ações rápidas da planilha */}
              <div className="flex items-center justify-between gap-2 flex-wrap bg-card/60 border border-white/10 rounded-xl px-3.5 py-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    disabled={enviando}
                    onClick={() => adicionarLinhas(1)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition"
                  >
                    <Plus size={14} /> +1 linha
                  </button>
                  <button
                    type="button"
                    disabled={enviando}
                    onClick={() => adicionarLinhas(5)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-texto/80 hover:text-white transition"
                  >
                    +5 linhas
                  </button>
                  <button
                    type="button"
                    disabled={enviando || lendoArquivo}
                    onClick={() => quickFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-azul/15 hover:bg-azul/25 border border-azul/25 text-xs font-semibold text-azul transition"
                  >
                    <FileSpreadsheet size={14} /> Carregar CSV / XLSX
                  </button>
                  <input
                    ref={quickFileInputRef}
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={(e) => lerArquivo(e.target.files?.[0])}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={enviando}
                    onClick={limparVazias}
                    className="px-2.5 py-1.5 rounded-lg text-xs text-texto/55 hover:text-white hover:bg-white/5 transition"
                  >
                    Limpar vazias
                  </button>
                </div>

                {salas.length > 0 && (
                  <div className="flex items-center gap-2 text-xs text-texto/60">
                    <span className="hidden sm:inline">Sala padrão das linhas:</span>
                    <select
                      disabled={enviando}
                      defaultValue={salaPadraoId || ''}
                      onChange={(e) => aplicarSalaEmTodas(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg bg-bg-2 border border-azul/20 text-white text-xs focus:outline-none focus:border-azul"
                      title="Aplicar sala para todas as linhas"
                    >
                      <option value="">Sem sala (aplicar a todas)</option>
                      {salas.map((s) => (
                        <option key={s.id} value={s.id}>
                          Todas em: {s.nome}{s.serie ? ` (${s.serie})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <p className="text-xs text-texto/50">
                Dica: você pode <strong className="text-texto/80">colar várias linhas (Ctrl+V)</strong> copiadas direto do Excel ou Google Sheets nas colunas Nome e E-mail.
              </p>

              {/* Grade estilo planilha */}
              <div className="rounded-xl border border-white/10 overflow-hidden bg-card/40">
                <div className="overflow-x-auto max-h-[42vh] overflow-y-auto">
                  <table className="w-full text-xs sm:text-sm border-collapse min-w-[680px]">
                    <thead className="sticky top-0 z-10 bg-bg-2 border-b border-white/10">
                      <tr className="text-left text-texto/60">
                        <th className="w-10 px-2.5 py-2.5 text-center font-medium">#</th>
                        <th className="px-2.5 py-2.5 font-medium">Nome do aluno *</th>
                        <th className="px-2.5 py-2.5 font-medium">E-mail *</th>
                        <th className="w-40 px-2.5 py-2.5 font-medium">Sala</th>
                        <th className="w-40 px-2.5 py-2.5 font-medium">Característica</th>
                        <th className="w-36 px-2.5 py-2.5 font-medium">Status</th>
                        <th className="w-10 px-2 py-2.5" />
                      </tr>
                    </thead>
                    <tbody>
                      {validacao.linhasValidadas.map((linha, idx) => {
                        const ehUltima = idx === validacao.linhasValidadas.length - 1
                        return (
                          <tr
                            key={linha.id}
                            className={`border-b border-white/5 last:border-0 ${
                              !linha.vazia && !linha.valido ? 'bg-amber-400/[0.04]' : 'hover:bg-white/[0.02]'
                            }`}
                          >
                            <td className="px-2.5 py-1.5 text-center text-xs font-mono text-texto/40">
                              {idx + 1}
                            </td>
                            <td className="px-1.5 py-1.5">
                              <input
                                type="text"
                                disabled={enviando}
                                value={linha.nome}
                                onChange={(e) => atualizarLinha(linha.id, 'nome', e.target.value)}
                                onPaste={(e) => handlePasteNaCelula(e, idx)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && ehUltima) {
                                    e.preventDefault()
                                    adicionarLinhas(1)
                                  }
                                }}
                                placeholder="Ex: Maria Silva"
                                className="w-full px-2.5 py-1.5 rounded-lg bg-bg-2/80 border border-white/10 text-white placeholder:text-texto/25 focus:outline-none focus:border-azul text-xs sm:text-sm"
                              />
                            </td>
                            <td className="px-1.5 py-1.5">
                              <input
                                type="email"
                                disabled={enviando}
                                value={linha.email}
                                onChange={(e) => atualizarLinha(linha.id, 'email', e.target.value)}
                                onPaste={(e) => handlePasteNaCelula(e, idx)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && ehUltima) {
                                    e.preventDefault()
                                    adicionarLinhas(1)
                                  }
                                }}
                                placeholder="maria@escola.com"
                                className="w-full px-2.5 py-1.5 rounded-lg bg-bg-2/80 border border-white/10 text-white placeholder:text-texto/25 focus:outline-none focus:border-azul text-xs sm:text-sm"
                              />
                            </td>
                            <td className="px-1.5 py-1.5">
                              <select
                                disabled={enviando}
                                value={linha.sala_id}
                                onChange={(e) => atualizarLinha(linha.id, 'sala_id', e.target.value)}
                                className={`w-full px-2 py-1.5 rounded-lg bg-bg-2/80 border text-white focus:outline-none focus:border-azul text-xs ${
                                  linha.salaTextoNaoEncontrado && !linha.sala_id
                                    ? 'border-amber-400/60'
                                    : 'border-white/10'
                                }`}
                              >
                                <option value="">Sem sala</option>
                                {salas.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.nome}{s.serie ? ` · ${s.serie}` : ''}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-1.5 py-1.5">
                              <select
                                disabled={enviando}
                                value={linha.caracteristica_id}
                                onChange={(e) => atualizarLinha(linha.id, 'caracteristica_id', e.target.value)}
                                className="w-full px-2 py-1.5 rounded-lg bg-bg-2/80 border border-white/10 text-white focus:outline-none focus:border-azul text-xs"
                              >
                                <option value="">Nenhuma</option>
                                {caracteristicas.map((c) => (
                                  <option key={c.id} value={c.id}>{c.nome}</option>
                                ))}
                              </select>
                            </td>
                            <td className="px-2.5 py-1.5 text-xs">
                              {linha.vazia ? (
                                <span className="text-texto/30">—</span>
                              ) : linha.valido ? (
                                <span className="inline-flex items-center gap-1 text-[#3FD08A] font-medium">
                                  <CheckCircle2 size={13} /> Pronto
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-amber-400" title={linha.motivo}>
                                  <AlertTriangle size={13} className="shrink-0" />
                                  <span className="truncate max-w-[115px]">{linha.motivo}</span>
                                </span>
                              )}
                            </td>
                            <td className="px-1.5 py-1.5 text-center">
                              <button
                                type="button"
                                disabled={enviando}
                                onClick={() => removerLinha(linha.id)}
                                title="Remover linha"
                                className="p-1.5 rounded-lg text-texto/40 hover:text-red-400 hover:bg-red-400/10 transition"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : aba === 'importar' ? (
            /* ABA 2: IMPORTAR CSV / XLSX */
            <div className="space-y-5 py-1">
              <div
                onDragOver={(e) => { e.preventDefault(); setArrastando(true) }}
                onDragLeave={() => setArrastando(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setArrastando(false)
                  lerArquivo(e.dataTransfer.files?.[0])
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer transition ${
                  arrastando
                    ? 'border-azul bg-azul/10'
                    : 'border-azul/30 hover:border-azul/60 bg-card/40'
                }`}
              >
                {lendoArquivo ? (
                  <div className="flex flex-col items-center gap-2 text-texto/70">
                    <Loader2 size={32} className="animate-spin text-azul" />
                    <span className="text-sm font-medium">Lendo arquivo…</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2.5">
                    <div className="w-14 h-14 rounded-2xl bg-azul/15 border border-azul/25 flex items-center justify-center text-azul">
                      <UploadCloud size={28} />
                    </div>
                    <p className="text-base font-semibold text-white">
                      Arraste sua planilha aqui ou clique para selecionar
                    </p>
                    <p className="text-xs sm:text-sm text-texto/60 max-w-md">
                      Aceita <span className="text-white font-mono">.xlsx</span>, <span className="text-white font-mono">.xls</span> e <span className="text-white font-mono">.csv</span>.
                      Os dados serão carregados na planilha nativa para você revisar e editar antes de cadastrar.
                    </p>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={(e) => lerArquivo(e.target.files?.[0])}
                  className="hidden"
                />
              </div>

              <div className="rounded-2xl bg-card/60 border border-white/10 p-5 space-y-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <h3 className="text-sm font-semibold text-white">Colunas reconhecidas automaticamente</h3>
                    <p className="text-xs text-texto/60 mt-0.5">
                      <span className="font-mono text-white">nome</span>, <span className="font-mono text-white">email</span>,{' '}
                      <span className="font-mono text-white">sala</span> (opcional{salaPadrao ? ` — se vazio, entra em ${salaPadrao.nome}` : ''}) e{' '}
                      <span className="font-mono text-white">caracteristica</span> (opcional).
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={baixarModeloXlsx}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition"
                    >
                      <Download size={14} /> Modelo .XLSX
                    </button>
                    <button
                      type="button"
                      onClick={baixarModeloCsv}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition"
                    >
                      <Download size={14} /> Modelo .CSV
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* ABA 3: FORMULÁRIO INDIVIDUAL */
            <form id="form-aluno-individual" onSubmit={(e) => cadastrarIndividual(e, false)} className="space-y-4 max-w-xl mx-auto py-2">
              {sucessoIndividual && (
                <div className="rounded-xl bg-[#3FD08A]/10 border border-[#3FD08A]/25 px-4 py-3 text-sm text-[#3FD08A] flex items-center gap-2">
                  <CheckCircle2 size={16} className="shrink-0" />
                  <span>
                    <strong className="text-white">{sucessoIndividual.nome}</strong> ({sucessoIndividual.email}) cadastrado! Você já pode adicionar o próximo.
                  </span>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-texto/70 mb-1.5">Nome completo *</label>
                <input
                  required
                  disabled={enviando}
                  value={formIndividual.nome}
                  onChange={(e) => setFormIndividual({ ...formIndividual, nome: e.target.value })}
                  placeholder="Ex: Maria Silva"
                  className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white placeholder:text-texto/30 focus:outline-none focus:border-azul transition"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-texto/70 mb-1.5">E-mail de acesso *</label>
                <input
                  required
                  type="email"
                  disabled={enviando}
                  value={formIndividual.email}
                  onChange={(e) => setFormIndividual({ ...formIndividual, email: e.target.value })}
                  placeholder="maria.silva@escola.com"
                  className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white placeholder:text-texto/30 focus:outline-none focus:border-azul transition"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-texto/70 mb-1.5">Sala (opcional)</label>
                  <select
                    disabled={enviando}
                    value={formIndividual.sala_id}
                    onChange={(e) => setFormIndividual({ ...formIndividual, sala_id: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white focus:outline-none focus:border-azul transition"
                  >
                    <option value="">Sem sala</option>
                    {salas.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nome}{s.serie ? ` (${s.serie})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-texto/70 mb-1.5">Característica (opcional)</label>
                  <select
                    disabled={enviando}
                    value={formIndividual.caracteristica_id}
                    onChange={(e) => setFormIndividual({ ...formIndividual, caracteristica_id: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white focus:outline-none focus:border-azul transition"
                  >
                    <option value="">Nenhuma ainda</option>
                    {caracteristicas.map((c) => (
                      <option key={c.id} value={c.id}>{c.nome}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 flex-wrap">
                <button
                  type="button"
                  disabled={enviando || !formIndividual.nome.trim() || !formIndividual.email.trim()}
                  onClick={(e) => cadastrarIndividual(e, true)}
                  className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition disabled:opacity-40 flex items-center gap-2"
                >
                  {enviando && <Loader2 size={15} className="animate-spin" />}
                  Cadastrar e adicionar outro
                </button>
                <button
                  type="submit"
                  disabled={enviando}
                  className="px-6 py-2.5 rounded-full bg-azul hover:bg-azul-puro text-white text-sm font-semibold transition shadow-lg shadow-azul/30 disabled:opacity-50 flex items-center gap-2"
                >
                  {enviando && <Loader2 size={15} className="animate-spin" />}
                  {enviando ? 'Cadastrando…' : 'Cadastrar aluno'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Rodapé fixo da Planilha */}
        {!resultadoLote && aba === 'planilha' && (
          <div className="px-5 sm:px-7 py-4 border-t border-white/10 bg-bg-2/90 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-4 text-xs sm:text-sm flex-wrap">
              {enviando ? (
                <div className="flex items-center gap-3">
                  <Loader2 size={16} className="animate-spin text-azul" />
                  <span className="text-white font-medium">
                    Cadastrando {progresso.atual} de {progresso.total} aluno{progresso.total === 1 ? '' : 's'}…
                  </span>
                  <div className="w-32 h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-azul transition-all duration-300"
                      style={{ width: `${progresso.total ? (progresso.atual / progresso.total) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5 text-[#3FD08A] font-medium">
                    <CheckCircle2 size={15} />
                    {validacao.prontos.length} pronto{validacao.prontos.length === 1 ? '' : 's'}
                  </span>
                  {validacao.comProblema.length > 0 && (
                    <span className="inline-flex items-center gap-1.5 text-amber-400 font-medium">
                      <AlertTriangle size={15} />
                      {validacao.comProblema.length} com pendência
                    </span>
                  )}
                  {validacao.prontos.length > 0 && salaPadraoId && nomeSalaPorId[salaPadraoId] && (
                    <span className="text-texto/45 hidden md:inline">
                      Padrão: {nomeSalaPorId[salaPadraoId]}
                    </span>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={enviando}
                onClick={onFechar}
                className="px-4 py-2.5 rounded-full bg-white/5 hover:bg-white/10 text-texto/80 hover:text-white text-sm font-medium transition disabled:opacity-40"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={enviando || validacao.prontos.length === 0}
                onClick={cadastrarPlanilha}
                className="px-6 py-2.5 rounded-full bg-azul hover:bg-azul-puro text-white text-sm font-semibold transition shadow-lg shadow-azul/30 disabled:opacity-45 disabled:pointer-events-none flex items-center gap-2"
              >
                {enviando && <Loader2 size={16} className="animate-spin" />}
                {enviando
                  ? 'Cadastrando…'
                  : `Cadastrar ${validacao.prontos.length} aluno${validacao.prontos.length === 1 ? '' : 's'}`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
