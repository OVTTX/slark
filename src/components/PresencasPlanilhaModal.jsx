import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import {
  gerarModeloPresencasXlsx,
  parsePlanilhaPresencasBuffer,
} from '../lib/presencasPlanilha'
import {
  X,
  UploadCloud,
  Download,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Eye,
} from 'lucide-react'

const EXEMPLO_LISTA = [
  { data: '2026-10-01', sala: '2A', aluno: 'Maria Silva', presente: 'Sim' },
  { data: '2026-10-01', sala: '2A', aluno: 'João Santos', presente: 'Não' },
  { data: '2026-10-02', sala: '2A', aluno: 'Maria Silva', presente: 'Sim' },
]

const EXEMPLO_MATRIZ = [
  { aluno: 'Maria Silva', sala: '2A', d1: 'P', d2: 'P', d3: 'P' },
  { aluno: 'João Santos', sala: '2A', d1: 'F', d2: 'P', d3: 'P' },
  { aluno: 'Ana Oliveira', sala: '2A', d1: 'P', d2: 'F', d3: 'P' },
]

export default function PresencasPlanilhaModal({
  aberto,
  salas = [],
  alunos = [],
  salaPadraoId = '',
  dataPadrao = new Date().toISOString().slice(0, 10),
  onFechar,
  onImportado,
}) {
  const { perfil } = useAuth()
  const inputRef = useRef(null)
  const [linhas, setLinhas] = useState([])
  const [nomeArquivo, setNomeArquivo] = useState('')
  const [lendo, setLendo] = useState(false)
  const [importando, setImportando] = useState(false)
  const [erro, setErro] = useState('')
  const [resultado, setResultado] = useState(null)
  const [verTemplate, setVerTemplate] = useState(false)
  const [abaExemplo, setAbaExemplo] = useState('lista') // 'lista' | 'matriz'

  useEffect(() => {
    if (!aberto) return
    setLinhas([])
    setNomeArquivo('')
    setLendo(false)
    setImportando(false)
    setErro('')
    setResultado(null)
  }, [aberto])

  const validas = useMemo(() => linhas.filter((l) => l.valido), [linhas])
  const invalidas = useMemo(() => linhas.filter((l) => !l.valido), [linhas])

  if (!aberto) return null

  const alunosDoModelo = salaPadraoId
    ? alunos.filter((a) => a.sala_id === salaPadraoId)
    : alunos

  function aoSelecionarArquivo(arquivo) {
    if (!arquivo) return
    setErro('')
    setResultado(null)
    setNomeArquivo(arquivo.name)
    setLendo(true)
    const leitor = new FileReader()
    leitor.onload = (ev) => {
      try {
        const parsed = parsePlanilhaPresencasBuffer(ev.target.result, {
          alunos,
          salas,
          salaPadraoId,
        })
        if (parsed.length === 0) {
          setErro('Nenhuma linha de presença encontrada. Use as colunas: data, sala, aluno, presente (ou formato matriz com datas nas colunas).')
          setLinhas([])
        } else {
          setLinhas(parsed)
        }
      } catch (e) {
        console.error(e)
        setErro('Não foi possível ler esse arquivo. Envie um .xlsx, .xls ou .csv válido.')
      } finally {
        setLendo(false)
        if (inputRef.current) inputRef.current.value = ''
      }
    }
    leitor.onerror = () => {
      setErro('Não foi possível ler esse arquivo.')
      setLendo(false)
    }
    leitor.readAsArrayBuffer(arquivo)
  }

  async function confirmarImportacao() {
    if (validas.length === 0) return
    setImportando(true)
    setErro('')
    try {
      const registros = validas.map((l) => ({
        sala_id: l.sala_id,
        aluno_id: l.aluno_id,
        data: l.data,
        presente: l.presente,
        professor_id: perfil?.id || null,
      }))

      // Upsert em blocos de 200 para evitar payloads enormes
      const TAMANHO_LOTE = 200
      for (let i = 0; i < registros.length; i += TAMANHO_LOTE) {
        const bloco = registros.slice(i, i + TAMANHO_LOTE)
        const { error } = await supabase
          .from('presencas')
          .upsert(bloco, { onConflict: 'sala_id,aluno_id,data' })
        if (error) throw error
      }

      setResultado({
        importados: registros.length,
        ignorados: invalidas.length,
      })
      onImportado?.()
    } catch (e) {
      console.error(e)
      setErro(e?.message || 'Não foi possível importar as presenças.')
    } finally {
      setImportando(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={() => !importando && onFechar?.()}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-bg-2 border border-azul/20 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 pt-5 pb-4 border-b border-white/10 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <FileSpreadsheet size={20} className="text-azul" /> Importar presenças (.xlsx / .csv)
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-texto/60">
              Aceita formato lista (<code className="text-white">data</code>, <code className="text-white">sala</code>, <code className="text-white">aluno</code>, <code className="text-white">presente</code>) ou diário em matriz com datas nas colunas (<code className="text-white">Sim/Não</code> ou <code className="text-white">P/F</code>).
            </p>
          </div>
          <button
            type="button"
            disabled={importando}
            onClick={onFechar}
            className="text-texto/50 hover:text-white transition"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {erro && (
            <p className="text-sm text-red-400 bg-red-400/10 border border-red-400/20 px-4 py-3 rounded-xl">
              {erro}
            </p>
          )}

          {resultado ? (
            <div className="space-y-4 py-2">
              <div className="rounded-2xl bg-[#3FD08A]/10 border border-[#3FD08A]/25 p-5">
                <div className="flex items-center gap-2 text-[#3FD08A] font-semibold">
                  <CheckCircle2 size={18} /> {resultado.importados} registro{resultado.importados === 1 ? '' : 's'} de presença salvo{resultado.importados === 1 ? '' : 's'}!
                </div>
                <p className="mt-1 text-sm text-texto/75">
                  O termômetro de engajamento e o radar de atenção já refletem os novos dados.
                  {resultado.ignorados > 0 && ` (${resultado.ignorados} linha(s) com erro foram ignoradas.)`}
                </p>
              </div>
              <button
                type="button"
                onClick={onFechar}
                className="w-full py-3 rounded-full bg-azul hover:bg-azul-puro text-white font-semibold transition"
              >
                Concluir
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2.5 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => gerarModeloPresencasXlsx({ alunos: alunosDoModelo, salas, dataPadrao })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-azul/15 hover:bg-azul/25 border border-azul/25 text-xs font-semibold text-azul transition"
                  >
                    <Download size={14} /> Baixar modelo com seus alunos (.XLSX)
                  </button>
                  <a
                    href="/modelos/template-presencas-slark.xlsx"
                    download="template-presencas-slark.xlsx"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition"
                  >
                    <FileSpreadsheet size={14} /> Template de exemplo (.XLSX)
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => setVerTemplate((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-texto/75 hover:text-white transition"
                >
                  <Eye size={14} /> {verTemplate ? 'Ocultar prévia' : 'Ver exemplo da planilha'}
                </button>
              </div>

              {verTemplate && (
                <div className="rounded-xl bg-card/70 border border-white/10 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-white">Prévia do template aceito</span>
                    <div className="inline-flex rounded-lg bg-bg-2 border border-white/10 p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setAbaExemplo('lista')}
                        className={`px-2.5 py-1 rounded-md font-semibold transition ${abaExemplo === 'lista' ? 'bg-azul text-white' : 'text-texto/60 hover:text-white'}`}
                      >
                        Formato Lista
                      </button>
                      <button
                        type="button"
                        onClick={() => setAbaExemplo('matriz')}
                        className={`px-2.5 py-1 rounded-md font-semibold transition ${abaExemplo === 'matriz' ? 'bg-azul text-white' : 'text-texto/60 hover:text-white'}`}
                      >
                        Diário (Matriz)
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto rounded-lg border border-white/10">
                    {abaExemplo === 'lista' ? (
                      <table className="w-full text-xs">
                        <thead className="bg-bg-2 text-texto/60 border-b border-white/10">
                          <tr className="text-left">
                            <th className="px-3 py-1.5 font-mono">data</th>
                            <th className="px-3 py-1.5 font-mono">sala</th>
                            <th className="px-3 py-1.5 font-mono">aluno</th>
                            <th className="px-3 py-1.5 font-mono">presente</th>
                          </tr>
                        </thead>
                        <tbody>
                          {EXEMPLO_LISTA.map((r, i) => (
                            <tr key={i} className="border-b border-white/5 last:border-0">
                              <td className="px-3 py-1.5 font-mono text-texto/75">{r.data}</td>
                              <td className="px-3 py-1.5 text-texto/75">{r.sala}</td>
                              <td className="px-3 py-1.5 text-white">{r.aluno}</td>
                              <td className="px-3 py-1.5 font-semibold text-[#3FD08A]">{r.presente}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <table className="w-full text-xs">
                        <thead className="bg-bg-2 text-texto/60 border-b border-white/10">
                          <tr className="text-left">
                            <th className="px-3 py-1.5 font-mono">Aluno</th>
                            <th className="px-3 py-1.5 font-mono">Sala</th>
                            <th className="px-3 py-1.5 font-mono">01/10/2026</th>
                            <th className="px-3 py-1.5 font-mono">02/10/2026</th>
                            <th className="px-3 py-1.5 font-mono">03/10/2026</th>
                          </tr>
                        </thead>
                        <tbody>
                          {EXEMPLO_MATRIZ.map((r, i) => (
                            <tr key={i} className="border-b border-white/5 last:border-0">
                              <td className="px-3 py-1.5 text-white">{r.aluno}</td>
                              <td className="px-3 py-1.5 text-texto/75">{r.sala}</td>
                              <td className="px-3 py-1.5 font-mono text-[#3FD08A]">{r.d1}</td>
                              <td className="px-3 py-1.5 font-mono text-[#3FD08A]">{r.d2}</td>
                              <td className="px-3 py-1.5 font-mono text-[#3FD08A]">{r.d3}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              )}

              <div
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  aoSelecionarArquivo(e.dataTransfer.files?.[0])
                }}
                className="rounded-2xl border-2 border-dashed border-azul/30 hover:border-azul/60 bg-card/40 p-8 text-center cursor-pointer transition"
              >
                {lendo ? (
                  <div className="flex items-center justify-center gap-2 text-texto/70 text-sm">
                    <Loader2 size={18} className="animate-spin text-azul" /> Lendo planilha…
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <UploadCloud size={28} className="text-azul/80" />
                    <span className="text-sm font-medium text-white">
                      {nomeArquivo || 'Arraste o arquivo .xlsx/.csv aqui ou clique para selecionar'}
                    </span>
                    <span className="text-xs text-texto/50">
                      Registros já existentes na mesma data serão atualizados automaticamente.
                    </span>
                  </div>
                )}
                <input
                  ref={inputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={(e) => aoSelecionarArquivo(e.target.files?.[0])}
                  className="hidden"
                />
              </div>

              {linhas.length > 0 && (
                <>
                  <div className="flex items-center gap-4 text-sm flex-wrap">
                    <span className="inline-flex items-center gap-1.5 text-[#3FD08A] font-medium">
                      <CheckCircle2 size={15} /> {validas.length} pronto{validas.length === 1 ? '' : 's'}
                    </span>
                    {invalidas.length > 0 && (
                      <span className="inline-flex items-center gap-1.5 text-amber-400 font-medium">
                        <AlertTriangle size={15} /> {invalidas.length} com problema
                      </span>
                    )}
                  </div>

                  <div className="max-h-64 overflow-y-auto rounded-xl border border-white/10">
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-bg-2 border-b border-white/10">
                        <tr className="text-left text-texto/55">
                          <th className="px-3 py-2 font-medium">Data</th>
                          <th className="px-3 py-2 font-medium">Sala</th>
                          <th className="px-3 py-2 font-medium">Aluno</th>
                          <th className="px-3 py-2 font-medium">Presença</th>
                          <th className="px-3 py-2 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {linhas.slice(0, 150).map((l, idx) => (
                          <tr key={idx} className="border-b border-white/5 last:border-0">
                            <td className="px-3 py-2 font-mono text-texto/75">{l.data || '—'}</td>
                            <td className="px-3 py-2 text-texto/70">{l.salaNome}</td>
                            <td className="px-3 py-2 text-white font-medium">{l.alunoNome}</td>
                            <td className="px-3 py-2">
                              {l.valido ? (
                                <span className={l.presente ? 'text-[#3FD08A]' : 'text-red-400'}>
                                  {l.presente ? 'Presente' : 'Falta'}
                                </span>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="px-3 py-2">
                              {l.valido ? (
                                <span className="text-[#3FD08A]">OK</span>
                              ) : (
                                <span className="text-amber-400">{l.motivo}</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {linhas.length > 150 && (
                    <p className="text-xs text-texto/45">Mostrando os primeiros 150 de {linhas.length} registros.</p>
                  )}

                  <button
                    type="button"
                    disabled={importando || validas.length === 0}
                    onClick={confirmarImportacao}
                    className="w-full py-3 rounded-full bg-azul hover:bg-azul-puro text-white font-semibold transition shadow-lg shadow-azul/40 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {importando && <Loader2 size={17} className="animate-spin" />}
                    {importando
                      ? 'Importando presenças…'
                      : `Importar ${validas.length} registro${validas.length === 1 ? '' : 's'}`}
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
