import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import {
  PRECO_POR_ALUNO,
  parseLimiteAlunos,
  calcularValorMensalPlano,
  formatarMoedaBRL,
} from '../../lib/planoPreco'
import AdminAdicionarAlunosModal from '../../components/admin/AdminAdicionarAlunosModal'
import {
  Building2,
  Plus,
  X,
  Loader2,
  Users,
  Pencil,
  MapPin,
  Trash2,
  AlertTriangle,
  Search,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  Check,
  School,
  ArrowLeft,
  Trophy,
  UserPlus,
  GraduationCap,
  FolderOpen,
} from 'lucide-react'

const POR_PAGINA = 10

const ESTADOS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB',
  'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
]

const STATUS_ASSINATURA = [
  { valor: 'ativa', rotulo: 'Ativa', cor: '#3FD08A' },
  { valor: 'inadimplente', rotulo: 'Inadimplente', cor: '#FF6B6B' },
  { valor: 'inativa', rotulo: 'Inativa', cor: '#8892B0' },
]

function badgeStatus(status) {
  const s = STATUS_ASSINATURA.find((x) => x.valor === status) || STATUS_ASSINATURA[0]
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
      style={{ background: `${s.cor}22`, color: s.cor }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.cor }} />
      {s.rotulo}
    </span>
  )
}

const FORM_ESCOLA_VAZIO = {
  nome: '',
  cidade: '',
  estado: 'SP',
  responsavel_nome: '',
  responsavel_email: '',
  responsavel_telefone: '',
  status: 'ativa',
  plano: 'base',
  escola_farol: false,
  qtd_alunos_contratada: '',
}

const ATALHOS_LIMITE_ALUNOS = [50, 100, 250, 500, 1000]

const FORM_SALA_VAZIO = {
  nome: '',
  serie: '',
  professor_id: '',
}

export default function AdminEscolas() {
  const [searchParams, setSearchParams] = useSearchParams()

  // Dados globais
  const [escolas, setEscolas] = useState([])
  const [salas, setSalas] = useState([])
  const [alunos, setAlunos] = useState([])
  const [professores, setProfessores] = useState([])
  const [caracteristicas, setCaracteristicas] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  // Navegação hierárquica (Escolas -> Escola -> Sala)
  const escolaSelecionadaId = searchParams.get('escola') || ''
  const salaSelecionadaId = searchParams.get('sala') || ''
  const [abaEscola, setAbaEscola] = useState('salas') // 'salas' | 'alunos'

  // Filtros e paginação
  const [buscaEscolas, setBuscaEscolas] = useState('')
  const [paginaEscolas, setPaginaEscolas] = useState(1)
  const [buscaSalas, setBuscaSalas] = useState('')
  const [buscaAlunos, setBuscaAlunos] = useState('')
  const [filtroSalaAlunos, setFiltroSalaAlunos] = useState('todas') // 'todas' | 'sem_sala' | salaId
  const [paginaAlunos, setPaginaAlunos] = useState(1)

  // Modal Escola
  const [modalEscolaAberto, setModalEscolaAberto] = useState(false)
  const [editandoEscolaId, setEditandoEscolaId] = useState(null)
  const [formEscola, setFormEscola] = useState(FORM_ESCOLA_VAZIO)
  const [salvandoEscola, setSalvandoEscola] = useState(false)
  const [escolaParaExcluir, setEscolaParaExcluir] = useState(null)
  const [confirmacaoNome, setConfirmacaoNome] = useState('')
  const [excluindoEscola, setExcluindoEscola] = useState(false)
  const [criandoAcessoId, setCriandoAcessoId] = useState(null)
  const [acessoCriado, setAcessoCriado] = useState(null)

  // Modal Sala
  const [modalSalaAberto, setModalSalaAberto] = useState(false)
  const [editandoSalaId, setEditandoSalaId] = useState(null)
  const [formSala, setFormSala] = useState(FORM_SALA_VAZIO)
  const [salvandoSala, setSalvandoSala] = useState(false)
  const [salaParaExcluir, setSalaParaExcluir] = useState(null)
  const [excluindoSala, setExcluindoSala] = useState(false)

  // Modal Adicionar Alunos (planilha nativa + CSV/XLSX + formulário)
  const [modalAddAlunos, setModalAddAlunos] = useState({ aberto: false, salaPadraoId: '' })

  // Modal Editar / Excluir Aluno
  const [alunoEditando, setAlunoEditando] = useState(null)
  const [formAluno, setFormAluno] = useState({ nome: '', sala_id: '', caracteristica_id: '' })
  const [salvandoAluno, setSalvandoAluno] = useState(false)
  const [alunoParaExcluir, setAlunoParaExcluir] = useState(null)
  const [excluindoAluno, setExcluindoAluno] = useState(false)

  // Modal rápido: alterar limite de alunos do plano
  const [escolaEditandoLimite, setEscolaEditandoLimite] = useState(null)
  const [valorLimiteRapido, setValorLimiteRapido] = useState('')
  const [salvandoLimite, setSalvandoLimite] = useState(false)

  async function carregar({ silencioso = false } = {}) {
    if (!silencioso) setCarregando(true)
    setErro('')
    try {
      const [
        { data: escolasData, error: e1 },
        { data: assinaturasData, error: e2 },
        { data: salasData, error: e3 },
        { data: alunosData, error: e4 },
        { data: profsData, error: e5 },
        { data: caracsData, error: e6 },
      ] = await Promise.all([
        supabase.from('escolas').select('*').order('criada_em', { ascending: false }),
        supabase
          .from('assinaturas')
          .select('id,escola_id,status,plano,preco_por_aluno,qtd_alunos_contratada,criada_em')
          .order('criada_em', { ascending: false })
          .order('id', { ascending: false }),
        supabase.from('salas').select('*').order('nome'),
        supabase.from('alunos').select('*').order('pontos', { ascending: false }),
        supabase.from('usuarios').select('id, nome, escola_id').eq('perfil', 'professor').order('nome'),
        supabase.from('caracteristicas').select('id, nome, cor').order('nome'),
      ])
      if (e1) throw e1
      if (e2) throw e2
      if (e3) throw e3
      if (e4) throw e4
      if (e5) throw e5
      if (e6) throw e6

      const contagemAlunosPorEscola = {}
      const contagemAlunosPorSala = {}
      for (const a of alunosData || []) {
        contagemAlunosPorEscola[a.escola_id] = (contagemAlunosPorEscola[a.escola_id] || 0) + 1
        if (a.sala_id) {
          contagemAlunosPorSala[a.sala_id] = (contagemAlunosPorSala[a.sala_id] || 0) + 1
        }
      }

      const contagemSalasPorEscola = {}
      for (const s of salasData || []) {
        contagemSalasPorEscola[s.escola_id] = (contagemSalasPorEscola[s.escola_id] || 0) + 1
      }

      const profPorId = Object.fromEntries((profsData || []).map((p) => [p.id, p]))
      const salaPorId = Object.fromEntries((salasData || []).map((s) => [s.id, s]))
      const caracPorId = Object.fromEntries((caracsData || []).map((c) => [c.id, c]))

      setEscolas(
        (escolasData || []).map((esc) => {
          const assinatura = (assinaturasData || []).find((a) => a.escola_id === esc.id) || null
          return {
            ...esc,
            assinatura,
            qtdAlunos: contagemAlunosPorEscola[esc.id] || 0,
            qtdSalas: contagemSalasPorEscola[esc.id] || 0,
          }
        }),
      )

      setSalas(
        (salasData || []).map((s) => ({
          ...s,
          professorNome: profPorId[s.professor_id]?.nome || null,
          qtdAlunos: contagemAlunosPorSala[s.id] || 0,
        })),
      )

      setAlunos(
        (alunosData || []).map((a) => ({
          ...a,
          salaNome: salaPorId[a.sala_id]?.nome || null,
          caracteristica: caracPorId[a.caracteristica_id] || null,
        })),
      )

      setProfessores(profsData || [])
      setCaracteristicas(caracsData || [])
    } catch (e) {
      console.error(e)
      setErro('Não foi possível carregar escolas, salas e alunos. Confira a conexão com o Supabase.')
    } finally {
      if (!silencioso) setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
  }, [])

  // Suporta ?editar=<escolaId> (vindo de Financeiro/Assinaturas)
  useEffect(() => {
    const escolaId = searchParams.get('editar')
    if (carregando || !escolaId) return
    const escola = escolas.find((item) => item.id === escolaId)
    if (!escola) return
    abrirEdicaoEscola(escola)
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        next.delete('editar')
        return next
      },
      { replace: true },
    )
  }, [carregando, escolas, searchParams, setSearchParams])

  const escolaSelecionada = useMemo(
    () => escolas.find((e) => e.id === escolaSelecionadaId) || null,
    [escolas, escolaSelecionadaId],
  )

  const salasDaEscola = useMemo(
    () => salas.filter((s) => s.escola_id === escolaSelecionada?.id),
    [salas, escolaSelecionada?.id],
  )

  const salaSelecionada = useMemo(
    () => salasDaEscola.find((s) => s.id === salaSelecionadaId) || null,
    [salasDaEscola, salaSelecionadaId],
  )

  const alunosDaEscola = useMemo(
    () => alunos.filter((a) => a.escola_id === escolaSelecionada?.id),
    [alunos, escolaSelecionada?.id],
  )

  const alunosSemSalaCount = useMemo(
    () => alunosDaEscola.filter((a) => !a.sala_id).length,
    [alunosDaEscola],
  )

  const professoresDaEscola = useMemo(
    () => professores.filter((p) => p.escola_id === escolaSelecionada?.id),
    [professores, escolaSelecionada?.id],
  )

  function navegarParaListaEscolas() {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.delete('escola')
      next.delete('sala')
      return next
    })
    setBuscaSalas('')
    setBuscaAlunos('')
    setFiltroSalaAlunos('todas')
    setPaginaAlunos(1)
  }

  function abrirEscola(esc) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set('escola', esc.id)
      next.delete('sala')
      return next
    })
    setAbaEscola('salas')
    setBuscaSalas('')
    setBuscaAlunos('')
    setFiltroSalaAlunos('todas')
    setPaginaAlunos(1)
  }

  function abrirSala(sala) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (escolaSelecionada) next.set('escola', escolaSelecionada.id)
      next.set('sala', sala.id)
      return next
    })
    setBuscaAlunos('')
    setPaginaAlunos(1)
  }

  function voltarParaEscola() {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.delete('sala')
      return next
    })
    setBuscaAlunos('')
    setPaginaAlunos(1)
  }

  // Filtros lista de escolas
  const escolasFiltradas = useMemo(() => {
    const termo = buscaEscolas.trim().toLowerCase()
    if (!termo) return escolas
    return escolas.filter(
      (esc) =>
        esc.nome.toLowerCase().includes(termo) ||
        (esc.cidade || '').toLowerCase().includes(termo) ||
        (esc.responsavel_nome || '').toLowerCase().includes(termo),
    )
  }, [escolas, buscaEscolas])

  const totalPaginasEscolas = Math.max(1, Math.ceil(escolasFiltradas.length / POR_PAGINA))
  const paginaAtualEscolas = Math.min(paginaEscolas, totalPaginasEscolas)
  const escolasDaPagina = escolasFiltradas.slice(
    (paginaAtualEscolas - 1) * POR_PAGINA,
    paginaAtualEscolas * POR_PAGINA,
  )

  // Filtros salas dentro da escola
  const salasFiltradas = useMemo(() => {
    const termo = buscaSalas.trim().toLowerCase()
    if (!termo) return salasDaEscola
    return salasDaEscola.filter(
      (s) =>
        s.nome.toLowerCase().includes(termo) ||
        (s.serie || '').toLowerCase().includes(termo) ||
        (s.professorNome || '').toLowerCase().includes(termo),
    )
  }, [salasDaEscola, buscaSalas])

  // Filtros alunos (dentro da sala ou na aba "Todos os alunos" da escola)
  const alunosFiltrados = useMemo(() => {
    const termo = buscaAlunos.trim().toLowerCase()
    return alunosDaEscola.filter((a) => {
      if (salaSelecionada) {
        if (a.sala_id !== salaSelecionada.id) return false
      } else if (filtroSalaAlunos === 'sem_sala') {
        if (a.sala_id) return false
      } else if (filtroSalaAlunos !== 'todas') {
        if (a.sala_id !== filtroSalaAlunos) return false
      }
      if (!termo) return true
      return (
        a.nome.toLowerCase().includes(termo) ||
        (a.salaNome || '').toLowerCase().includes(termo) ||
        (a.caracteristica?.nome || '').toLowerCase().includes(termo)
      )
    })
  }, [alunosDaEscola, salaSelecionada, filtroSalaAlunos, buscaAlunos])

  const totalPaginasAlunos = Math.max(1, Math.ceil(alunosFiltrados.length / POR_PAGINA))
  const paginaAtualAlunos = Math.min(paginaAlunos, totalPaginasAlunos)
  const alunosDaPagina = alunosFiltrados.slice(
    (paginaAtualAlunos - 1) * POR_PAGINA,
    paginaAtualAlunos * POR_PAGINA,
  )

  // ---------- CRUD ESCOLA ----------
  function abrirNovaEscola() {
    setEditandoEscolaId(null)
    setFormEscola(FORM_ESCOLA_VAZIO)
    setModalEscolaAberto(true)
  }

  function abrirEdicaoEscola(escola) {
    setEditandoEscolaId(escola.id)
    const limiteAtual = escola.assinatura?.qtd_alunos_contratada
    setFormEscola({
      nome: escola.nome || '',
      cidade: escola.cidade || '',
      estado: escola.estado || 'SP',
      responsavel_nome: escola.responsavel_nome || '',
      responsavel_email: escola.responsavel_email || '',
      responsavel_telefone: escola.responsavel_telefone || '',
      status:
        !escola.ativa || escola.assinatura?.status === 'cancelada'
          ? 'inativa'
          : escola.assinatura?.status === 'inadimplente'
            ? 'inadimplente'
            : 'ativa',
      plano: escola.assinatura?.plano === 'live' ? 'live' : 'base',
      escola_farol: Boolean(escola.escola_farol),
      qtd_alunos_contratada: limiteAtual == null ? '' : String(limiteAtual),
    })
    setModalEscolaAberto(true)
  }

  function abrirLimiteRapido(escola) {
    setEscolaEditandoLimite(escola)
    const limiteAtual = escola.assinatura?.qtd_alunos_contratada
    setValorLimiteRapido(limiteAtual == null ? '' : String(limiteAtual))
  }

  async function salvarLimiteRapido(e) {
    e.preventDefault()
    if (!escolaEditandoLimite) return
    setSalvandoLimite(true)
    setErro('')
    try {
      const limite = parseLimiteAlunos(valorLimiteRapido)
      if (escolaEditandoLimite.assinatura?.id) {
        const { error } = await supabase
          .from('assinaturas')
          .update({
            qtd_alunos_contratada: limite,
            preco_por_aluno: PRECO_POR_ALUNO,
          })
          .eq('id', escolaEditandoLimite.assinatura.id)
          .select('id')
          .single()
        if (error) throw error
      } else {
        const { error } = await supabase.from('assinaturas').insert({
          escola_id: escolaEditandoLimite.id,
          status: escolaEditandoLimite.ativa ? 'ativa' : 'cancelada',
          plano: 'base',
          qtd_alunos_contratada: limite,
          preco_por_aluno: PRECO_POR_ALUNO,
        })
        if (error) throw error
      }
      setEscolaEditandoLimite(null)
      await carregar({ silencioso: true })
    } catch (err) {
      console.error(err)
      setErro('Não foi possível atualizar o limite de alunos do plano.')
    } finally {
      setSalvandoLimite(false)
    }
  }

  async function salvarEscola(e) {
    e.preventDefault()
    setSalvandoEscola(true)
    setErro('')
    try {
      let escolaId = editandoEscolaId
      const emailNovo = formEscola.responsavel_email.trim().toLowerCase()

      let precisaCriarAcesso = false
      if (emailNovo) {
        const { data: usuarioExistente } = await supabase
          .from('usuarios')
          .select('id')
          .eq('email', emailNovo)
          .maybeSingle()
        precisaCriarAcesso = !usuarioExistente
      }

      if (editandoEscolaId) {
        const { error } = await supabase
          .from('escolas')
          .update({
            nome: formEscola.nome,
            ativa: formEscola.status !== 'inativa',
            escola_farol: formEscola.escola_farol,
            cidade: formEscola.cidade,
            estado: formEscola.estado,
            responsavel_nome: formEscola.responsavel_nome,
            responsavel_email: formEscola.responsavel_email,
            responsavel_telefone: formEscola.responsavel_telefone,
          })
          .eq('id', editandoEscolaId)
        if (error) throw error
      } else {
        const { data, error } = await supabase
          .from('escolas')
          .insert({
            nome: formEscola.nome,
            ativa: formEscola.status !== 'inativa',
            escola_farol: formEscola.escola_farol,
            cidade: formEscola.cidade,
            estado: formEscola.estado,
            responsavel_nome: formEscola.responsavel_nome,
            responsavel_email: formEscola.responsavel_email,
            responsavel_telefone: formEscola.responsavel_telefone,
          })
          .select()
          .single()
        if (error) throw error
        escolaId = data.id
      }

      const escolaAtual = escolas.find((x) => x.id === escolaId)
      const qtdContratada = parseLimiteAlunos(formEscola.qtd_alunos_contratada)
      if (escolaAtual?.assinatura) {
        const { error } = await supabase
          .from('assinaturas')
          .update({
            status: formEscola.status === 'inativa' ? 'cancelada' : formEscola.status,
            plano: formEscola.plano,
            qtd_alunos_contratada: qtdContratada,
            preco_por_aluno: PRECO_POR_ALUNO,
          })
          .eq('id', escolaAtual.assinatura.id)
          .select('id')
          .single()
        if (error) throw error
      } else {
        const { error } = await supabase.from('assinaturas').insert({
          escola_id: escolaId,
          status: formEscola.status === 'inativa' ? 'cancelada' : formEscola.status,
          plano: formEscola.plano,
          qtd_alunos_contratada: qtdContratada,
          preco_por_aluno: PRECO_POR_ALUNO,
        })
        if (error) throw error
      }

      if (precisaCriarAcesso) {
        const { data: dataAcesso, error: erroAcesso } = await supabase.functions.invoke('admin-usuarios', {
          body: {
            acao: 'criar',
            nome: formEscola.responsavel_nome || formEscola.nome,
            email: emailNovo,
            funcao: 'diretor',
            escola_id: escolaId,
          },
        })
        if (!erroAcesso && !dataAcesso?.error) {
          setAcessoCriado({
            nome: formEscola.responsavel_nome,
            email: emailNovo,
            escolaNome: formEscola.nome,
          })
        } else {
          console.warn('Não foi possível criar o acesso automático do responsável:', erroAcesso || dataAcesso?.error)
        }
      }

      setModalEscolaAberto(false)
      await carregar({ silencioso: true })
    } catch (e) {
      console.error(e)
      setErro('Não foi possível salvar a escola. Confira os campos e tente de novo.')
    } finally {
      setSalvandoEscola(false)
    }
  }

  async function criarAcessoDiretor(esc) {
    if (!esc.responsavel_email) return
    setCriandoAcessoId(esc.id)
    setErro('')
    try {
      const { data, error } = await supabase.functions.invoke('admin-usuarios', {
        body: {
          acao: 'criar',
          nome: esc.responsavel_nome || esc.nome,
          email: esc.responsavel_email.trim().toLowerCase(),
          funcao: 'diretor',
          escola_id: esc.id,
        },
      })
      if (error) throw error
      if (data?.error) throw new Error(data.error)
      setAcessoCriado({
        nome: esc.responsavel_nome,
        email: esc.responsavel_email.trim().toLowerCase(),
        escolaNome: esc.nome,
      })
    } catch (e) {
      console.error(e)
      setErro(e.message || 'Não foi possível criar o acesso do responsável.')
    } finally {
      setCriandoAcessoId(null)
    }
  }

  function abrirExclusaoEscola(escola) {
    setEscolaParaExcluir(escola)
    setConfirmacaoNome('')
  }

  async function confirmarExclusaoEscola() {
    if (!escolaParaExcluir) return
    setExcluindoEscola(true)
    setErro('')
    try {
      const { error } = await supabase.from('escolas').delete().eq('id', escolaParaExcluir.id)
      if (error) throw error
      const eraAtual = escolaSelecionada?.id === escolaParaExcluir.id
      setEscolaParaExcluir(null)
      setConfirmacaoNome('')
      if (eraAtual) navegarParaListaEscolas()
      await carregar({ silencioso: true })
    } catch (e) {
      console.error(e)
      setErro('Não foi possível excluir a escola. Tente novamente.')
    } finally {
      setExcluindoEscola(false)
    }
  }

  // ---------- CRUD SALA ----------
  function abrirNovaSala() {
    setEditandoSalaId(null)
    setFormSala(FORM_SALA_VAZIO)
    setModalSalaAberto(true)
  }

  function abrirEdicaoSala(sala) {
    setEditandoSalaId(sala.id)
    setFormSala({
      nome: sala.nome || '',
      serie: sala.serie || '',
      professor_id: sala.professor_id || '',
    })
    setModalSalaAberto(true)
  }

  async function salvarSala(e) {
    e.preventDefault()
    if (!escolaSelecionada) return
    setSalvandoSala(true)
    setErro('')
    try {
      const payload = {
        nome: formSala.nome.trim(),
        serie: formSala.serie.trim() || null,
        escola_id: escolaSelecionada.id,
        professor_id: formSala.professor_id || null,
      }
      if (editandoSalaId) {
        const { error } = await supabase.from('salas').update(payload).eq('id', editandoSalaId)
        if (error) throw error
      } else {
        const { error } = await supabase.from('salas').insert(payload)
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
      if (eraAtual) voltarParaEscola()
      await carregar({ silencioso: true })
    } catch (e) {
      console.error(e)
      setErro('Não foi possível excluir a sala.')
    } finally {
      setExcluindoSala(false)
    }
  }

  // ---------- CRUD ALUNO (Editar / Excluir) ----------
  function abrirEdicaoAluno(a) {
    setAlunoEditando(a)
    setFormAluno({
      nome: a.nome || '',
      sala_id: a.sala_id || '',
      caracteristica_id: a.caracteristica_id || '',
    })
  }

  async function salvarEdicaoAluno(e) {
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
      setErro('Não foi possível atualizar o aluno.')
    } finally {
      setSalvandoAluno(false)
    }
  }

  async function confirmarExclusaoAluno() {
    if (!alunoParaExcluir) return
    setExcluindoAluno(true)
    setErro('')
    try {
      const { data, error } = await supabase.functions.invoke('admin-usuarios', {
        body: { acao: 'excluir_pessoa', tipo: 'aluno', aluno_id: alunoParaExcluir.id },
      })
      if (error) throw error
      if (data?.error) throw new Error(data.error)
      setAlunoParaExcluir(null)
      await carregar({ silencioso: true })
    } catch (e) {
      console.error(e)
      setErro(e.message || 'Não foi possível excluir o aluno.')
    } finally {
      setExcluindoAluno(false)
    }
  }

  function renderTabelaAlunos(lista) {
    if (lista.length === 0) {
      return (
        <div className="rounded-3xl border border-dashed border-azul/30 bg-card/40 p-10 text-center">
          <Users className="mx-auto text-azul/60" size={38} />
          <p className="mt-4 text-texto/70 max-w-md mx-auto leading-relaxed">
            {buscaAlunos.trim()
              ? 'Nenhum aluno encontrado com essa busca.'
              : salaSelecionada
                ? `Nenhum aluno cadastrado na sala "${salaSelecionada.nome}" ainda.`
                : 'Nenhum aluno cadastrado nesta escola ainda.'}
          </p>
          {!buscaAlunos.trim() && (
            <button
              type="button"
              onClick={() =>
                setModalAddAlunos({ aberto: true, salaPadraoId: salaSelecionada?.id || '' })
              }
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-azul hover:bg-azul-puro text-white text-sm font-semibold transition shadow-lg shadow-azul/30"
            >
              <UserPlus size={16} /> Adicionar alunos (planilha, CSV/XLSX ou formulário)
            </button>
          )}
        </div>
      )
    }

    return (
      <>
        <div className="rounded-2xl bg-card border overflow-hidden overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-texto/50 border-b">
                <th className="px-6 py-4 font-medium">Aluno</th>
                {!salaSelecionada && <th className="px-6 py-4 font-medium">Sala</th>}
                <th className="px-6 py-4 font-medium">Característica</th>
                <th className="px-6 py-4 font-medium">Nível</th>
                <th className="px-6 py-4 font-medium text-right">Pontos</th>
                <th className="px-6 py-4 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {alunosDaPagina.map((a) => (
                <tr key={a.id} className="border-b last:border-0 hover:bg-white/[0.02] transition">
                  <td className="px-6 py-4 font-semibold text-white">{a.nome}</td>
                  {!salaSelecionada && (
                    <td className="px-6 py-4 text-texto/70">
                      {a.salaNome || <span className="text-texto/40 text-xs">Sem sala</span>}
                    </td>
                  )}
                  <td className="px-6 py-4">
                    {a.caracteristica ? (
                      <span
                        className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
                        style={{
                          background: `${a.caracteristica.cor}22`,
                          color: a.caracteristica.cor,
                        }}
                      >
                        {a.caracteristica.nome}
                      </span>
                    ) : (
                      <span className="text-texto/40 text-xs">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-texto/70">Nível {a.nivel}</td>
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex items-center gap-1.5 font-bold text-white">
                      <Trophy size={14} className="text-[#F5C451]" /> {a.pontos}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => abrirEdicaoAluno(a)}
                        title="Editar aluno"
                        className="p-2 rounded-lg text-texto/60 hover:text-white hover:bg-white/5 transition"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setAlunoParaExcluir(a)}
                        title="Excluir aluno"
                        className="p-2 rounded-lg text-texto/60 hover:text-red-400 hover:bg-red-400/10 transition"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPaginasAlunos > 1 && (
          <div className="mt-4 flex items-center justify-center gap-3 text-sm text-texto/60">
            <button
              type="button"
              onClick={() => setPaginaAlunos((p) => Math.max(1, p - 1))}
              disabled={paginaAtualAlunos === 1}
              className="p-1.5 rounded-lg hover:bg-white/5 disabled:opacity-30 disabled:pointer-events-none transition"
            >
              <ChevronLeft size={16} />
            </button>
            Página {paginaAtualAlunos} de {totalPaginasAlunos}
            <button
              type="button"
              onClick={() => setPaginaAlunos((p) => Math.min(totalPaginasAlunos, p + 1))}
              disabled={paginaAtualAlunos === totalPaginasAlunos}
              className="p-1.5 rounded-lg hover:bg-white/5 disabled:opacity-30 disabled:pointer-events-none transition"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </>
    )
  }

  const statusEscolaAtual = escolaSelecionada
    ? !escolaSelecionada.ativa || escolaSelecionada.assinatura?.status === 'cancelada'
      ? 'inativa'
      : escolaSelecionada.assinatura?.status === 'inadimplente'
        ? 'inadimplente'
        : 'ativa'
    : 'ativa'

  return (
    <div>
      {/* ========== NÍVEL 1: LISTA DE ESCOLAS ========== */}
      {!escolaSelecionada ? (
        <>
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-4xl font-bold text-white tracking-tight">Escolas</h1>
              <p className="mt-2 text-texto/60">
                Gerencie escolas, salas e alunos em um só lugar. Clique em uma escola para abrir suas salas.
              </p>
            </div>
            <button
              type="button"
              onClick={abrirNovaEscola}
              className="flex items-center gap-2 px-5 py-3 rounded-full bg-azul hover:bg-azul-puro text-white font-semibold transition shadow-lg shadow-azul/30"
            >
              <Plus size={18} /> Nova escola
            </button>
          </div>

          <div className="mt-6 relative max-w-sm">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-texto/40" />
            <input
              value={buscaEscolas}
              onChange={(e) => {
                setBuscaEscolas(e.target.value)
                setPaginaEscolas(1)
              }}
              placeholder="Buscar por escola, cidade ou responsável…"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-card border border-azul/15 text-white placeholder:text-texto/30 focus:outline-none focus:border-azul transition"
            />
          </div>

          {erro && (
            <p className="mt-6 text-sm text-red-400 bg-red-400/10 px-4 py-3 rounded-xl">{erro}</p>
          )}

          {acessoCriado && (
            <div className="mt-6 rounded-2xl bg-[#3FD08A]/10 border border-[#3FD08A]/25 p-5">
              <div className="flex items-center gap-2 text-[#3FD08A] font-semibold">
                <Check size={16} /> Acesso de diretor criado{acessoCriado.nome ? ` para ${acessoCriado.nome}` : ''}
              </div>
              <p className="mt-1.5 text-sm text-texto/70">
                Login: <span className="text-white">{acessoCriado.email}</span> · Senha provisória:{' '}
                <span className="text-white font-mono">Slark@2026</span>
              </p>
              <p className="mt-1 text-sm text-texto/70">
                Entra como diretor(a) de <span className="text-white font-semibold">{acessoCriado.escolaNome}</span>.
              </p>
              <p className="mt-1 text-xs text-texto/50">Peça pra pessoa trocar a senha em "Perfil" assim que acessar.</p>
              <button
                type="button"
                onClick={() => setAcessoCriado(null)}
                className="mt-3 text-xs text-texto/50 hover:text-white transition"
              >
                Ok, entendi
              </button>
            </div>
          )}

          {carregando ? (
            <div className="mt-10 text-texto/50">Carregando escolas…</div>
          ) : escolasFiltradas.length === 0 ? (
            <div className="mt-10 rounded-3xl border border-dashed border-azul/30 bg-card/40 p-12 text-center">
              <Building2 className="mx-auto text-azul/60" size={40} />
              <p className="mt-4 text-texto/70 max-w-md mx-auto leading-relaxed">
                {escolas.length === 0
                  ? 'Nenhuma escola cadastrada ainda. Clique em "Nova escola" para começar.'
                  : 'Nenhuma escola encontrada com essa busca.'}
              </p>
            </div>
          ) : (
            <>
              <div className="mt-8 rounded-2xl bg-card border overflow-hidden overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-texto/50 border-b">
                      <th className="px-6 py-4 font-medium">Escola</th>
                      <th className="px-6 py-4 font-medium">Responsável</th>
                      <th className="px-6 py-4 font-medium">Status e plano</th>
                      <th className="px-6 py-4 font-medium">Salas</th>
                      <th className="px-6 py-4 font-medium">Alunos</th>
                      <th className="px-6 py-4 font-medium text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {escolasDaPagina.map((esc) => (
                      <tr
                        key={esc.id}
                        onClick={() => abrirEscola(esc)}
                        className="border-b last:border-0 hover:bg-white/[0.03] transition cursor-pointer group"
                      >
                        <td className="px-6 py-4">
                          <div className="font-semibold text-white group-hover:text-azul transition flex items-center gap-2">
                            {esc.nome}
                            <ChevronRight size={14} className="text-texto/35 group-hover:text-azul group-hover:translate-x-0.5 transition" />
                          </div>
                          {(esc.cidade || esc.estado) && (
                            <div className="flex items-center gap-1 text-texto/50 text-xs mt-0.5">
                              <MapPin size={12} /> {[esc.cidade, esc.estado].filter(Boolean).join(' - ')}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-texto/70">
                          <div>{esc.responsavel_nome || '—'}</div>
                          <div className="text-xs text-texto/45">{esc.responsavel_email}</div>
                        </td>
                        <td className="px-6 py-4">
                          {badgeStatus(
                            !esc.ativa || esc.assinatura?.status === 'cancelada'
                              ? 'inativa'
                              : esc.assinatura?.status === 'inadimplente'
                                ? 'inadimplente'
                                : 'ativa',
                          )}
                          <div className="text-xs text-texto/60 mt-2">
                            {esc.assinatura?.plano === 'live' ? 'Slark Live' : 'Slark Base'}
                          </div>
                          {esc.escola_farol && (
                            <span className="inline-block mt-1 text-[10px] text-texto/60">Escola-Farol</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-texto/70">
                          <div className="flex items-center gap-1.5">
                            <School size={14} className="text-texto/40" />
                            {esc.qtdSalas}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-texto/70" onClick={(e) => e.stopPropagation()}>
                          {(() => {
                            const limite = esc.assinatura?.qtd_alunos_contratada
                            const atingido = limite != null && esc.qtdAlunos >= limite
                            const valorMensal = calcularValorMensalPlano(limite, PRECO_POR_ALUNO)
                            return (
                              <button
                                type="button"
                                onClick={() => abrirLimiteRapido(esc)}
                                title="Clique para alterar a quantidade de alunos do plano"
                                className="inline-flex flex-col items-start px-2.5 py-1 rounded-lg hover:bg-white/10 transition text-left"
                              >
                                <span className="inline-flex items-center gap-1.5">
                                  <Users size={14} className={atingido ? 'text-amber-400' : 'text-texto/40'} />
                                  <span className={atingido ? 'text-amber-400 font-semibold' : 'text-white font-medium'}>
                                    {esc.qtdAlunos}
                                  </span>
                                  <span className="text-texto/45 text-xs">
                                    / {limite != null ? limite : '∞'}
                                  </span>
                                </span>
                                {valorMensal != null && (
                                  <span className="text-[11px] font-medium text-[#3FD08A] mt-0.5">
                                    {formatarMoedaBRL(valorMensal)}/mês
                                  </span>
                                )}
                              </button>
                            )
                          })()}
                        </td>
                        <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => abrirEscola(esc)}
                              title="Abrir salas e alunos"
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-azul/15 hover:bg-azul/25 text-azul transition"
                            >
                              Salas
                            </button>
                            {esc.responsavel_email && (
                              <button
                                type="button"
                                onClick={() => criarAcessoDiretor(esc)}
                                disabled={criandoAcessoId === esc.id}
                                title="Criar login de diretor pra esse responsável"
                                className="p-2 rounded-lg text-texto/60 hover:text-azul hover:bg-azul/10 transition disabled:opacity-50 disabled:pointer-events-none"
                              >
                                {criandoAcessoId === esc.id ? (
                                  <Loader2 size={16} className="animate-spin" />
                                ) : (
                                  <KeyRound size={16} />
                                )}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => abrirEdicaoEscola(esc)}
                              title="Editar escola"
                              className="p-2 rounded-lg text-texto/60 hover:text-white hover:bg-white/5 transition"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => abrirExclusaoEscola(esc)}
                              title="Excluir escola"
                              className="p-2 rounded-lg text-texto/60 hover:text-red-400 hover:bg-red-400/10 transition"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {totalPaginasEscolas > 1 && (
                <div className="mt-4 flex items-center justify-center gap-3 text-sm text-texto/60">
                  <button
                    type="button"
                    onClick={() => setPaginaEscolas((p) => Math.max(1, p - 1))}
                    disabled={paginaAtualEscolas === 1}
                    className="p-1.5 rounded-lg hover:bg-white/5 disabled:opacity-30 disabled:pointer-events-none transition"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  Página {paginaAtualEscolas} de {totalPaginasEscolas}
                  <button
                    type="button"
                    onClick={() => setPaginaEscolas((p) => Math.min(totalPaginasEscolas, p + 1))}
                    disabled={paginaAtualEscolas === totalPaginasEscolas}
                    className="p-1.5 rounded-lg hover:bg-white/5 disabled:opacity-30 disabled:pointer-events-none transition"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </>
      ) : (
        /* ========== NÍVEL 2 E 3: ESCOLA SELECIONADA -> SALAS -> ALUNOS ========== */
        <div className="space-y-6">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-texto/60 flex-wrap">
            <button
              type="button"
              onClick={navegarParaListaEscolas}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card border border-white/10 hover:text-white hover:border-azul/40 transition"
            >
              <ArrowLeft size={14} /> Escolas
            </button>
            <ChevronRight size={14} className="text-texto/35" />
            {salaSelecionada ? (
              <>
                <button
                  type="button"
                  onClick={voltarParaEscola}
                  className="hover:text-white transition font-medium"
                >
                  {escolaSelecionada.nome}
                </button>
                <ChevronRight size={14} className="text-texto/35" />
                <span className="text-white font-semibold">{salaSelecionada.nome}</span>
              </>
            ) : (
              <span className="text-white font-semibold">{escolaSelecionada.nome}</span>
            )}
          </div>

          {erro && (
            <p className="text-sm text-red-400 bg-red-400/10 px-4 py-3 rounded-xl">{erro}</p>
          )}

          {/* Cabeçalho da Escola ou da Sala */}
          {!salaSelecionada ? (
            <div className="rounded-2xl bg-card border p-6 flex items-start justify-between gap-4 flex-wrap">
              <div className="min-w-0">
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                    {escolaSelecionada.nome}
                  </h1>
                  {badgeStatus(statusEscolaAtual)}
                  <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-white/5 text-texto/75 border border-white/10">
                    {escolaSelecionada.assinatura?.plano === 'live' ? 'Slark Live' : 'Slark Base'}
                  </span>
                  {escolaSelecionada.escola_farol && (
                    <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-azul/15 text-azul">
                      Escola-Farol
                    </span>
                  )}
                </div>
                <div className="mt-2.5 flex items-center gap-4 text-xs sm:text-sm text-texto/60 flex-wrap">
                  {(escolaSelecionada.cidade || escolaSelecionada.estado) && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={13} /> {[escolaSelecionada.cidade, escolaSelecionada.estado].filter(Boolean).join(' - ')}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <School size={14} className="text-azul" />
                    <strong className="text-white">{salasDaEscola.length}</strong> sala{salasDaEscola.length === 1 ? '' : 's'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 flex-wrap">
                    <Users size={14} className="text-azul" />
                    <strong className="text-white">{alunosDaEscola.length}</strong>
                    {escolaSelecionada.assinatura?.qtd_alunos_contratada != null ? (
                      <>
                        <span>/ {escolaSelecionada.assinatura.qtd_alunos_contratada}</span>
                        <span>aluno{alunosDaEscola.length === 1 ? '' : 's'}</span>
                        <span className="text-xs font-semibold text-[#3FD08A] bg-[#3FD08A]/10 border border-[#3FD08A]/20 px-2 py-0.5 rounded-full">
                          {formatarMoedaBRL(
                            calcularValorMensalPlano(
                              escolaSelecionada.assinatura.qtd_alunos_contratada,
                              PRECO_POR_ALUNO,
                            ),
                          )}/mês
                        </span>
                      </>
                    ) : (
                      <span>aluno{alunosDaEscola.length === 1 ? '' : 's'} (sem limite)</span>
                    )}
                    <button
                      type="button"
                      onClick={() => abrirLimiteRapido(escolaSelecionada)}
                      className="ml-1 text-xs font-semibold text-azul hover:text-white underline underline-offset-4 transition"
                    >
                      Alterar plano
                    </button>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => abrirEdicaoEscola(escolaSelecionada)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-medium text-white transition"
                >
                  <Pencil size={15} /> Editar escola
                </button>
                <button
                  type="button"
                  onClick={abrirNovaSala}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/15 border border-azul/25 text-sm font-semibold text-white transition"
                >
                  <Plus size={16} /> Nova sala
                </button>
                <button
                  type="button"
                  onClick={() => setModalAddAlunos({ aberto: true, salaPadraoId: '' })}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-azul hover:bg-azul-puro text-white text-sm font-semibold transition shadow-lg shadow-azul/30"
                >
                  <UserPlus size={16} /> Adicionar alunos
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-card border p-6 flex items-start justify-between gap-4 flex-wrap">
              <div className="min-w-0">
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="w-10 h-10 rounded-xl bg-azul/15 border border-azul/25 flex items-center justify-center text-azul shrink-0">
                    <School size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                        {salaSelecionada.nome}
                      </h1>
                      {salaSelecionada.serie && (
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/10 text-texto/80">
                          {salaSelecionada.serie}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-4 text-xs sm:text-sm text-texto/60 flex-wrap">
                      <span>{escolaSelecionada.nome}</span>
                      <span className="inline-flex items-center gap-1.5">
                        <GraduationCap size={14} className="text-texto/45" />
                        {salaSelecionada.professorNome || 'Sem professor representante'}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users size={14} className="text-azul" />
                        <strong className="text-white">{alunosFiltrados.length}</strong> aluno{alunosFiltrados.length === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>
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
                  onClick={() => setSalaParaExcluir(salaSelecionada)}
                  className="p-2.5 rounded-full bg-white/5 hover:bg-red-400/15 border border-white/10 text-texto/60 hover:text-red-400 transition"
                  title="Excluir sala"
                >
                  <Trash2 size={16} />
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
          )}

          {/* Conteúdo do nível 2 (Salas / Todos os alunos da escola) */}
          {!salaSelecionada ? (
            <div className="space-y-5">
              {/* Abas internas da escola */}
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="inline-flex rounded-xl bg-card border p-1">
                  <button
                    type="button"
                    onClick={() => setAbaEscola('salas')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
                      abaEscola === 'salas' ? 'bg-azul text-white' : 'text-texto/60 hover:text-white'
                    }`}
                  >
                    <School size={15} /> Salas ({salasDaEscola.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAbaEscola('alunos')
                      setPaginaAlunos(1)
                    }}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
                      abaEscola === 'alunos' ? 'bg-azul text-white' : 'text-texto/60 hover:text-white'
                    }`}
                  >
                    <Users size={15} /> Todos os alunos ({alunosDaEscola.length})
                  </button>
                </div>

                {abaEscola === 'salas' ? (
                  <div className="relative w-full sm:w-72">
                    <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-texto/40" />
                    <input
                      value={buscaSalas}
                      onChange={(e) => setBuscaSalas(e.target.value)}
                      placeholder="Buscar sala ou série…"
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-card border border-azul/15 text-white text-sm placeholder:text-texto/30 focus:outline-none focus:border-azul transition"
                    />
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 flex-wrap w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-64">
                      <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-texto/40" />
                      <input
                        value={buscaAlunos}
                        onChange={(e) => {
                          setBuscaAlunos(e.target.value)
                          setPaginaAlunos(1)
                        }}
                        placeholder="Buscar aluno…"
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-card border border-azul/15 text-white text-sm placeholder:text-texto/30 focus:outline-none focus:border-azul transition"
                      />
                    </div>
                    <select
                      value={filtroSalaAlunos}
                      onChange={(e) => {
                        setFiltroSalaAlunos(e.target.value)
                        setPaginaAlunos(1)
                      }}
                      className="px-3.5 py-2 rounded-xl bg-card border border-azul/15 text-white text-sm focus:outline-none focus:border-azul transition"
                    >
                      <option value="todas">Todas as salas</option>
                      <option value="sem_sala">Sem sala ({alunosSemSalaCount})</option>
                      {salasDaEscola.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nome}{s.serie ? ` · ${s.serie}` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {abaEscola === 'salas' ? (
                <div className="space-y-4">
                  {salasFiltradas.length === 0 ? (
                    <div className="rounded-3xl border border-dashed border-azul/30 bg-card/40 p-12 text-center">
                      <School className="mx-auto text-azul/60" size={40} />
                      <p className="mt-4 text-texto/70 max-w-md mx-auto leading-relaxed">
                        {salasDaEscola.length === 0
                          ? 'Essa escola ainda não tem nenhuma sala cadastrada. Crie a primeira sala para organizar os alunos.'
                          : 'Nenhuma sala encontrada com essa busca.'}
                      </p>
                      {salasDaEscola.length === 0 && (
                        <button
                          type="button"
                          onClick={abrirNovaSala}
                          className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-azul hover:bg-azul-puro text-white text-sm font-semibold transition shadow-lg shadow-azul/30"
                        >
                          <Plus size={16} /> Criar primeira sala
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {salasFiltradas.map((sala) => (
                        <div
                          key={sala.id}
                          onClick={() => abrirSala(sala)}
                          className="rounded-2xl bg-card border hover:border-azul/50 p-5 transition cursor-pointer group flex flex-col justify-between gap-4"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <h3 className="text-lg font-bold text-white group-hover:text-azul transition truncate">
                                    {sala.nome}
                                  </h3>
                                  {sala.serie && (
                                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white/10 text-texto/75 shrink-0">
                                      {sala.serie}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 text-xs text-texto/55 truncate">
                                  {sala.professorNome ? `Rep.: ${sala.professorNome}` : 'Sem representante'}
                                </p>
                              </div>
                              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                <button
                                  type="button"
                                  onClick={() => abrirEdicaoSala(sala)}
                                  title="Editar sala"
                                  className="p-1.5 rounded-lg text-texto/50 hover:text-white hover:bg-white/10 transition"
                                >
                                  <Pencil size={14} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSalaParaExcluir(sala)}
                                  title="Excluir sala"
                                  className="p-1.5 rounded-lg text-texto/50 hover:text-red-400 hover:bg-red-400/10 transition"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                          </div>

                          <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-sm text-texto/75">
                              <Users size={14} className="text-azul" />
                              <strong className="text-white">{sala.qtdAlunos}</strong> aluno{sala.qtdAlunos === 1 ? '' : 's'}
                            </span>

                            <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => setModalAddAlunos({ aberto: true, salaPadraoId: sala.id })}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-azul/15 hover:bg-azul/25 text-azul text-xs font-semibold transition"
                                title={`Adicionar alunos na sala ${sala.nome}`}
                              >
                                <UserPlus size={13} /> + Alunos
                              </button>
                              <button
                                type="button"
                                onClick={() => abrirSala(sala)}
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

                  {alunosSemSalaCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setFiltroSalaAlunos('sem_sala')
                        setAbaEscola('alunos')
                        setPaginaAlunos(1)
                      }}
                      className="w-full rounded-2xl bg-card/70 border border-dashed border-white/15 hover:border-azul/40 px-5 py-4 flex items-center justify-between gap-3 text-left transition"
                    >
                      <div className="flex items-center gap-3">
                        <FolderOpen size={18} className="text-amber-400 shrink-0" />
                        <div>
                          <div className="text-sm font-semibold text-white">
                            {alunosSemSalaCount} aluno{alunosSemSalaCount === 1 ? '' : 's'} sem sala vinculada
                          </div>
                          <div className="text-xs text-texto/55">
                            Clique para visualizar e vincular a uma sala da escola.
                          </div>
                        </div>
                      </div>
                      <ChevronRight size={16} className="text-texto/40" />
                    </button>
                  )}
                </div>
              ) : (
                renderTabelaAlunos(alunosFiltrados)
              )}
            </div>
          ) : (
            /* Conteúdo do nível 3 (Alunos da sala selecionada) */
            <div className="space-y-4">
              <div className="relative max-w-sm">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-texto/40" />
                <input
                  value={buscaAlunos}
                  onChange={(e) => {
                    setBuscaAlunos(e.target.value)
                    setPaginaAlunos(1)
                  }}
                  placeholder={`Buscar aluno em ${salaSelecionada.nome}…`}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-card border border-azul/15 text-white placeholder:text-texto/30 focus:outline-none focus:border-azul transition"
                />
              </div>

              {renderTabelaAlunos(alunosFiltrados)}
            </div>
          )}
        </div>
      )}

      {/* ========== MODAL: ADICIONAR ALUNOS (PLANILHA NATIVA + CSV/XLSX + FORMULÁRIO) ========== */}
      <AdminAdicionarAlunosModal
        aberto={modalAddAlunos.aberto}
        escola={escolaSelecionada}
        salas={salasDaEscola}
        caracteristicas={caracteristicas}
        salaPadraoId={modalAddAlunos.salaPadraoId}
        onFechar={() => setModalAddAlunos({ aberto: false, salaPadraoId: '' })}
        onConcluido={() => carregar({ silencioso: true })}
      />

      {/* ========== MODAL: CRIAR / EDITAR ESCOLA ========== */}
      {modalEscolaAberto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
          onClick={() => setModalEscolaAberto(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-bg-2 border p-7 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">
                {editandoEscolaId ? 'Editar escola' : 'Nova escola'}
              </h2>
              <button
                type="button"
                onClick={() => setModalEscolaAberto(false)}
                className="text-texto/50 hover:text-white transition"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={salvarEscola} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-texto/70 mb-1.5">Nome da escola</label>
                <input
                  required
                  value={formEscola.nome}
                  onChange={(e) => setFormEscola({ ...formEscola, nome: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white focus:outline-none focus:border-azul transition"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-texto/70 mb-1.5">Cidade</label>
                  <input
                    value={formEscola.cidade}
                    onChange={(e) => setFormEscola({ ...formEscola, cidade: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white focus:outline-none focus:border-azul transition"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-texto/70 mb-1.5">UF</label>
                  <select
                    value={formEscola.estado}
                    onChange={(e) => setFormEscola({ ...formEscola, estado: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-card border border-azul/15 text-white focus:outline-none focus:border-azul transition"
                  >
                    {ESTADOS.map((uf) => (
                      <option key={uf} value={uf}>{uf}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-texto/70 mb-1.5">Responsável</label>
                  <input
                    value={formEscola.responsavel_nome}
                    onChange={(e) => setFormEscola({ ...formEscola, responsavel_nome: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white focus:outline-none focus:border-azul transition"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-texto/70 mb-1.5">Telefone</label>
                  <input
                    value={formEscola.responsavel_telefone}
                    onChange={(e) => setFormEscola({ ...formEscola, responsavel_telefone: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white focus:outline-none focus:border-azul transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-texto/70 mb-1.5">E-mail do responsável</label>
                <input
                  type="email"
                  value={formEscola.responsavel_email}
                  onChange={(e) => setFormEscola({ ...formEscola, responsavel_email: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white focus:outline-none focus:border-azul transition"
                />
                <p className="mt-1.5 text-xs text-texto/45">
                  Ao salvar, esse e-mail já vira login de diretor (senha provisória Slark@2026). Se precisar recriar depois, use o botão <KeyRound size={11} className="inline -mt-0.5" /> na lista.
                </p>
              </div>

              <fieldset className="pt-4 border-t space-y-4">
                <legend className="text-sm font-semibold text-white/90 px-1">Acesso da escola</legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="escola-status" className="block text-sm font-medium text-texto/70 mb-1.5">
                      Status
                    </label>
                    <select
                      id="escola-status"
                      required
                      value={formEscola.status}
                      onChange={(event) => setFormEscola({ ...formEscola, status: event.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-card border border-azul/15 text-white"
                    >
                      {STATUS_ASSINATURA.map((item) => (
                        <option key={item.valor} value={item.valor}>{item.rotulo}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="escola-plano" className="block text-sm font-medium text-texto/70 mb-1.5">
                      Plano
                    </label>
                    <select
                      id="escola-plano"
                      required
                      value={formEscola.plano}
                      onChange={(event) => setFormEscola({ ...formEscola, plano: event.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-card border border-azul/15 text-white"
                    >
                      <option value="base">Slark Base</option>
                      <option value="live">Slark Live</option>
                    </select>
                  </div>
                </div>
                <label className="flex items-center gap-3 text-sm text-texto/70 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formEscola.escola_farol}
                    onChange={(event) => setFormEscola({ ...formEscola, escola_farol: event.target.checked })}
                    className="h-4 w-4 accent-azul"
                  />
                  Escola-Farol
                </label>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label htmlFor="escola-limite-alunos" className="block text-sm font-medium text-texto/70">
                      Limite de alunos do plano
                    </label>
                    {formEscola.qtd_alunos_contratada !== '' && (
                      <button
                        type="button"
                        onClick={() => setFormEscola({ ...formEscola, qtd_alunos_contratada: '' })}
                        className="text-xs text-texto/55 hover:text-white transition"
                      >
                        Deixar sem limite
                      </button>
                    )}
                  </div>
                  <input
                    id="escola-limite-alunos"
                    type="number"
                    min={0}
                    step={1}
                    value={formEscola.qtd_alunos_contratada}
                    onChange={(event) =>
                      setFormEscola({ ...formEscola, qtd_alunos_contratada: event.target.value })
                    }
                    placeholder="Sem limite (vazio)"
                    className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white placeholder:text-texto/35 focus:outline-none focus:border-azul transition"
                  />
                  <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                    {ATALHOS_LIMITE_ALUNOS.map((qtd) => (
                      <button
                        key={qtd}
                        type="button"
                        onClick={() => setFormEscola({ ...formEscola, qtd_alunos_contratada: String(qtd) })}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                          formEscola.qtd_alunos_contratada === String(qtd)
                            ? 'bg-azul text-white'
                            : 'bg-white/5 hover:bg-white/10 text-texto/70 hover:text-white'
                        }`}
                      >
                        {qtd}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setFormEscola({ ...formEscola, qtd_alunos_contratada: '' })}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                        formEscola.qtd_alunos_contratada === ''
                          ? 'bg-azul text-white'
                          : 'bg-white/5 hover:bg-white/10 text-texto/70 hover:text-white'
                      }`}
                    >
                      Sem limite
                    </button>
                  </div>
                  {(() => {
                    const qtdForm = parseLimiteAlunos(formEscola.qtd_alunos_contratada)
                    const valorMensalForm = calcularValorMensalPlano(qtdForm, PRECO_POR_ALUNO)
                    return valorMensalForm != null ? (
                      <div className="mt-3 rounded-xl bg-[#3FD08A]/10 border border-[#3FD08A]/25 px-4 py-3 flex items-center justify-between gap-3">
                        <div className="text-xs text-texto/75">
                          <div className="font-semibold text-white">Valor mensal do plano</div>
                          <div className="mt-0.5">
                            {qtdForm} aluno{qtdForm === 1 ? '' : 's'} × {formatarMoedaBRL(PRECO_POR_ALUNO)}
                          </div>
                        </div>
                        <div className="text-lg font-bold text-[#3FD08A] shrink-0">
                          {formatarMoedaBRL(valorMensalForm)}<span className="text-xs font-medium text-texto/60">/mês</span>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-texto/45">
                        Valor calculado automaticamente a {formatarMoedaBRL(PRECO_POR_ALUNO)} por aluno contratado.
                      </p>
                    )
                  })()}
                </div>
              </fieldset>

              <button
                type="submit"
                disabled={salvandoEscola}
                className="w-full mt-2 py-3 rounded-full bg-azul hover:bg-azul-puro text-white font-semibold transition shadow-lg shadow-azul/40 disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {salvandoEscola && <Loader2 size={18} className="animate-spin" />}
                {salvandoEscola ? 'Salvando…' : editandoEscolaId ? 'Salvar alterações' : 'Cadastrar escola'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========== MODAL: EXCLUIR ESCOLA ========== */}
      {escolaParaExcluir && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
          onClick={() => setEscolaParaExcluir(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-bg-2 border border-red-400/20 p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="shrink-0 w-11 h-11 rounded-full bg-red-400/10 flex items-center justify-center">
                <AlertTriangle size={20} className="text-red-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Excluir "{escolaParaExcluir.nome}"?</h2>
                <p className="mt-1 text-sm text-texto/60 leading-relaxed">
                  Essa ação é <span className="text-red-400 font-semibold">permanente</span> e não pode ser desfeita.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEscolaParaExcluir(null)}
                className="ml-auto text-texto/50 hover:text-white transition"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 rounded-xl bg-red-400/5 border border-red-400/15 p-4 text-sm text-texto/70 leading-relaxed">
              Serão excluídos junto com a escola:
              <ul className="mt-2 space-y-1 list-disc list-inside">
                <li>{escolaParaExcluir.qtdAlunos} aluno(s) e todo o histórico de pontuação, entregas e observações</li>
                <li>Todas as salas, times e trilhas da escola</li>
                <li>Assinatura e histórico de pagamentos</li>
                <li>Convites pendentes de alunos</li>
              </ul>
              <p className="mt-3 text-texto/50">
                Professores e o diretor vinculados perdem o acesso a esta escola, mas as contas deles não são apagadas.
              </p>
            </div>

            <div className="mt-5">
              <label className="block text-sm font-medium text-texto/70 mb-1.5">
                Para confirmar, digite <span className="text-white font-semibold">{escolaParaExcluir.nome}</span> abaixo:
              </label>
              <input
                autoFocus
                value={confirmacaoNome}
                onChange={(e) => setConfirmacaoNome(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-card border border-red-400/20 text-white focus:outline-none focus:border-red-400 transition"
              />
            </div>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setEscolaParaExcluir(null)}
                className="flex-1 py-2.5 rounded-full bg-white/5 hover:bg-white/10 text-white font-semibold transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={confirmacaoNome !== escolaParaExcluir.nome || excluindoEscola}
                onClick={confirmarExclusaoEscola}
                className="flex-1 py-2.5 rounded-full bg-red-500 hover:bg-red-600 text-white font-semibold transition disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2"
              >
                {excluindoEscola && <Loader2 size={16} className="animate-spin" />}
                {excluindoEscola ? 'Excluindo…' : 'Excluir permanentemente'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========== MODAL: CRIAR / EDITAR SALA ========== */}
      {modalSalaAberto && escolaSelecionada && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
          onClick={() => setModalSalaAberto(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-bg-2 border p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-white">
                  {editandoSalaId ? 'Editar sala' : 'Nova sala'}
                </h2>
                <p className="text-xs text-texto/55 mt-0.5">{escolaSelecionada.nome}</p>
              </div>
              <button
                type="button"
                onClick={() => setModalSalaAberto(false)}
                className="text-texto/50 hover:text-white transition"
              >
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
                  className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white placeholder:text-texto/30 focus:outline-none focus:border-azul transition"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-texto/70 mb-1.5">Série</label>
                <input
                  value={formSala.serie}
                  onChange={(e) => setFormSala({ ...formSala, serie: e.target.value })}
                  placeholder="Ex: 9º ano"
                  className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white placeholder:text-texto/30 focus:outline-none focus:border-azul transition"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-texto/70 mb-1.5">
                  Professor representante (opcional)
                </label>
                <select
                  value={formSala.professor_id}
                  onChange={(e) => setFormSala({ ...formSala, professor_id: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white focus:outline-none focus:border-azul transition"
                >
                  <option value="">Sem representante</option>
                  {professoresDaEscola.map((p) => (
                    <option key={p.id} value={p.id}>{p.nome}</option>
                  ))}
                </select>
                {professoresDaEscola.length === 0 && (
                  <p className="mt-1.5 text-xs text-texto/45">
                    Essa escola ainda não tem professores cadastrados.
                  </p>
                )}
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

      {/* ========== MODAL: EXCLUIR SALA ========== */}
      {salaParaExcluir && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
          onClick={() => setSalaParaExcluir(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-bg-2 border border-red-400/20 p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="shrink-0 w-11 h-11 rounded-full bg-red-400/10 flex items-center justify-center">
                <AlertTriangle size={20} className="text-red-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Excluir sala "{salaParaExcluir.nome}"?</h2>
                <p className="mt-1 text-sm text-texto/60 leading-relaxed">Essa ação é permanente.</p>
              </div>
            </div>

            <div className="mt-5 rounded-xl bg-red-400/5 border border-red-400/15 p-4 text-sm text-texto/70 leading-relaxed">
              São excluídas junto: atividades, entregas, gabaritos e times dessa sala.
              <p className="mt-2 text-texto/50">
                {salaParaExcluir.qtdAlunos > 0 &&
                  `${salaParaExcluir.qtdAlunos} aluno(s) ficam sem sala vinculada (não são excluídos). `}
                Trilhas e planos de aula ligados a ela ficam sem sala vinculada.
              </p>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSalaParaExcluir(null)}
                className="flex-1 py-2.5 rounded-full bg-white/5 hover:bg-white/10 text-white font-semibold transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarExclusaoSala}
                disabled={excluindoSala}
                className="flex-1 py-2.5 rounded-full bg-red-500 hover:bg-red-600 text-white font-semibold transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {excluindoSala && <Loader2 size={16} className="animate-spin" />}
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========== MODAL: EDITAR ALUNO ========== */}
      {alunoEditando && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
          onClick={() => setAlunoEditando(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-bg-2 border p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">Editar aluno</h2>
              <button
                type="button"
                onClick={() => setAlunoEditando(null)}
                className="text-texto/50 hover:text-white transition"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={salvarEdicaoAluno} className="space-y-4">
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
                  {salasDaEscola.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nome}{s.serie ? ` (${s.serie})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-texto/70 mb-1.5">Característica</label>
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

      {/* ========== MODAL RÁPIDO: ALTERAR LIMITE DE ALUNOS DO PLANO ========== */}
      {escolaEditandoLimite && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
          onClick={() => setEscolaEditandoLimite(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-bg-2 border p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold text-white">Limite de alunos do plano</h2>
                <p className="text-xs text-texto/55 mt-0.5">{escolaEditandoLimite.nome}</p>
              </div>
              <button
                type="button"
                onClick={() => setEscolaEditandoLimite(null)}
                className="text-texto/50 hover:text-white transition"
              >
                <X size={20} />
              </button>
            </div>

            <div className="rounded-xl bg-card/70 border border-white/10 px-4 py-3 text-sm text-texto/70 flex items-center justify-between">
              <span>Alunos cadastrados atualmente</span>
              <strong className="text-white">{escolaEditandoLimite.qtdAlunos}</strong>
            </div>

            <form onSubmit={salvarLimiteRapido} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-texto/70 mb-1.5">
                  Nova quantidade de alunos do plano
                </label>
                <input
                  autoFocus
                  type="number"
                  min={0}
                  step={1}
                  value={valorLimiteRapido}
                  onChange={(e) => setValorLimiteRapido(e.target.value)}
                  placeholder="Deixe vazio para sem limite"
                  className="w-full px-4 py-2.5 rounded-xl bg-card border border-azul/15 text-white placeholder:text-texto/35 focus:outline-none focus:border-azul transition"
                />
                <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                  {ATALHOS_LIMITE_ALUNOS.map((qtd) => (
                    <button
                      key={qtd}
                      type="button"
                      onClick={() => setValorLimiteRapido(String(qtd))}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                        valorLimiteRapido === String(qtd)
                          ? 'bg-azul text-white'
                          : 'bg-white/5 hover:bg-white/10 text-texto/70 hover:text-white'
                      }`}
                    >
                      {qtd}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setValorLimiteRapido('')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                      valorLimiteRapido === ''
                        ? 'bg-azul text-white'
                        : 'bg-white/5 hover:bg-white/10 text-texto/70 hover:text-white'
                    }`}
                  >
                    Sem limite
                  </button>
                </div>
              </div>

              {(() => {
                const limiteAnterior = escolaEditandoLimite.assinatura?.qtd_alunos_contratada ?? null
                const novoLimite = parseLimiteAlunos(valorLimiteRapido)
                const valorAnterior = calcularValorMensalPlano(limiteAnterior, PRECO_POR_ALUNO)
                const novoValor = calcularValorMensalPlano(novoLimite, PRECO_POR_ALUNO)
                return (
                  <div className="rounded-xl bg-[#3FD08A]/10 border border-[#3FD08A]/25 p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs text-texto/70">
                      <span>Cálculo ({formatarMoedaBRL(PRECO_POR_ALUNO)} / aluno)</span>
                      {valorAnterior != null && novoValor != null && valorAnterior !== novoValor && (
                        <span className="line-through text-texto/45">{formatarMoedaBRL(valorAnterior)}/mês</span>
                      )}
                    </div>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-sm text-texto/80">
                        {novoLimite != null
                          ? `${novoLimite} aluno${novoLimite === 1 ? '' : 's'} × ${formatarMoedaBRL(PRECO_POR_ALUNO)}`
                          : 'Sem limite fixo'}
                      </span>
                      <span className="text-xl font-bold text-[#3FD08A]">
                        {novoValor != null ? (
                          <>
                            {formatarMoedaBRL(novoValor)}
                            <span className="text-xs font-medium text-texto/60">/mês</span>
                          </>
                        ) : (
                          'Sob consulta'
                        )}
                      </span>
                    </div>
                    <p className="text-[11px] text-texto/55">
                      O novo valor e o novo limite aparecerão imediatamente para você e para a diretoria da escola.
                    </p>
                  </div>
                )
              })()}

              {valorLimiteRapido !== '' &&
                Number(valorLimiteRapido) < escolaEditandoLimite.qtdAlunos && (
                  <p className="text-xs text-amber-400 bg-amber-400/10 border border-amber-400/20 px-3.5 py-2.5 rounded-xl">
                    A escola já tem {escolaEditandoLimite.qtdAlunos} aluno(s). Nenhum aluno será excluído, mas novos convites da escola ficarão bloqueados até ficar abaixo do limite.
                  </p>
                )}

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setEscolaEditandoLimite(null)}
                  className="flex-1 py-2.5 rounded-full bg-white/5 hover:bg-white/10 text-white font-semibold transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoLimite}
                  className="flex-1 py-2.5 rounded-full bg-azul hover:bg-azul-puro text-white font-semibold transition shadow-lg shadow-azul/30 disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {salvandoLimite && <Loader2 size={16} className="animate-spin" />}
                  {salvandoLimite ? 'Salvando…' : 'Salvar limite'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========== MODAL: EXCLUIR ALUNO ========== */}
      {alunoParaExcluir && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
          onClick={() => setAlunoParaExcluir(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-bg-2 border border-red-400/20 p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="shrink-0 w-11 h-11 rounded-full bg-red-400/10 flex items-center justify-center">
                <AlertTriangle size={20} className="text-red-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Excluir "{alunoParaExcluir.nome}"?</h2>
                <p className="mt-1 text-sm text-texto/60 leading-relaxed">
                  O login e o histórico do aluno são apagados. Essa ação é permanente.
                </p>
              </div>
            </div>
            <div className="mt-5 rounded-xl bg-red-400/5 border border-red-400/15 p-4 text-sm text-texto/70 leading-relaxed">
              Junto com o aluno somem: pontuações, selos, observações, entregas e participação em times.
            </div>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setAlunoParaExcluir(null)}
                className="flex-1 py-2.5 rounded-full bg-white/5 hover:bg-white/10 text-white font-semibold transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarExclusaoAluno}
                disabled={excluindoAluno}
                className="flex-1 py-2.5 rounded-full bg-red-500 hover:bg-red-600 text-white font-semibold transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {excluindoAluno && <Loader2 size={16} className="animate-spin" />}
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
