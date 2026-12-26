import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { resumirDocentes } from '../../lib/painelDiretor'
import {
  GraduationCap,
  School,
  Mail,
  Plus,
  X,
  Send,
  Loader2,
  Clock,
  Check,
  XCircle,
  CalendarCheck,
  ClipboardList,
  BookOpen,
  AlertTriangle,
} from 'lucide-react'

const ROTULO_STATUS = {
  pendente: { texto: 'Aguardando a equipe Slark', cor: '#F5C451' },
  aprovado: { texto: 'Aprovado', cor: '#3FD08A' },
  rejeitado: { texto: 'Rejeitado', cor: '#FF6B6B' },
}

export default function DiretorProfessores() {
  const { perfil } = useAuth()
  const [professores, setProfessores] = useState([])
  const [solicitacoes, setSolicitacoes] = useState([])
  const [solicitacoesGradePendentes, setSolicitacoesGradePendentes] = useState(0)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  const [nomesPendentes, setNomesPendentes] = useState([])
  const [nomeAtual, setNomeAtual] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [enviadoComSucesso, setEnviadoComSucesso] = useState(false)

  async function carregar() {
    if (!perfil?.escola_id) return
    setCarregando(true)
    setErro('')
    try {
      const [
        { data: profData, error: e1 },
        { data: salasData, error: e2 },
        { data: solicitacoesData, error: e3 },
        { data: trilhasData },
        { data: avData },
        { count: gradePendentes },
      ] = await Promise.all([
        supabase.from('usuarios').select('*').eq('escola_id', perfil.escola_id).eq('perfil', 'professor').order('nome'),
        supabase.from('salas').select('id, nome, professor_id').eq('escola_id', perfil.escola_id),
        supabase.from('solicitacoes_professor').select('*').eq('escola_id', perfil.escola_id).order('criado_em', { ascending: false }),
        supabase.from('trilhas').select('id, professor_id, status').eq('escola_id', perfil.escola_id),
        supabase.from('avaliacoes_aprendizado').select('professor_id, data').eq('escola_id', perfil.escola_id),
        supabase
          .from('solicitacoes_grade')
          .select('id', { count: 'exact', head: true })
          .eq('escola_id', perfil.escola_id)
          .eq('status', 'pendente'),
      ])
      if (e1) throw e1
      if (e2) throw e2
      if (e3) throw e3

      const salaIds = (salasData || []).map((s) => s.id)
      let presencasData = []
      let atividadesData = []
      let entregasData = []

      if (salaIds.length > 0) {
        const [{ data: pData }, { data: atData }] = await Promise.all([
          supabase.from('presencas').select('professor_id, sala_id, data').in('sala_id', salaIds),
          supabase.from('atividades').select('id, professor_id, sala_id').in('sala_id', salaIds),
        ])
        presencasData = pData || []
        atividadesData = atData || []
        const atIds = atividadesData.map((a) => a.id)
        if (atIds.length > 0) {
          const { data: entData } = await supabase
            .from('entregas')
            .select('atividade_id, status, nota')
            .in('atividade_id', atIds)
          entregasData = entData || []
        }
      }

      const salasPorProfessor = {}
      for (const s of salasData || []) {
        if (!s.professor_id) continue
        salasPorProfessor[s.professor_id] = [...(salasPorProfessor[s.professor_id] || []), s.nome]
      }

      const baseProfessores = (profData || []).map((p) => ({
        ...p,
        salas: salasPorProfessor[p.id] || [],
      }))

      setProfessores(
        resumirDocentes({
          professores: baseProfessores,
          presencas: presencasData,
          atividades: atividadesData,
          entregas: entregasData,
          trilhas: trilhasData || [],
          avaliacoes: avData || [],
        }),
      )
      setSolicitacoes(solicitacoesData || [])
      setSolicitacoesGradePendentes(gradePendentes || 0)
    } catch (e) {
      console.error(e)
      setErro('Não foi possível carregar os professores. Confira a conexão com o Supabase.')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
  }, [perfil?.escola_id])

  const resumoGeral = useMemo(() => {
    return {
      totalCorrecoes: professores.reduce((s, p) => s + p.pendentesCorrecao, 0),
      totalChamadasMes: professores.reduce((s, p) => s + p.chamadasMes, 0),
      comAlerta: professores.filter((p) => p.alerta).length,
    }
  }, [professores])

  function adicionarNome() {
    const nome = nomeAtual.trim()
    if (!nome) return
    setNomesPendentes((lista) => [...lista, nome])
    setNomeAtual('')
  }

  function removerNome(i) {
    setNomesPendentes((lista) => lista.filter((_, idx) => idx !== i))
  }

  async function enviarSolicitacao() {
    if (nomesPendentes.length === 0 || !perfil?.escola_id) return
    setEnviando(true)
    setErro('')
    try {
      const linhas = nomesPendentes.map((nome) => ({
        escola_id: perfil.escola_id,
        nome,
        criado_por: perfil.id,
      }))
      const { error } = await supabase.from('solicitacoes_professor').insert(linhas)
      if (error) throw error
      setNomesPendentes([])
      setEnviadoComSucesso(true)
      setTimeout(() => setEnviadoComSucesso(false), 4000)
      await carregar()
    } catch (e) {
      console.error(e)
      setErro('Não foi possível enviar a solicitação. Tente novamente.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold text-white tracking-tight">Professores</h1>
        <p className="mt-2 text-texto/60">
          Equipe docente, acompanhamento de chamadas, correções pendentes e solicitações de acesso.
        </p>
      </div>

      {!carregando && professores.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-card border p-5">
            <div className="text-xs text-texto/55">Chamadas registradas no mês</div>
            <div className="mt-1 text-3xl font-bold text-white">{resumoGeral.totalChamadasMes}</div>
          </div>
          <div className="rounded-2xl bg-card border p-5">
            <div className="text-xs text-texto/55">Atividades aguardando correção</div>
            <div className={`mt-1 text-3xl font-bold ${resumoGeral.totalCorrecoes > 0 ? 'text-amber-400' : 'text-[#3FD08A]'}`}>
              {resumoGeral.totalCorrecoes}
            </div>
          </div>
          <div className="rounded-2xl bg-card border p-5">
            <div className="text-xs text-texto/55">Trocas de grade aguardando aceite</div>
            <div className="mt-1 text-3xl font-bold text-white">{solicitacoesGradePendentes}</div>
          </div>
        </div>
      )}

      {erro && <p className="text-sm text-red-400 bg-red-400/10 px-4 py-3 rounded-xl">{erro}</p>}

      {carregando ? (
        <div className="py-10 text-texto/50">Carregando professores…</div>
      ) : professores.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-azul/30 bg-card/40 p-12 text-center">
          <GraduationCap className="mx-auto text-azul/60" size={40} />
          <p className="mt-4 text-texto/70 max-w-md mx-auto leading-relaxed">
            Nenhum professor cadastrado ainda. Use o formulário abaixo para solicitar o acesso deles à equipe Slark.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {professores.map((p) => (
              <div
                key={p.id}
                className={`rounded-2xl bg-card border p-6 transition hover:-translate-y-0.5 ${
                  p.alerta ? 'border-amber-400/30' : 'hover:border-azul/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-azul/30 flex items-center justify-center text-white font-mono shrink-0">
                      {p.nome?.[0]?.toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">{p.nome}</div>
                      <div className="flex items-center gap-1 text-texto/50 text-xs truncate">
                        <Mail size={11} /> {p.email}
                      </div>
                    </div>
                  </div>
                  {p.alerta && (
                    <span title="Possui correções acumuladas ou mais de 14 dias sem lançar avaliações" className="text-amber-400 shrink-0">
                      <AlertTriangle size={16} />
                    </span>
                  )}
                </div>

                {/* Indicadores docentes */}
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-white/[0.03] border border-white/5 p-2.5">
                    <div className="text-[10px] text-texto/50 flex items-center justify-center gap-1">
                      <CalendarCheck size={11} /> Chamadas
                    </div>
                    <div className="mt-0.5 text-base font-bold text-white">{p.chamadasMes}</div>
                  </div>
                  <div className="rounded-xl bg-white/[0.03] border border-white/5 p-2.5">
                    <div className="text-[10px] text-texto/50 flex items-center justify-center gap-1">
                      <ClipboardList size={11} /> Pend.
                    </div>
                    <div className={`mt-0.5 text-base font-bold ${p.pendentesCorrecao > 0 ? 'text-amber-400' : 'text-[#3FD08A]'}`}>
                      {p.pendentesCorrecao}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/[0.03] border border-white/5 p-2.5">
                    <div className="text-[10px] text-texto/50 flex items-center justify-center gap-1">
                      <BookOpen size={11} /> Trilhas
                    </div>
                    <div className="mt-0.5 text-base font-bold text-white">{p.trilhasPublicadas}</div>
                  </div>
                </div>

                <div className="mt-3 text-[11px] text-texto/50">
                  Último lançamento no boletim:{' '}
                  <strong className="text-texto/80">
                    {p.ultimoLancamento
                      ? new Date(`${p.ultimoLancamento}T12:00:00`).toLocaleDateString('pt-BR')
                      : 'Ainda sem lançamentos'}
                  </strong>
                </div>

                <div className="mt-4 pt-4 border-t border-white/10">
                  <div className="flex items-center gap-1.5 text-xs text-texto/60 mb-1.5">
                    <School size={13} /> Salas
                  </div>
                  {p.salas.length === 0 ? (
                    <span className="text-texto/40 text-xs">Nenhuma sala atribuída</span>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {p.salas.map((nome) => (
                        <span key={nome} className="text-xs px-2 py-0.5 rounded-full bg-azul/15 text-azul">
                          {nome}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl bg-card border p-6">
        <h2 className="font-bold text-white">Solicitar novos professores</h2>
        <p className="mt-1 text-sm text-texto/60">
          Adicione o nome de cada professor novo. A equipe Slark cadastra o e-mail (no domínio da sua escola) e aprova o acesso.
        </p>

        <div className="mt-4 flex items-center gap-2">
          <input
            value={nomeAtual}
            onChange={(e) => setNomeAtual(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                adicionarNome()
              }
            }}
            placeholder="Ex: Luciano Ferreira"
            className="flex-1 px-4 py-2.5 rounded-xl bg-white/[0.03] border border-azul/15 text-white placeholder:text-texto/30 focus:outline-none focus:border-azul transition"
          />
          <button
            type="button"
            onClick={adicionarNome}
            className="shrink-0 flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white font-medium transition"
          >
            <Plus size={16} /> Adicionar
          </button>
        </div>

        {nomesPendentes.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {nomesPendentes.map((nome, i) => (
              <span key={i} className="flex items-center gap-1.5 text-sm pl-3 pr-1.5 py-1.5 rounded-full bg-azul/15 text-white">
                {nome}
                <button type="button" onClick={() => removerNome(i)} className="p-0.5 rounded-full hover:bg-white/15 transition">
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>
        )}

        {enviadoComSucesso && (
          <p className="mt-4 text-sm text-[#3FD08A] flex items-center gap-1.5">
            <Check size={15} /> Solicitação enviada para a equipe Slark.
          </p>
        )}

        <button
          type="button"
          onClick={enviarSolicitacao}
          disabled={nomesPendentes.length === 0 || enviando}
          className="mt-5 flex items-center gap-2 px-5 py-3 rounded-full bg-azul hover:bg-azul-puro text-white font-semibold transition shadow-lg shadow-azul/30 disabled:opacity-40 disabled:pointer-events-none"
        >
          {enviando ? <Loader2 size={18} className="animate-spin" /> : <Send size={16} />}
          {enviando ? 'Enviando…' : 'Enviar solicitação para a equipe'}
        </button>

        {solicitacoes.length > 0 && (
          <div className="mt-6 pt-5 border-t space-y-2">
            <div className="text-xs font-medium text-texto/50 uppercase tracking-wide mb-2">Solicitações enviadas</div>
            {solicitacoes.map((s) => {
              const status = ROTULO_STATUS[s.status]
              return (
                <div key={s.id} className="flex items-center justify-between gap-3 text-sm py-1.5">
                  <span className="text-white">{s.nome}</span>
                  <span
                    className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
                    style={{ background: `${status.cor}22`, color: status.cor }}
                  >
                    {s.status === 'pendente' && <Clock size={12} />}
                    {s.status === 'aprovado' && <Check size={12} />}
                    {s.status === 'rejeitado' && <XCircle size={12} />}
                    {status.texto}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
