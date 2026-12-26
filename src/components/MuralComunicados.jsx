import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Megaphone, Pin, Check, Loader2 } from 'lucide-react'

// Exibe comunicados oficiais da diretoria para professores ou alunos,
// com botão "Confirmar leitura" gravado em comunicado_leituras.
export default function MuralComunicados({ papel = 'aluno', salaId = null }) {
  const { perfil } = useAuth()
  const [comunicados, setComunicados] = useState([])
  const [lidos, setLidos] = useState(new Set())
  const [carregando, setCarregando] = useState(true)
  const [confirmandoId, setConfirmandoId] = useState(null)

  const carregar = useCallback(async () => {
    if (!perfil?.escola_id || !perfil?.id) return
    setCarregando(true)
    try {
      const [{ data: comData, error: e1 }, { data: leiturasData }] = await Promise.all([
        supabase
          .from('comunicados_escola')
          .select('*')
          .eq('escola_id', perfil.escola_id)
          .order('fixado', { ascending: false })
          .order('criado_em', { ascending: false })
          .limit(30),
        supabase
          .from('comunicado_leituras')
          .select('comunicado_id')
          .eq('usuario_id', perfil.id),
      ])
      if (e1) {
        setComunicados([])
        return
      }

      const filtrados = (comData || []).filter((c) => {
        if (papel === 'professor') {
          return c.publico === 'escola' || c.publico === 'professores'
        }
        if (c.publico === 'escola') return true
        if (c.publico === 'sala' && salaId && c.sala_id === salaId) return true
        return false
      })

      setComunicados(filtrados)
      setLidos(new Set((leiturasData || []).map((l) => l.comunicado_id)))
    } finally {
      setCarregando(false)
    }
  }, [perfil?.escola_id, perfil?.id, papel, salaId])

  useEffect(() => {
    void carregar()
  }, [carregar])

  async function confirmarLeitura(comunicadoId) {
    if (!perfil?.id || lidos.has(comunicadoId)) return
    setConfirmandoId(comunicadoId)
    try {
      const { error } = await supabase
        .from('comunicado_leituras')
        .insert({ comunicado_id: comunicadoId, usuario_id: perfil.id })
      if (!error || error.code === '23505') {
        setLidos((prev) => new Set([...prev, comunicadoId]))
        window.dispatchEvent(new Event('slark-notificacoes-atualizadas'))
      }
    } finally {
      setConfirmandoId(null)
    }
  }

  if (carregando || comunicados.length === 0) return null

  return (
    <section className="mt-6 space-y-3" aria-label="Comunicados da diretoria">
      <div className="flex items-center gap-2 text-sm font-semibold text-white">
        <Megaphone size={16} className="text-azul" /> Comunicados da Diretoria
      </div>
      <div className="space-y-3">
        {comunicados.map((c) => {
          const jaLeu = lidos.has(c.id)
          const ocup = confirmandoId === c.id
          return (
            <article
              key={c.id}
              className={`rounded-2xl border p-5 transition ${
                jaLeu ? 'bg-card/70 border-white/10' : 'bg-card border-azul/35'
              }`}
            >
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {c.fixado && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-azul/15 text-azul">
                        <Pin size={10} /> Fixado
                      </span>
                    )}
                    {!jaLeu && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#FF6FA5]/15 text-[#FF6FA5]">
                        Novo
                      </span>
                    )}
                    <span className="text-xs text-texto/45">
                      {new Date(c.criado_em).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-white">{c.titulo}</h3>
                  <p className="mt-1 text-sm text-texto/75 whitespace-pre-line leading-relaxed">
                    {c.mensagem}
                  </p>
                </div>

                <div className="shrink-0">
                  {jaLeu ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-[#3FD08A]/15 text-[#3FD08A]">
                      <Check size={13} /> Leitura confirmada
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={ocup}
                      onClick={() => confirmarLeitura(c.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-full bg-azul hover:bg-azul-puro text-white transition disabled:opacity-50"
                    >
                      {ocup ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                      Confirmar leitura
                    </button>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
