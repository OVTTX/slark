import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { abrirImpressao, escaparHtml } from '../../lib/exportar'
import { calcularFrequencias, calcularMediasAprendizado } from '../../lib/painelDiretor'
import {
  X,
  Trophy,
  School,
  UsersRound,
  Printer,
  Send,
  Loader2,
  ClipboardCheck,
  CalendarCheck,
  MessageSquare,
  Sparkles,
} from 'lucide-react'

function corPct(v) {
  if (v == null) return '#8892B0'
  if (v >= 70) return '#3FD08A'
  if (v >= 45) return '#F5C451'
  return '#FF6B6B'
}

export default function DiretorFichaAlunoModal({ aluno, salas = [], onFechar }) {
  const { perfil } = useAuth()
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [dados, setDados] = useState({
    caracteristica: null,
    time: null,
    porMateria: [],
    mediaGeral: null,
    frequencia: null,
    entregas: [],
    observacoes: [],
  })
  const [novaObs, setNovaObs] = useState('')
  const [salvandoObs, setSalvandoObs] = useState(false)

  useEffect(() => {
    if (!aluno) return
    let ativo = true

    async function carregar() {
      setCarregando(true)
      setErro('')
      try {
        const [
          caracRes,
          membroRes,
          materiasRes,
          avRes,
          presRes,
          entregasRes,
          obsRes,
          profsRes,
        ] = await Promise.all([
          aluno.caracteristica_id
            ? supabase.from('caracteristicas').select('id, nome, cor, descricao').eq('id', aluno.caracteristica_id).maybeSingle()
            : Promise.resolve({ data: null }),
          supabase.from('time_membros').select('time_id, times(id, nome, pontos)').eq('aluno_id', aluno.id).limit(1).maybeSingle(),
          supabase.from('materias').select('id, nome').eq('escola_id', perfil.escola_id).order('nome'),
          supabase.from('avaliacoes_aprendizado').select('materia_id, valor, data').eq('aluno_id', aluno.id).order('data', { ascending: false }),
          aluno.sala_id
            ? supabase.from('presencas').select('aluno_id, sala_id, data, presente').eq('sala_id', aluno.sala_id)
            : Promise.resolve({ data: [] }),
          supabase.from('entregas').select('id, status, nota, entregue_em, atividades(titulo)').eq('aluno_id', aluno.id).order('entregue_em', { ascending: false }).limit(8),
          supabase.from('observacoes').select('id, texto, criada_em, professor_id').eq('aluno_id', aluno.id).order('criada_em', { ascending: false }).limit(20),
          supabase.from('usuarios').select('id, nome').eq('escola_id', perfil.escola_id),
        ])

        if (!ativo) return

        const materias = materiasRes.data || []
        const avaliacoes = avRes.data || []
        const profPorId = Object.fromEntries((profsRes.data || []).map((p) => [p.id, p.nome]))

        const porMateriaMap = new Map()
        for (const av of avaliacoes) {
          if (!porMateriaMap.has(av.materia_id)) porMateriaMap.set(av.materia_id, [])
          porMateriaMap.get(av.materia_id).push(Number(av.valor))
        }
        const porMateria = materias
          .map((m) => {
            const vals = porMateriaMap.get(m.id) || []
            if (!vals.length) return null
            return {
              id: m.id,
              nome: m.nome,
              media: Math.round(vals.reduce((s, v) => s + v, 0) / vals.length),
              qtd: vals.length,
            }
          })
          .filter(Boolean)

        const medias = calcularMediasAprendizado(avaliacoes)[aluno.id] || null
        const freq = calcularFrequencias([aluno], presRes.data || [])[aluno.id] || null

        setDados({
          caracteristica: caracRes.data || null,
          time: membroRes.data?.times || null,
          porMateria,
          mediaGeral: medias?.media ?? null,
          frequencia: freq,
          entregas: entregasRes.data || [],
          observacoes: (obsRes.data || []).map((o) => ({
            ...o,
            autorNome: profPorId[o.professor_id] || 'Equipe escolar',
          })),
        })
      } catch (e) {
        console.error(e)
        if (ativo) setErro('Não foi possível carregar todos os dados da ficha deste aluno.')
      } finally {
        if (ativo) setCarregando(false)
      }
    }

    carregar()
    return () => { ativo = false }
  }, [aluno?.id, perfil?.escola_id])

  if (!aluno) return null

  const salaNome = salas.find((s) => s.id === aluno.sala_id)?.nome || aluno.salaNome || 'Sem sala'
  const freqPct = dados.frequencia?.taxa != null ? Math.round(dados.frequencia.taxa * 100) : null

  async function adicionarObservacao(e) {
    e.preventDefault()
    if (!novaObs.trim()) return
    setSalvandoObs(true)
    setErro('')
    try {
      const { data, error } = await supabase
        .from('observacoes')
        .insert({
          aluno_id: aluno.id,
          professor_id: perfil.id,
          texto: novaObs.trim(),
        })
        .select('id, texto, criada_em, professor_id')
        .single()
      if (error) throw error
      setDados((prev) => ({
        ...prev,
        observacoes: [{ ...data, autorNome: perfil.nome || 'Diretoria' }, ...prev.observacoes],
      }))
      setNovaObs('')
    } catch (err) {
      console.error(err)
      setErro('Não foi possível salvar a observação.')
    } finally {
      setSalvandoObs(false)
    }
  }

  function imprimirFicha() {
    const linhasMaterias = dados.porMateria.length
      ? dados.porMateria
          .map((m) => `<tr><td>${escaparHtml(m.nome)}</td><td>${m.media}%</td><td>${m.qtd} avaliação(ões)</td></tr>`)
          .join('')
      : '<tr><td colspan="3">Sem avaliações lançadas.</td></tr>'

    const linhasObs = dados.observacoes.length
      ? dados.observacoes
          .map(
            (o) =>
              `<tr><td>${new Date(o.criada_em).toLocaleDateString('pt-BR')}</td><td>${escaparHtml(o.autorNome)}</td><td>${escaparHtml(o.texto)}</td></tr>`,
          )
          .join('')
      : '<tr><td colspan="3">Nenhuma observação registrada.</td></tr>'

    abrirImpressao(
      `Ficha do Aluno - ${aluno.nome}`,
      `<h1>${escaparHtml(aluno.nome)}</h1>
       <p class="muted">Sala: ${escaparHtml(salaNome)} · Nível ${aluno.nivel || 1} · Emitido em ${new Date().toLocaleDateString('pt-BR')}</p>
       <div class="grid">
         <div class="kpi"><span class="muted">Média geral</span><b>${dados.mediaGeral != null ? `${dados.mediaGeral}%` : '—'}</b></div>
         <div class="kpi"><span class="muted">Frequência</span><b>${freqPct != null ? `${freqPct}%` : '—'}</b></div>
         <div class="kpi"><span class="muted">Pontos Slark</span><b>${aluno.pontos || 0}</b></div>
         <div class="kpi"><span class="muted">Característica</span><b>${escaparHtml(dados.caracteristica?.nome || '—')}</b></div>
       </div>
       <h2>Boletim por matéria</h2>
       <table><thead><tr><th>Matéria</th><th>Média</th><th>Avaliações</th></tr></thead><tbody>${linhasMaterias}</tbody></table>
       <h2>Observações pedagógicas</h2>
       <table><thead><tr><th>Data</th><th>Autor</th><th>Observação</th></tr></thead><tbody>${linhasObs}</tbody></table>`,
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-sm"
      onClick={onFechar}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-bg-2 border border-azul/20 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 pt-5 pb-4 border-b border-white/10 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-bold text-white truncate">{aluno.nome}</h2>
              {dados.caracteristica && (
                <span
                  className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full"
                  style={{
                    background: `${dados.caracteristica.cor || '#2E5BFF'}22`,
                    color: dados.caracteristica.cor || '#2E5BFF',
                  }}
                >
                  <Sparkles size={11} /> {dados.caracteristica.nome}
                </span>
              )}
            </div>
            <div className="mt-1.5 flex items-center gap-4 text-xs text-texto/60 flex-wrap">
              <span className="inline-flex items-center gap-1">
                <School size={13} /> {salaNome}
              </span>
              <span className="inline-flex items-center gap-1">
                <UsersRound size={13} /> {dados.time ? `Time: ${dados.time.nome}` : 'Sem time'}
              </span>
              <span>Nível {aluno.nivel || 1}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={imprimirFicha}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition"
            >
              <Printer size={14} /> Imprimir / PDF
            </button>
            <button
              type="button"
              onClick={onFechar}
              className="p-1.5 rounded-lg text-texto/50 hover:text-white hover:bg-white/5 transition"
              aria-label="Fechar ficha"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {erro && <p className="text-sm text-red-400 bg-red-400/10 px-4 py-3 rounded-xl">{erro}</p>}

          {carregando ? (
            <div className="py-12 text-center text-texto/50 flex items-center justify-center gap-2">
              <Loader2 size={18} className="animate-spin" /> Carregando ficha 360°…
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl bg-card border p-4">
                  <div className="text-xs text-texto/55">Média geral</div>
                  <div className="mt-1 text-2xl font-bold" style={{ color: corPct(dados.mediaGeral) }}>
                    {dados.mediaGeral != null ? `${dados.mediaGeral}%` : '—'}
                  </div>
                </div>
                <div className="rounded-xl bg-card border p-4">
                  <div className="text-xs text-texto/55 flex items-center gap-1">
                    <CalendarCheck size={12} /> Frequência
                  </div>
                  <div className="mt-1 text-2xl font-bold" style={{ color: corPct(freqPct) }}>
                    {freqPct != null ? `${freqPct}%` : '—'}
                  </div>
                  {dados.frequencia?.chamadas > 0 && (
                    <div className="text-[11px] text-texto/45 mt-0.5">
                      {dados.frequencia.faltas} falta{dados.frequencia.faltas === 1 ? '' : 's'} em {dados.frequencia.chamadas} chamadas
                    </div>
                  )}
                </div>
                <div className="rounded-xl bg-card border p-4">
                  <div className="text-xs text-texto/55 flex items-center gap-1">
                    <Trophy size={12} className="text-[#F5C451]" /> Pontos
                  </div>
                  <div className="mt-1 text-2xl font-bold text-white">{aluno.pontos || 0}</div>
                </div>
                <div className="rounded-xl bg-card border p-4">
                  <div className="text-xs text-texto/55 flex items-center gap-1">
                    <ClipboardCheck size={12} /> Entregas
                  </div>
                  <div className="mt-1 text-2xl font-bold text-white">{dados.entregas.length}</div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-white mb-2.5">Desempenho por matéria</h3>
                {dados.porMateria.length === 0 ? (
                  <p className="text-xs text-texto/50 rounded-xl bg-card/50 border p-4">
                    Nenhuma avaliação de aprendizado lançada para este aluno ainda.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {dados.porMateria.map((m) => (
                      <div key={m.id} className="rounded-xl bg-card border px-4 py-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-medium text-white">{m.nome}</div>
                          <div className="text-[11px] text-texto/45">{m.qtd} lançamento(s)</div>
                        </div>
                        <span className="text-lg font-bold" style={{ color: corPct(m.media) }}>
                          {m.media}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {dados.entregas.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-white mb-2.5">Entregas recentes</h3>
                  <div className="rounded-xl bg-card border divide-y divide-white/5">
                    {dados.entregas.map((e) => (
                      <div key={e.id} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm">
                        <span className="text-white truncate">{e.atividades?.titulo || 'Atividade'}</span>
                        <span className="text-texto/60 shrink-0">
                          {e.nota != null ? <strong className="text-white">{Math.round(Number(e.nota))}%</strong> : e.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-sm font-semibold text-white mb-2.5 flex items-center gap-1.5">
                  <MessageSquare size={15} className="text-azul" /> Observações pedagógicas
                </h3>
                <form onSubmit={adicionarObservacao} className="flex items-center gap-2 mb-3">
                  <input
                    value={novaObs}
                    onChange={(e) => setNovaObs(e.target.value)}
                    placeholder="Registrar observação da diretoria (ex: reunião com responsáveis)…"
                    className="flex-1 px-3.5 py-2 rounded-xl bg-card border border-azul/15 text-white text-sm placeholder:text-texto/35 focus:outline-none focus:border-azul"
                  />
                  <button
                    type="submit"
                    disabled={salvandoObs || !novaObs.trim()}
                    className="px-4 py-2 rounded-xl bg-azul hover:bg-azul-puro text-white text-sm font-semibold transition disabled:opacity-40 inline-flex items-center gap-1.5"
                  >
                    {salvandoObs ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} Salvar
                  </button>
                </form>

                {dados.observacoes.length === 0 ? (
                  <p className="text-xs text-texto/50 rounded-xl bg-card/50 border p-4">
                    Nenhuma observação registrada para este aluno ainda.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {dados.observacoes.map((o) => (
                      <div key={o.id} className="rounded-xl bg-card border p-3.5">
                        <div className="flex items-center justify-between gap-2 text-xs text-texto/50">
                          <span className="font-medium text-texto/75">{o.autorNome}</span>
                          <span>{new Date(o.criada_em).toLocaleDateString('pt-BR')}</span>
                        </div>
                        <p className="mt-1.5 text-sm text-white/90 leading-relaxed">{o.texto}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
