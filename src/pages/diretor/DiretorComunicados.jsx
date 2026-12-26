import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import {
  Megaphone,
  Send,
  Pin,
  Trash2,
  Loader2,
  Users,
  GraduationCap,
  School,
  CheckCircle2,
  Eye,
} from 'lucide-react'

const PUBLICOS = [
  { valor: 'escola', rotulo: 'Toda a escola', icon: Users },
  { valor: 'professores', rotulo: 'Só professores', icon: GraduationCap },
  { valor: 'sala', rotulo: 'Uma sala específica', icon: School },
]

export default function DiretorComunicados() {
  const { perfil } = useAuth()
  const [comunicados, setComunicados] = useState([])
  const [salas, setSalas] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [tabelaAusente, setTabelaAusente] = useState(false)

  const [form, setForm] = useState({
    titulo: '',
    mensagem: '',
    publico: 'escola',
    sala_id: '',
    fixado: false,
  })
  const [enviando, setEnviando] = useState(false)

  async function carregar() {
    if (!perfil?.escola_id) return
    setCarregando(true)
    setErro('')
    try {
      const [{ data: salasData, error: eSalas }, { data: comData, error: eCom }] = await Promise.all([
        supabase.from('salas').select('id, nome').eq('escola_id', perfil.escola_id).order('nome'),
        supabase
          .from('comunicados_escola')
          .select('*, comunicado_leituras(usuario_id)')
          .eq('escola_id', perfil.escola_id)
          .order('fixado', { ascending: false })
          .order('criado_em', { ascending: false }),
      ])
      if (eSalas) throw eSalas
      setSalas(salasData || [])

      if (eCom) {
        if (eCom.code === '42P01' || /comunicados_escola/i.test(eCom.message || '')) {
          setTabelaAusente(true)
          setComunicados([])
          return
        }
        throw eCom
      }

      setTabelaAusente(false)
      const salaPorId = Object.fromEntries((salasData || []).map((s) => [s.id, s.nome]))
      setComunicados(
        (comData || []).map((c) => ({
          ...c,
          salaNome: salaPorId[c.sala_id] || null,
          leituras: c.comunicado_leituras?.length || 0,
        })),
      )
    } catch (e) {
      console.error(e)
      setErro('Não foi possível carregar os comunicados.')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
  }, [perfil?.escola_id])

  async function publicar(e) {
    e.preventDefault()
    if (!form.titulo.trim() || !form.mensagem.trim()) return
    setEnviando(true)
    setErro('')
    setSucesso('')
    try {
      const salaId = form.publico === 'sala' ? form.sala_id || null : null
      if (!tabelaAusente) {
        const { error } = await supabase.from('comunicados_escola').insert({
          escola_id: perfil.escola_id,
          autor_id: perfil.id,
          titulo: form.titulo.trim(),
          mensagem: form.mensagem.trim(),
          publico: form.publico,
          sala_id: salaId,
          fixado: form.fixado,
        })
        if (error) throw error
      }

      // Dispara também nas notificações dos alunos alcançados (escola ou sala específica)
      let enviadosAlunos = 0
      if (form.publico === 'escola' || (form.publico === 'sala' && salaId)) {
        let query = supabase.from('alunos').select('id').eq('escola_id', perfil.escola_id)
        if (form.publico === 'sala' && salaId) query = query.eq('sala_id', salaId)
        const { data: alunosAlvo } = await query
        if (alunosAlvo?.length) {
          const lote = alunosAlvo.map((a) => ({
            aluno_id: a.id,
            tipo: 'preparacao',
            titulo: `Comunicado da Diretoria: ${form.titulo.trim()}`,
            mensagem: form.mensagem.trim(),
            lida: false,
          }))
          const { error: eNotif } = await supabase.from('notificacoes').insert(lote)
          if (!eNotif) enviadosAlunos = lote.length
        }
      }

      setForm({ titulo: '', mensagem: '', publico: 'escola', sala_id: '', fixado: false })
      setSucesso(
        enviadosAlunos > 0
          ? `Comunicado publicado e entregue nas notificações de ${enviadosAlunos} aluno(s)!`
          : 'Comunicado publicado com sucesso!',
      )
      await carregar()
    } catch (err) {
      console.error(err)
      setErro('Não foi possível publicar o comunicado.')
    } finally {
      setEnviando(false)
    }
  }

  async function alternarFixado(c) {
    try {
      const { error } = await supabase
        .from('comunicados_escola')
        .update({ fixado: !c.fixado })
        .eq('id', c.id)
      if (error) throw error
      await carregar()
    } catch (e) {
      console.error(e)
      setErro('Não foi possível atualizar o comunicado.')
    }
  }

  async function excluir(c) {
    if (!confirm(`Excluir o comunicado "${c.titulo}"?`)) return
    try {
      const { error } = await supabase.from('comunicados_escola').delete().eq('id', c.id)
      if (error) throw error
      await carregar()
    } catch (e) {
      console.error(e)
      setErro('Não foi possível excluir o comunicado.')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3">
          <Megaphone className="text-azul" size={28} />
          <h1 className="text-4xl font-bold text-white tracking-tight">Comunicados</h1>
        </div>
        <p className="mt-2 text-texto/60">
          Mural oficial da diretoria — envie avisos para toda a escola, só professores ou uma sala específica.
        </p>
      </div>

      {tabelaAusente && (
        <div className="rounded-2xl bg-amber-400/10 border border-amber-400/25 px-5 py-4 text-xs sm:text-sm text-amber-200">
          A tabela <code className="font-mono text-white">comunicados_escola</code> ainda não foi aplicada no Supabase (migration{' '}
          <code className="font-mono text-white">20261226120000_comunicados_escola.sql</code>). Enquanto isso, avisos para alunos continuam sendo entregues normalmente pelo sininho de notificações.
        </div>
      )}

      {erro && <p className="text-sm text-red-400 bg-red-400/10 px-4 py-3 rounded-xl">{erro}</p>}
      {sucesso && (
        <div className="text-sm text-[#3FD08A] bg-[#3FD08A]/10 border border-[#3FD08A]/25 px-4 py-3 rounded-xl flex items-center gap-2">
          <CheckCircle2 size={16} /> {sucesso}
        </div>
      )}

      <form onSubmit={publicar} className="rounded-2xl bg-card border p-6 space-y-4">
        <h2 className="text-lg font-bold text-white">Novo comunicado oficial</h2>

        <div className="flex flex-wrap gap-2">
          {PUBLICOS.map(({ valor, rotulo, icon: Icon }) => (
            <button
              key={valor}
              type="button"
              onClick={() => setForm({ ...form, publico: valor })}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition ${
                form.publico === valor
                  ? 'bg-azul text-white border-azul'
                  : 'bg-white/[0.03] text-texto/70 border-white/10 hover:text-white'
              }`}
            >
              <Icon size={14} /> {rotulo}
            </button>
          ))}
        </div>

        {form.publico === 'sala' && (
          <div>
            <label className="block text-sm font-medium text-texto/70 mb-1.5">Selecione a sala</label>
            <select
              required
              value={form.sala_id}
              onChange={(e) => setForm({ ...form, sala_id: e.target.value })}
              className="w-full max-w-sm px-4 py-2.5 rounded-xl bg-bg-2 border border-azul/15 text-white focus:outline-none focus:border-azul"
            >
              <option value="" disabled>Escolha a sala…</option>
              {salas.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
            </select>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-texto/70 mb-1.5">Título</label>
          <input
            required
            value={form.titulo}
            onChange={(e) => setForm({ ...form, titulo: e.target.value })}
            placeholder="Ex: Reunião de pais e mestres — 2º bimestre"
            className="w-full px-4 py-2.5 rounded-xl bg-bg-2 border border-azul/15 text-white placeholder:text-texto/30 focus:outline-none focus:border-azul"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-texto/70 mb-1.5">Mensagem</label>
          <textarea
            required
            rows={4}
            value={form.mensagem}
            onChange={(e) => setForm({ ...form, mensagem: e.target.value })}
            placeholder="Escreva o aviso completo…"
            className="w-full px-4 py-2.5 rounded-xl bg-bg-2 border border-azul/15 text-white placeholder:text-texto/30 focus:outline-none focus:border-azul resize-y"
          />
        </div>

        <div className="flex items-center justify-between gap-4 flex-wrap pt-1">
          <label className="inline-flex items-center gap-2 text-sm text-texto/70 cursor-pointer">
            <input
              type="checkbox"
              checked={form.fixado}
              onChange={(e) => setForm({ ...form, fixado: e.target.checked })}
              className="h-4 w-4 accent-azul"
            />
            Fixar comunicado no topo do mural
          </label>

          <button
            type="submit"
            disabled={enviando}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-azul hover:bg-azul-puro text-white text-sm font-semibold transition shadow-lg shadow-azul/30 disabled:opacity-50"
          >
            {enviando ? <Loader2 size={16} className="animate-spin" /> : <Send size={15} />}
            {enviando ? 'Publicando…' : 'Publicar comunicado'}
          </button>
        </div>
      </form>

      {carregando ? (
        <div className="py-8 text-texto/50">Carregando mural…</div>
      ) : comunicados.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-azul/30 bg-card/40 p-12 text-center">
          <Megaphone className="mx-auto text-azul/60" size={38} />
          <p className="mt-4 text-texto/70">Nenhum comunicado publicado no mural ainda.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {comunicados.map((c) => (
            <article
              key={c.id}
              className={`rounded-2xl bg-card border p-5 ${c.fixado ? 'border-azul/40' : ''}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {c.fixado && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-azul/15 text-azul">
                        <Pin size={10} /> Fixado
                      </span>
                    )}
                    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-texto/75">
                      {c.publico === 'escola'
                        ? 'Toda a escola'
                        : c.publico === 'professores'
                          ? 'Professores'
                          : `Sala ${c.salaNome || '—'}`}
                    </span>
                    <span className="text-xs text-texto/45">
                      {new Date(c.criado_em).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-white">{c.titulo}</h3>
                  <p className="mt-1.5 text-sm text-texto/75 whitespace-pre-line leading-relaxed">{c.mensagem}</p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => alternarFixado(c)}
                    title={c.fixado ? 'Desafixar' : 'Fixar no topo'}
                    className={`p-2 rounded-lg transition ${
                      c.fixado ? 'text-azul bg-azul/10' : 'text-texto/50 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Pin size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => excluir(c)}
                    title="Excluir comunicado"
                    className="p-2 rounded-lg text-texto/50 hover:text-red-400 hover:bg-red-400/10 transition"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-white/5 flex items-center gap-2 text-xs text-texto/50">
                <Eye size={13} /> {c.leituras} confirmação{c.leituras === 1 ? '' : 'ões'} de leitura
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
