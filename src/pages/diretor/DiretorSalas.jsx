import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import useLimiteAlunos from '../../hooks/useLimiteAlunos'
import { calcularAlunosSemTime } from '../../lib/painelDiretor'
import DiretorAdicionarAlunosModal from '../../components/diretor/DiretorAdicionarAlunosModal'
import DiretorFichaAlunoModal from '../../components/diretor/DiretorFichaAlunoModal'
import {
  School,
  Plus,
  X,
  Loader2,
  Pencil,
  Users,
  GraduationCap,
  Search,
  Trophy,
  Clock,
  Mail,
  UserPlus,
  ChevronRight,
  ArrowLeft,
  Trash2,
  AlertTriangle,
  UsersRound,
  Eye,
} from 'lucide-react'

const FORM_SALA_VAZIO = { nome: '', serie: '', professor_id: '', etapa: 'ensino_medio' }

export default function DiretorSalas({ abaInicial = 'salas' }) {
  const { perfil } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const { limite, usados, recarregar: recarregarLimite } = useLimiteAlunos()

  const [aba, setAba] = useState(abaInicial) // 'salas' | 'alunos' | 'sem_time'
  const [salas, setSalas] = useState([])
  const [alunos, setAlunos] = useState([])
  const [professores, setProfessores] = useState([])
  const [caracteristicas, setCaracteristicas] = useState([])
  const [convitesPendentes, setConvitesPendentes] = useState([])
  const [times, setTimes] = useState([])
  const [membros, setMembros] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  const salaSelecionadaId = searchParams.get('sala') || ''
  const [busca, setBusca] = useState('')
  const [filtroSala, setFiltroSala] = useState('todas')

  // Modal Sala
  const [modalSalaAberto, setModalSalaAberto] = useState(false)
  const [editandoSalaId, setEditandoSalaId] = useState(null)
  const [formSala, setFormSala] = useState(FORM_SALA_VAZIO)
  const [salvandoSala, setSalvandoSala] = useState(false)
  const [salaParaExcluir, setSalaParaExcluir] = useState(null)
  const [excluindoSala, setExcluindoSala] = useState(false)

  // Modal Adicionar Alunos (planilha nativa + CSV/XLSX + formulário)
  const [modalAddAlunos, setModalAddAlunos] = useState({ aberto: false, salaPadraoId: '' })

  // Modal Editar Aluno & Ficha 360°
  const [alunoEditando, setAlunoEditando] = useState(null)
  const [formAluno, setFormAluno] = useState({ nome: '', sala_id: '', caracteristica_id: '' })
  const [salvandoAluno, setSalvandoAluno] = useState(false)
  const [alunoFicha, setAlunoFicha] = useState(null)

  // Alocação em times
  const [alocandoId, setAlocandoId] = useState(null)
  const [modalNovoTime, setModalNovoTime] = useState(null) // { salaId, alunoInicialId? }
  const [nomeNovoTime, setNomeNovoTime] = useState('')
  const [criandoTime, setCriandoTime] = useState(false)

  async function carregar({ silencioso = false } = {}) {
    if (!perfil?.escola_id) return
    if (!silencioso) setCarregando(true)
    setErro('')
    try {
      const [
        { data: salasData, error: e1 },
        { data: professoresData, error: e2 },
        { data: alunosData, error: e3 },
        { data: convitesData, error: e4 },
        { data: caracData, error: e5 },
      ] = await Promise.all([
        supabase.from('salas').select('*').eq('escola_id', perfil.escola_id).order('nome'),
        supabase.from('usuarios').select('id, nome').eq('escola_id', perfil.escola_id).eq('perfil', 'professor').order('nome'),
        supabase.from('alunos').select('*').eq('escola_id', perfil.escola_id).order('nome'),
        supabase.from('convites_aluno').select('*').eq('escola_id', perfil.escola_id).eq('usado', false).order('criado_em', { ascending: false }),
        supabase.from('caracteristicas').select('id, nome, cor').order('nome'),
      ])
      if (e1) throw e1
      if (e2) throw e2
      if (e3) throw e3
      if (e4) throw e4
      if (e5) throw e5

      const salaIds = (salasData || []).map((s) => s.id)
      let timesData = []
      let membrosData = []
      if (salaIds.length > 0) {
        const [{ data: tData }, { data: mData }] = await Promise.all([
          supabase.from('times').select('id, nome, sala_id, pontos').in('sala_id', salaIds).order('nome'),
          supabase.from('time_membros').select('time_id, aluno_id'),
        ])
        timesData = tData || []
        const timeIds = new Set(timesData.map((t) => t.id))
        membrosData = (mData || []).filter((m) => timeIds.has(m.time_id))
      }

      const contagemPorSala = {}
      for (const a of alunosData || []) {
        if (a.sala_id) contagemPorSala[a.sala_id] = (contagemPorSala[a.sala_id] || 0) + 1
      }
      const profPorId = Object.fromEntries((professoresData || []).map((p) => [p.id, p]))
      const salaPorId = Object.fromEntries((salasData || []).map((s) => [s.id, s]))
      const caracPorId = Object.fromEntries((caracData || []).map((c) => [c.id, c]))
      const timePorId = Object.fromEntries(timesData.map((t) => [t.id, t]))
      const timeDoAluno = {}
      for (const m of membrosData) {
        timeDoAluno[m.aluno_id] = timePorId[m.time_id] || null
      }

      setSalas(
        (salasData || []).map((s) => ({
          ...s,
          professorNome: profPorId[s.professor_id]?.nome || null,
          qtdAlunos: contagemPorSala[s.id] || 0,
        })),
      )
      setAlunos(
        (alunosData || []).map((a) => ({
          ...a,
          salaNome: salaPorId[a.sala_id]?.nome || 'Sem sala',
          caracteristica: caracPorId[a.caracteristica_id] || null,
          time: timeDoAluno[a.id] || null,
        })),
      )
      setConvitesPendentes(
        (convitesData || []).map((c) => ({ ...c, salaNome: salaPorId[c.sala_id]?.nome || 'Sem sala' })),
      )
      setProfessores(professoresData || [])
      setCaracteristicas(caracData || [])
      setTimes(timesData)
      setMembros(membrosData)
    } catch (e) {
      console.error(e)
      setErro('Não foi possível carregar salas e alunos. Confira a conexão com o Supabase.')
    } finally {
      if (!silencioso) setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
  }, [perfil?.escola_id])

  const salaSelecionada = useMemo(
    () => salas.find((s) => s.id === salaSelecionadaId) || null,
    [salas, salaSelecionadaId],
  )

  const alunosSemTime = useMemo(() => calcularAlunosSemTime(alunos, membros), [alunos, membros])

  const alunosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return alunos.filter((a) => {
      if (salaSelecionada) {
        if (a.sala_id !== salaSelecionada.id) return false
      } else if (filtroSala === 'sem_sala') {
        if (a.sala_id) return false
      } else if (filtroSala !== 'todas') {
        if (a.sala_id !== filtroSala) return false
      }
      if (!termo) return true
      return (
        a.nome.toLowerCase().includes(termo) ||
        (a.salaNome || '').toLowerCase().includes(termo) ||
        (a.caracteristica?.nome || '').toLowerCase().includes(termo)
      )
    })
  }, [alunos, salaSelecionada, filtroSala, busca])

  function abrirSala(s) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set('sala', s.id)
      return next
    })
    setBusca('')
  }

  function voltarParaSalas() {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.delete('sala')
      return next
    })
    setBusca('')
  }

  // ---------- SALA CRUD ----------
  function abrirNovaSala() {
    setEditandoSalaId(null)
    setFormSala(FORM_SALA_VAZIO)
    setModalSalaAberto(true)
  }

  function abrirEdicaoSala(s) {
    setEditandoSalaId(s.id)
    setFormSala({
      nome: s.nome || '',
      serie: s.serie || '',
      professor_id: s.professor_id || '',
      etapa: s.etapa || 'ensino_medio',
    })
    setModalSalaAberto(true)
  }

  async function salvarSala(e) {
    e.preventDefault()
    setSalvandoSala(true)
    setErro('')
    try {
      const payload = {
        nome: formSala.nome.trim(),
        serie: formSala.serie.trim() || null,
        professor_id: formSala.professor_id || null,
        etapa: formSala.etapa,
      }
      if (editandoSalaId) {
        const { error } = await supabase.from('salas').update(payload).eq('id', editandoSalaId)
        if (error) throw error
      } else {
        const { error } = await supabase.from('salas').insert({ ...payload, escola_id: perfil.escola_id })
        if (error) throw error
      }
      setModalSalaAberto(false)
      await carregar({ silencioso: true })
    } catch (e) {
      console.error(e)
      setErro('Não foi possível salvar a sala.')
    } finally {
      setSalvandoSala(false)
    }
  }

  async function confirmarExclusaoSala() {
    if (!salaParaExcluir) return
    setExcluindoSala(true)
    setErro('')
    try {
      const { error } = await supabase.from('salas').delete().eq('id', salaParaExcluir.id)
      if (error) throw error
      const eraAtual = salaSelecionada?.id === salaParaExcluir.id
      setSalaParaExcluir(null)
      if (eraAtual) voltarParaSalas()
      await carregar({ silencioso: true })
    } catch (e) {
      console.error(e)
      setErro('Não foi possível excluir a sala.')
    } finally {
      setExcluindoSala(false)
    }
  }

  // ---------- ALUNO EDIT & CONVITES ----------
  function abrirEdicaoAluno(a) {
    setAlunoEditando(a)
    setFormAluno({
      nome: a.nome || '',
      sala_id: a.sala_id || '',
      caracteristica_id: a.caracteristica_id || '',
    })
  }

  async function salvarAluno(e) {
    e.preventDefault()
    if (!alunoEditando) return
    setSalvandoAluno(true)
    setErro('')
    try {
      const { error } = await supabase
        .from('alunos')
        .update({
          nome: formAluno.nome.trim(),
          sala_id: formAluno.sala_id || null,
          caracteristica_id: formAluno.caracteristica_id || null,
        })
        .eq('id', alunoEditando.id)
      if (error) throw error
      setAlunoEditando(null)
      await carregar({ silencioso: true })
    } catch (e) {
      console.error(e)
      setErro('Não foi possível atualizar os dados do aluno.')
    } finally {
      setSalvandoAluno(false)
    }
  }

  async function cancelarConvite(id) {
    if (!confirm('Cancelar esse convite?')) return
    try {
      const { error } = await supabase.from('convites_aluno').delete().eq('id', id)
      if (error) throw error
      await carregar({ silencioso: true })
      recarregarLimite()
    } catch (e) {
      console.error(e)
      setErro('Não foi possível cancelar o convite.')
    }
  }

  // ---------- GESTÃO DE TIMES (ALUNOS SEM TIME) ----------
  async function alocarEmTime(alunoId, timeId) {
    if (!timeId) return
    setAlocandoId(alunoId)
    setErro('')
    try {
      const { error } = await supabase.from('time_membros').insert({ time_id: timeId, aluno_id: alunoId })
      if (error) throw error
      await carregar({ silencioso: true })
    } catch (e) {
      console.error(e)
      setErro('Não foi possível adicionar o aluno ao time.')
    } finally {
      setAlocandoId(null)
    }
  }

  async function criarTimeEAlocar(e) {
    e.preventDefault()
    if (!modalNovoTime?.salaId || !nomeNovoTime.trim()) return
    setCriandoTime(true)
    setErro('')
    try {
      const { data: novoTime, error } = await supabase
        .from('times')
        .insert({ sala_id: modalNovoTime.salaId, nome: nomeNovoTime.trim(), pontos: 0 })
        .select('id')
        .single()
      if (error) throw error
      if (modalNovoTime.alunoInicialId && novoTime?.id) {
        const { error: eMembro } = await supabase
          .from('time_membros')
          .insert({ time_id: novoTime.id, aluno_id: modalNovoTime.alunoInicialId })
        if (eMembro) throw eMembro
      }
      setModalNovoTime(null)
      setNomeNovoTime('')
      await carregar({ silencioso: true })
    } catch (err) {
      console.error(err)
      setErro('Não foi possível criar o time.')
    } finally {
      setCriandoTime(false)
    }
  }

  function renderTabelaAlunos(lista) {
    if (lista.length === 0) {
      return (
        <div className="rounded-3xl border border-dashed border-azul/30 bg-card/40 p-12 text-center">
          <Users className="mx-auto text-azul/60" size={40} />
          <p className="mt-4 text-texto/70 max-w-md mx-auto leading-relaxed">
            {busca.trim()
              ? 'Nenhum aluno encontrado com essa busca.'
              : 'Nenhum aluno cadastrado ainda. Use a planilha nativa, importe CSV/XLSX ou convide pelo formulário.'}
          </p>
          {!busca.trim() && (
            <button
              type="button"
              onClick={() => setModalAddAlunos({ aberto: true, salaPadraoId: salaSelecionada?.id || '' })}
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-azul hover:bg-azul-puro text-white text-sm font-semibold transition shadow-lg shadow-azul/30"
            >
              <UserPlus size={16} /> Adicionar alunos
            </button>
          )}
        </div>
      )
    }

    return (
      <div className="rounded-2xl bg-card border overflow-hidden overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-texto/50 border-b">
              <th className="px-6 py-4 font-medium">Aluno</th>
              {!salaSelecionada && <th className="px-6 py-4 font-medium">Sala</th>}
              <th className="px-6 py-4 font-medium">Time</th>
              <th className="px-6 py-4 font-medium">Característica</th>
              <th className="px-6 py-4 font-medium text-right">Pontos</th>
              <th className="px-6 py-4 font-medium text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {lista.map((a) => (
              <tr
                key={a.id}
                onClick={() => setAlunoFicha(a)}
                className="border-b last:border-0 hover:bg-white/[0.03] transition cursor-pointer group"
              >
                <td className="px-6 py-4">
                  <div className="font-semibold text-white group-hover:text-azul transition">{a.nome}</div>
                  <div className="text-xs text-texto/45">Nível {a.nivel || 1}</div>
                </td>
                {!salaSelecionada && (
                  <td className="px-6 py-4 text-texto/70">
                    <div className="flex items-center gap-1.5">
                      <School size={13} className="text-texto/40" /> {a.salaNome}
                    </div>
                  </td>
                )}
                <td className="px-6 py-4 text-texto/70">
                  {a.time ? (
                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-white/85">
                      <UsersRound size={11} /> {a.time.nome}
                    </span>
                  ) : (
                    <span className="text-xs text-amber-400/80">Sem time</span>
                  )}
                </td>
                <td className="px-6 py-4">
                  {a.caracteristica ? (
                    <span
                      className="inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-full"
                      style={{
                        background: `${a.caracteristica.cor || '#2E5BFF'}22`,
                        color: a.caracteristica.cor || '#2E5BFF',
                      }}
                    >
                      {a.caracteristica.nome}
                    </span>
                  ) : (
                    <span className="text-texto/40 text-xs">—</span>
                  )}
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="inline-flex items-center gap-1.5 font-bold text-white">
                    <Trophy size={14} className="text-[#F5C451]" /> {a.pontos || 0}
                  </div>
                </td>
                <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => setAlunoFicha(a)}
                      title="Abrir ficha 360° do aluno"
                      className="p-2 rounded-lg text-texto/60 hover:text-azul hover:bg-azul/10 transition"
                    >
                      <Eye size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => abrirEdicaoAluno(a)}
                      title="Editar aluno / trocar sala"
                      className="p-2 rounded-lg text-texto/60 hover:text-white hover:bg-white/5 transition"
                    >
                      <Pencil size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {!salaSelecionada ? (
        <>
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-4xl font-bold text-white tracking-tight">Salas e Alunos</h1>
              <p className="mt-2 text-texto/60">
                Gerencie turmas, alunos, times e fichas individuais em um só lugar.
              </p>
              {limite != null && (
                <p className="mt-1.5 text-xs text-texto/50">
                  Uso do plano: <strong className="text-white">{usados ?? 0}</strong> de <strong className="text-white">{limite}</strong> alunos
                </p>
              )}
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={abrirNovaSala}
                className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/15 border border-azul/25 text-white text-sm font-semibold transition"
              >
                <Plus size={16} /> Nova sala
              </button>
              <button
                type="button"
                onClick={() => setModalAddAlunos({ aberto: true, salaPadraoId: '' })}
                className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-azul hover:bg-azul-puro text-white text-sm font-semibold transition shadow-lg shadow-azul/30"
              >
                <UserPlus size={16} /> Adicionar alunos
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="inline-flex rounded-xl bg-card border p-1 flex-wrap">
              <button
                type="button"
                onClick={() => setAba('salas')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
                  aba === 'salas' ? 'bg-azul text-white' : 'text-texto/60 hover:text-white'
                }`}
              >
                <School size={15} /> Salas ({salas.length})
              </button>
              <button
                type="button"
                onClick={() => setAba('alunos')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
                  aba === 'alunos' ? 'bg-azul text-white' : 'text-texto/60 hover:text-white'
                }`}
              >
                <Users size={15} /> Todos os alunos ({alunos.length})
              </button>
              <button
                type="button"
                onClick={() => setAba('sem_time')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
                  aba === 'sem_time' ? 'bg-azul text-white' : 'text-texto/60 hover:text-white'
                }`}
              >
                <UsersRound size={15} /> Sem time
                {alunosSemTime.length > 0 && (
                  <span className={`px-1.5 py-0.5 rounded-full text-[11px] ${aba === 'sem_time' ? 'bg-white/20 text-white' : 'bg-amber-400/15 text-amber-400'}`}>
                    {alunosSemTime.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {erro && <p className="text-sm text-red-400 bg-red-400/10 px-4 py-3 rounded-xl">{erro}</p>}

          {carregando ? (
            <div className="py-10 text-texto/50">Carregando salas e alunos…</div>
          ) : aba === 'salas' ? (
            <div className="space-y-4">
              {salas.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-azul/30 bg-card/40 p-12 text-center">
                  <School className="mx-auto text-azul/60" size={40} />
                  <p className="mt-4 text-texto/70 max-w-md mx-auto leading-relaxed">
                    Nenhuma sala cadastrada ainda. Crie a primeira sala para organizar seus alunos.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {salas.map((s) => (
                    <div
                      key={s.id}
                      onClick={() => abrirSala(s)}
                      className="rounded-2xl bg-card border p-5 transition hover:-translate-y-0.5 hover:border-azul/50 cursor-pointer group flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-white text-lg group-hover:text-azul transition truncate">
                            {s.nome}
                          </div>
                          {s.serie && <div className="text-texto/50 text-xs mt-0.5">{s.serie}</div>}
                          <span className="inline-block mt-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-azul/15 text-azul">
                            {s.etapa === 'fundamental_2' ? 'Fundamental 2' : 'Ensino Médio'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => abrirEdicaoSala(s)}
                            title="Editar sala"
                            className="p-1.5 rounded-lg text-texto/55 hover:text-white hover:bg-white/10 transition"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSalaParaExcluir(s)}
                            title="Excluir sala"
                            className="p-1.5 rounded-lg text-texto/55 hover:text-red-400 hover:bg-red-400/10 transition"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5 text-xs text-texto/70">
                        <div className="flex items-center gap-1.5">
                          <GraduationCap size={13} className="text-texto/40" /> {s.professorNome || 'Sem representante'}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm text-texto/75">
                          <Users size={14} className="text-azul" />
                          <strong className="text-white">{s.qtdAlunos}</strong> aluno{s.qtdAlunos === 1 ? '' : 's'}
                        </span>
                        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => setModalAddAlunos({ aberto: true, salaPadraoId: s.id })}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-azul/15 hover:bg-azul/25 text-azul text-xs font-semibold transition"
                          >
                            <UserPlus size={12} /> + Alunos
                          </button>
                          <button
                            type="button"
                            onClick={() => abrirSala(s)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/5 hover:bg-white/10 text-texto/80 hover:text-white text-xs font-medium transition"
                          >
                            Abrir <ChevronRight size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : aba === 'alunos' ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-texto/40" />
                  <input
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    placeholder="Buscar aluno pelo nome, sala ou característica…"
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white placeholder:text-texto/30 focus:outline-none focus:border-azul transition"
                  />
                </div>
                <select
                  value={filtroSala}
                  onChange={(e) => setFiltroSala(e.target.value)}
                  className="px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white focus:outline-none focus:border-azul transition"
                >
                  <option value="todas">Todas as salas</option>
                  <option value="sem_sala">Sem sala</option>
                  {salas.map((s) => (
                    <option key={s.id} value={s.id}>{s.nome}</option>
                  ))}
                </select>
              </div>

              {convitesPendentes.length > 0 && (
                <div className="rounded-2xl bg-[#F5C451]/10 border border-[#F5C451]/25 p-5">
                  <div className="flex items-center gap-2 text-[#F5C451] font-semibold text-sm">
                    <Clock size={15} /> {convitesPendentes.length} convite{convitesPendentes.length === 1 ? '' : 's'} aguardando primeiro login
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {convitesPendentes.slice(0, 14).map((c) => (
                      <span
                        key={c.id}
                        className="inline-flex items-center gap-1.5 text-xs text-texto/75 bg-white/5 pl-2.5 pr-1.5 py-1 rounded-full"
                      >
                        <Mail size={11} /> {c.nome} · {c.email} ({c.salaNome})
                        <button
                          type="button"
                          onClick={() => cancelarConvite(c.id)}
                          title="Cancelar convite"
                          className="p-0.5 rounded-full text-texto/40 hover:text-red-400 hover:bg-red-400/10 transition"
                        >
                          <X size={11} />
                        </button>
                      </span>
                    ))}
                    {convitesPendentes.length > 14 && (
                      <span className="text-xs text-texto/50 px-2.5 py-1">+{convitesPendentes.length - 14} mais</span>
                    )}
                  </div>
                </div>
              )}

              <p className="text-xs text-texto/50">
                Clique em qualquer aluno para abrir a <strong className="text-texto/80">Ficha 360°</strong> (boletim, frequência, entregas e observações).
              </p>

              {renderTabelaAlunos(alunosFiltrados)}
            </div>
          ) : (
            /* ABA: ALUNOS SEM TIME */
            <div className="space-y-4">
              {alunosSemTime.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-[#3FD08A]/30 bg-[#3FD08A]/5 p-12 text-center">
                  <UsersRound className="mx-auto text-[#3FD08A]" size={40} />
                  <p className="mt-4 text-white font-semibold">Todos os alunos já fazem parte de um time!</p>
                </div>
              ) : (
                <div className="rounded-2xl bg-card border overflow-hidden overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-texto/50 border-b">
                        <th className="px-6 py-4 font-medium">Aluno</th>
                        <th className="px-6 py-4 font-medium">Sala</th>
                        <th className="px-6 py-4 font-medium">Alocar em time da sala</th>
                      </tr>
                    </thead>
                    <tbody>
                      {alunosSemTime.map((a) => {
                        const timesDaSala = times.filter((t) => t.sala_id === a.sala_id)
                        return (
                          <tr key={a.id} className="border-b last:border-0 hover:bg-white/[0.02] transition">
                            <td className="px-6 py-4">
                              <button
                                type="button"
                                onClick={() => setAlunoFicha(a)}
                                className="font-semibold text-white hover:text-azul transition text-left"
                              >
                                {a.nome}
                              </button>
                            </td>
                            <td className="px-6 py-4 text-texto/70">{a.salaNome}</td>
                            <td className="px-6 py-4">
                              {!a.sala_id ? (
                                <button
                                  type="button"
                                  onClick={() => abrirEdicaoAluno(a)}
                                  className="text-xs text-azul hover:underline"
                                >
                                  Vincular a uma sala primeiro
                                </button>
                              ) : (
                                <div className="flex items-center gap-2 flex-wrap">
                                  {timesDaSala.length > 0 && (
                                    <select
                                      disabled={alocandoId === a.id}
                                      defaultValue=""
                                      onChange={(e) => alocarEmTime(a.id, e.target.value)}
                                      className="px-3 py-1.5 rounded-lg bg-bg-2 border border-azul/20 text-white text-xs focus:outline-none focus:border-azul"
                                    >
                                      <option value="" disabled>Escolher time…</option>
                                      {timesDaSala.map((t) => (
                                        <option key={t.id} value={t.id}>{t.nome}</option>
                                      ))}
                                    </select>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setModalNovoTime({ salaId: a.sala_id, alunoInicialId: a.id })
                                      setNomeNovoTime('')
                                    }}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-azul/15 hover:bg-azul/25 text-azul text-xs font-semibold transition"
                                  >
                                    <Plus size={12} /> Novo time
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        /* NÍVEL 2: DENTRO DE UMA SALA */
        <div className="space-y-5">
          <div className="flex items-center gap-2 text-sm text-texto/60">
            <button
              type="button"
              onClick={voltarParaSalas}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card border border-white/10 hover:text-white hover:border-azul/40 transition"
            >
              <ArrowLeft size={14} /> Salas
            </button>
            <ChevronRight size={14} className="text-texto/35" />
            <span className="text-white font-semibold">{salaSelecionada.nome}</span>
          </div>

          <div className="rounded-2xl bg-card border p-6 flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{salaSelecionada.nome}</h1>
                {salaSelecionada.serie && (
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/10 text-texto/80">
                    {salaSelecionada.serie}
                  </span>
                )}
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-azul/15 text-azul">
                  {salaSelecionada.etapa === 'fundamental_2' ? 'Fundamental 2' : 'Ensino Médio'}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-4 text-xs sm:text-sm text-texto/60 flex-wrap">
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap size={14} /> {salaSelecionada.professorNome || 'Sem representante'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users size={14} className="text-azul" />
                  <strong className="text-white">{alunosFiltrados.length}</strong> aluno{alunosFiltrados.length === 1 ? '' : 's'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => abrirEdicaoSala(salaSelecionada)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-medium text-white transition"
              >
                <Pencil size={15} /> Editar sala
              </button>
              <button
                type="button"
                onClick={() => setModalAddAlunos({ aberto: true, salaPadraoId: salaSelecionada.id })}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-azul hover:bg-azul-puro text-white text-sm font-semibold transition shadow-lg shadow-azul/30"
              >
                <UserPlus size={16} /> Adicionar alunos
              </button>
            </div>
          </div>

          <div className="relative max-w-sm">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-texto/40" />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder={`Buscar aluno em ${salaSelecionada.nome}…`}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-card border border-azul/15 text-white placeholder:text-texto/30 focus:outline-none focus:border-azul transition"
            />
          </div>

          {renderTabelaAlunos(alunosFiltrados)}
        </div>
      )}

      {/* MODAL ADICIONAR ALUNOS (PLANILHA NATIVA + CSV/XLSX + FORMULÁRIO) */}
      <DiretorAdicionarAlunosModal
        aberto={modalAddAlunos.aberto}
        salas={salas}
        salaPadraoId={modalAddAlunos.salaPadraoId}
        limite={limite}
        usados={usados}
        onFechar={() => setModalAddAlunos({ aberto: false, salaPadraoId: '' })}
        onConcluido={() => {
          carregar({ silencioso: true })
          recarregarLimite()
        }}
      />

      {/* MODAL FICHA 360° DO ALUNO */}
      <DiretorFichaAlunoModal
        aluno={alunoFicha}
        salas={salas}
        onFechar={() => setAlunoFicha(null)}
      />

      {/* MODAL CRIAR / EDITAR SALA */}
      {modalSalaAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => setModalSalaAberto(false)}>
          <div className="w-full max-w-md rounded-2xl bg-bg-2 border p-7" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">{editandoSalaId ? 'Editar sala' : 'Nova sala'}</h2>
              <button type="button" onClick={() => setModalSalaAberto(false)} className="text-texto/50 hover:text-white transition">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={salvarSala} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-texto/70 mb-1.5">Nome da sala</label>
                <input
                  required
                  value={formSala.nome}
                  onChange={(e) => setFormSala({ ...formSala, nome: e.target.value })}
                  placeholder="Ex: 2A"
                  className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white focus:outline-none focus:border-azul transition"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-texto/70 mb-1.5">Série</label>
                <input
                  value={formSala.serie}
                  onChange={(e) => setFormSala({ ...formSala, serie: e.target.value })}
                  placeholder="Ex: 2º Ano"
                  className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white focus:outline-none focus:border-azul transition"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-texto/70 mb-1.5">Etapa de ensino</label>
                <select
                  value={formSala.etapa}
                  onChange={(e) => setFormSala({ ...formSala, etapa: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white focus:outline-none focus:border-azul transition"
                >
                  <option value="ensino_medio">Ensino Médio (6 aulas/dia)</option>
                  <option value="fundamental_2">Fundamental 2 (5 aulas/dia)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-texto/70 mb-1.5">Professor representante (opcional)</label>
                <select
                  value={formSala.professor_id}
                  onChange={(e) => setFormSala({ ...formSala, professor_id: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white focus:outline-none focus:border-azul transition"
                >
                  <option value="">Sem representante</option>
                  {professores.map((p) => (
                    <option key={p.id} value={p.id}>{p.nome}</option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={salvandoSala}
                className="w-full mt-2 py-3 rounded-full bg-azul hover:bg-azul-puro text-white font-semibold transition shadow-lg shadow-azul/40 disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {salvandoSala && <Loader2 size={18} className="animate-spin" />}
                {salvandoSala ? 'Salvando…' : editandoSalaId ? 'Salvar alterações' : 'Criar sala'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EXCLUIR SALA */}
      {salaParaExcluir && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => setSalaParaExcluir(null)}>
          <div className="w-full max-w-md rounded-2xl bg-bg-2 border border-red-400/20 p-7" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              <div className="shrink-0 w-11 h-11 rounded-full bg-red-400/10 flex items-center justify-center">
                <AlertTriangle size={20} className="text-red-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Excluir sala "{salaParaExcluir.nome}"?</h2>
                <p className="mt-1 text-sm text-texto/60">
                  Os alunos não são apagados — eles apenas ficam sem sala vinculada.
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center gap-3">
              <button type="button" onClick={() => setSalaParaExcluir(null)} className="flex-1 py-2.5 rounded-full bg-white/5 hover:bg-white/10 text-white font-semibold transition">
                Cancelar
              </button>
              <button
                type="button"
                disabled={excluindoSala}
                onClick={confirmarExclusaoSala}
                className="flex-1 py-2.5 rounded-full bg-red-500 hover:bg-red-600 text-white font-semibold transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {excluindoSala && <Loader2 size={16} className="animate-spin" />}
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDITAR ALUNO */}
      {alunoEditando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => setAlunoEditando(null)}>
          <div className="w-full max-w-md rounded-2xl bg-bg-2 border p-7" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">Editar aluno</h2>
              <button type="button" onClick={() => setAlunoEditando(null)} className="text-texto/50 hover:text-white transition">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={salvarAluno} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-texto/70 mb-1.5">Nome</label>
                <input
                  required
                  value={formAluno.nome}
                  onChange={(e) => setFormAluno({ ...formAluno, nome: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white focus:outline-none focus:border-azul transition"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-texto/70 mb-1.5">Sala</label>
                <select
                  value={formAluno.sala_id}
                  onChange={(e) => setFormAluno({ ...formAluno, sala_id: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white focus:outline-none focus:border-azul transition"
                >
                  <option value="">Sem sala</option>
                  {salas.map((s) => (
                    <option key={s.id} value={s.id}>{s.nome}{s.serie ? ` (${s.serie})` : ''}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-texto/70 mb-1.5">Característica Slark</label>
                <select
                  value={formAluno.caracteristica_id}
                  onChange={(e) => setFormAluno({ ...formAluno, caracteristica_id: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white focus:outline-none focus:border-azul transition"
                >
                  <option value="">Nenhuma ainda</option>
                  {caracteristicas.map((c) => (
                    <option key={c.id} value={c.id}>{c.nome}</option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={salvandoAluno}
                className="w-full mt-2 py-3 rounded-full bg-azul hover:bg-azul-puro text-white font-semibold transition shadow-lg shadow-azul/40 disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {salvandoAluno && <Loader2 size={18} className="animate-spin" />}
                {salvandoAluno ? 'Salvando…' : 'Salvar alterações'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL NOVO TIME */}
      {modalNovoTime && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => setModalNovoTime(null)}>
          <div className="w-full max-w-sm rounded-2xl bg-bg-2 border p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white">Criar novo time</h2>
              <button type="button" onClick={() => setModalNovoTime(null)} className="text-texto/50 hover:text-white transition">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={criarTimeEAlocar} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-texto/70 mb-1.5">Nome do time</label>
                <input
                  required
                  autoFocus
                  value={nomeNovoTime}
                  onChange={(e) => setNomeNovoTime(e.target.value)}
                  placeholder="Ex: Equipe Orion"
                  className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white focus:outline-none focus:border-azul transition"
                />
              </div>
              <button
                type="submit"
                disabled={criandoTime}
                className="w-full py-2.5 rounded-full bg-azul hover:bg-azul-puro text-white font-semibold transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {criandoTime && <Loader2 size={16} className="animate-spin" />}
                Criar e adicionar aluno
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
