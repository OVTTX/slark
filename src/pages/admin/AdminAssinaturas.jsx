import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import {
  PRECO_POR_ALUNO,
  parseLimiteAlunos,
  calcularValorMensalPlano,
  formatarMoedaBRL,
} from '../../lib/planoPreco'
import { Building2, Pencil, Check, X, Loader2, Users, DollarSign } from 'lucide-react'

export default function AdminAssinaturas({ compact = false }) {
  const [schools, setSchools] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editandoId, setEditandoId] = useState(null)
  const [valorEditando, setValorEditando] = useState('')
  const [salvandoId, setSalvandoId] = useState(null)

  async function load({ silencioso = false } = {}) {
    if (!silencioso) setLoading(true)
    setError('')
    try {
      const [schoolResult, subscriptionResult, studentsResult] = await Promise.all([
        supabase.from('escolas').select('id,nome,ativa,escola_farol').order('nome'),
        supabase
          .from('assinaturas')
          .select('id,escola_id,status,plano,preco_por_aluno,qtd_alunos_contratada,criada_em')
          .order('criada_em', { ascending: false })
          .order('id', { ascending: false }),
        supabase.from('alunos').select('escola_id'),
      ])
      if (schoolResult.error || subscriptionResult.error || studentsResult.error) {
        throw schoolResult.error || subscriptionResult.error || studentsResult.error
      }
      const alunosPorEscola = {}
      for (const a of studentsResult.data || []) {
        alunosPorEscola[a.escola_id] = (alunosPorEscola[a.escola_id] || 0) + 1
      }
      setSchools(
        (schoolResult.data || []).map((school) => ({
          ...school,
          qtdAlunos: alunosPorEscola[school.id] || 0,
          assinatura: subscriptionResult.data?.find((item) => item.escola_id === school.id) || null,
        })),
      )
    } catch {
      setError('Não foi possível carregar os planos das escolas.')
    } finally {
      if (!silencioso) setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const receitaMensalContratada = useMemo(() => {
    return schools.reduce((acc, school) => {
      const ativa = school.ativa && school.assinatura?.status !== 'cancelada'
      if (!ativa) return acc
      const valor = calcularValorMensalPlano(school.assinatura?.qtd_alunos_contratada, PRECO_POR_ALUNO)
      return acc + (valor || 0)
    }, 0)
  }, [schools])

  function iniciarEdicaoLimite(school) {
    setEditandoId(school.id)
    const atual = school.assinatura?.qtd_alunos_contratada
    setValorEditando(atual == null ? '' : String(atual))
  }

  async function salvarLimite(school) {
    setSalvandoId(school.id)
    setError('')
    try {
      const novoLimite = parseLimiteAlunos(valorEditando)
      if (school.assinatura?.id) {
        const { error: err } = await supabase
          .from('assinaturas')
          .update({
            qtd_alunos_contratada: novoLimite,
            preco_por_aluno: PRECO_POR_ALUNO,
          })
          .eq('id', school.assinatura.id)
          .select('id')
          .single()
        if (err) throw err
      } else {
        const { error: err } = await supabase.from('assinaturas').insert({
          escola_id: school.id,
          status: school.ativa ? 'ativa' : 'cancelada',
          plano: 'base',
          qtd_alunos_contratada: novoLimite,
          preco_por_aluno: PRECO_POR_ALUNO,
        })
        if (err) throw err
      }
      setEditandoId(null)
      await load({ silencioso: true })
    } catch {
      setError('Não foi possível atualizar a quantidade de alunos do plano.')
    } finally {
      setSalvandoId(null)
    }
  }

  return (
    <div className={compact ? 'mt-6' : ''}>
      {!compact && <h1>Assinaturas</h1>}
      <p className="text-sm text-texto/60 mb-5">
        Status, plano, limite de alunos ({formatarMoedaBRL(PRECO_POR_ALUNO)}/aluno) e valor mensal atualizado automaticamente para você e para a diretoria.
      </p>

      {!loading && schools.length > 0 && (
        <div className="mb-5 rounded-2xl bg-card border px-5 py-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#3FD08A]/15 text-[#3FD08A] flex items-center justify-center shrink-0">
              <DollarSign size={18} />
            </div>
            <div>
              <div className="text-xs text-texto/55">Receita mensal contratada (escolas ativas)</div>
              <div className="text-xl font-bold text-[#3FD08A]">
                {formatarMoedaBRL(receitaMensalContratada)}
                <span className="text-xs font-medium text-texto/50">/mês</span>
              </div>
            </div>
          </div>
          <span className="text-xs text-texto/55 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full">
            Tarifa padrão: <strong className="text-white">{formatarMoedaBRL(PRECO_POR_ALUNO)} / aluno</strong>
          </span>
        </div>
      )}

      {error && (
        <p role="alert" className="mb-5 text-sm text-red-400">
          {error}
        </p>
      )}
      {loading ? (
        <p role="status" className="text-sm text-texto/60">
          Carregando escolas…
        </p>
      ) : !schools.length && !error ? (
        <div className="rounded-2xl bg-card border p-10 text-center">
          <Building2 className="mx-auto text-texto/50" size={32} />
          <p className="mt-3 text-texto/60">Nenhuma escola cadastrada.</p>
          <Link to="/admin/escolas" className="mt-4 inline-block text-sm underline">
            Gerenciar escolas
          </Link>
        </div>
      ) : (
        schools.length > 0 && (
          <div className="rounded-2xl bg-card border overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b text-texto/60">
                  <th className="px-5 py-4 font-medium">Escola</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 font-medium">Plano</th>
                  <th className="px-5 py-4 font-medium whitespace-nowrap">Limite de alunos</th>
                  <th className="px-5 py-4 font-medium whitespace-nowrap">Valor mensal</th>
                  <th className="px-5 py-4 font-medium whitespace-nowrap">Escola-Farol</th>
                  <th className="px-5 py-4 font-medium">
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {schools.map((school) => {
                  const inactive = !school.ativa || school.assinatura?.status === 'cancelada'
                  const overdue = !inactive && school.assinatura?.status === 'inadimplente'
                  const limite = school.assinatura?.qtd_alunos_contratada
                  const atingido = limite != null && school.qtdAlunos >= limite
                  const estaEditando = editandoId === school.id
                  const estaSalvando = salvandoId === school.id
                  const limitePreview = estaEditando ? parseLimiteAlunos(valorEditando) : limite
                  const valorMensal = calcularValorMensalPlano(limitePreview, PRECO_POR_ALUNO)

                  return (
                    <tr key={school.id} className="border-b last:border-0">
                      <td className="px-5 py-4 font-medium">{school.nome}</td>
                      <td className="px-5 py-4">
                        <span
                          className={`text-xs ${
                            inactive ? 'text-texto/50' : overdue ? 'text-red-400' : 'text-[#3FD08A]'
                          }`}
                        >
                          {inactive ? 'Inativa' : overdue ? 'Inadimplente' : 'Ativa'}
                        </span>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        {school.assinatura?.plano === 'live' ? 'Slark Live' : 'Slark Base'}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        {estaEditando ? (
                          <div className="inline-flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              step={1}
                              autoFocus
                              value={valorEditando}
                              onChange={(e) => setValorEditando(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') void salvarLimite(school)
                                if (e.key === 'Escape') setEditandoId(null)
                              }}
                              placeholder="∞"
                              aria-label={`Limite de alunos de ${school.nome}`}
                              className="w-24 px-2.5 py-1 rounded-lg bg-bg-2 border border-azul/30 text-white text-xs focus:outline-none focus:border-azul"
                            />
                            <button
                              type="button"
                              disabled={estaSalvando}
                              onClick={() => void salvarLimite(school)}
                              title="Salvar limite"
                              className="p-1.5 rounded-lg bg-azul hover:bg-azul-puro text-white transition disabled:opacity-50"
                            >
                              {estaSalvando ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                            </button>
                            <button
                              type="button"
                              disabled={estaSalvando}
                              onClick={() => setEditandoId(null)}
                              title="Cancelar"
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-texto/60 hover:text-white transition"
                            >
                              <X size={13} />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => iniciarEdicaoLimite(school)}
                            title="Clique para alterar a quantidade de alunos do plano"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg hover:bg-white/10 transition"
                          >
                            <Users size={13} className={atingido ? 'text-amber-400' : 'text-texto/45'} />
                            <span className={atingido ? 'text-amber-400 font-semibold' : 'text-white font-medium'}>
                              {school.qtdAlunos}
                            </span>
                            <span className="text-texto/50 text-xs">
                              / {limite != null ? limite : 'Sem limite'}
                            </span>
                            <Pencil size={11} className="text-texto/40 ml-0.5" />
                          </button>
                        )}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        {valorMensal != null ? (
                          <div>
                            <span className={`font-semibold ${estaEditando ? 'text-azul' : 'text-[#3FD08A]'}`}>
                              {formatarMoedaBRL(valorMensal)}
                            </span>
                            <span className="text-xs text-texto/45">/mês</span>
                          </div>
                        ) : (
                          <span className="text-xs text-texto/45">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-texto/60">{school.escola_farol ? 'Sim' : 'Não'}</td>
                      <td className="px-5 py-4">
                        <Link
                          className="inline-flex items-center gap-2 whitespace-nowrap text-xs underline underline-offset-4"
                          to={`/admin/escolas?editar=${school.id}`}
                          aria-label={`Editar escola ${school.nome}`}
                        >
                          <Pencil size={14} />
                          Editar escola
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )
      )}
    </div>
  )
}
