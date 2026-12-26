// Regras puras do painel do diretor (sem Supabase), para serem testadas isoladamente.

const DIA_MS = 24 * 60 * 60 * 1000

function media(valores) {
  if (!valores.length) return null
  return valores.reduce((s, v) => s + Number(v || 0), 0) / valores.length
}

// Presenças só são gravadas para quem estava presente. As faltas são inferidas pelas
// datas em que a sala teve chamada.
export function calcularFrequencias(alunos = [], presencas = []) {
  const chamadasPorSala = new Map()
  const presentesPorAluno = new Map()
  for (const p of presencas) {
    if (!p?.sala_id || !p?.data) continue
    if (!chamadasPorSala.has(p.sala_id)) chamadasPorSala.set(p.sala_id, new Set())
    chamadasPorSala.get(p.sala_id).add(p.data)
    if (p.presente !== false && p.aluno_id) {
      if (!presentesPorAluno.has(p.aluno_id)) presentesPorAluno.set(p.aluno_id, new Set())
      presentesPorAluno.get(p.aluno_id).add(p.data)
    }
  }
  const resultado = {}
  for (const a of alunos) {
    const datasSala = [...(chamadasPorSala.get(a.sala_id) || [])].sort()
    const presentes = presentesPorAluno.get(a.id) || new Set()
    const presentesNaSala = datasSala.filter((d) => presentes.has(d)).length
    let faltasSeguidas = 0
    for (let i = datasSala.length - 1; i >= 0; i -= 1) {
      if (presentes.has(datasSala[i])) break
      faltasSeguidas += 1
    }
    resultado[a.id] = {
      chamadas: datasSala.length,
      presentes: presentesNaSala,
      faltas: datasSala.length - presentesNaSala,
      faltasSeguidas,
      taxa: datasSala.length ? presentesNaSala / datasSala.length : null,
    }
  }
  return resultado
}

export function calcularMediasAprendizado(avaliacoes = []) {
  const porAluno = new Map()
  for (const av of avaliacoes) {
    if (!av?.aluno_id || av.valor === null || av.valor === undefined) continue
    if (!porAluno.has(av.aluno_id)) porAluno.set(av.aluno_id, [])
    porAluno.get(av.aluno_id).push(av)
  }
  const resultado = {}
  for (const [alunoId, lista] of porAluno) {
    const ordenada = [...lista].sort((x, y) => String(x.data || '').localeCompare(String(y.data || '')))
    const valores = ordenada.map((x) => Number(x.valor))
    const recentes = valores.slice(-3)
    const anteriores = valores.slice(-6, -3)
    const mediaRecente = media(recentes)
    const mediaAnterior = media(anteriores)
    resultado[alunoId] = {
      quantidade: valores.length,
      media: Math.round(media(valores)),
      mediaRecente: mediaRecente === null ? null : Math.round(mediaRecente),
      queda: anteriores.length >= 2 && mediaRecente !== null && mediaAnterior !== null
        ? Math.round(mediaAnterior - mediaRecente)
        : 0,
    }
  }
  return resultado
}

export function calcularPendenciasEntrega({ alunos = [], atividades = [], entregas = [], agora = new Date() }) {
  const vencidasPorSala = new Map()
  for (const at of atividades) {
    if (!at?.sala_id || !at.prazo) continue
    if (new Date(at.prazo).getTime() >= agora.getTime()) continue
    if (!vencidasPorSala.has(at.sala_id)) vencidasPorSala.set(at.sala_id, [])
    vencidasPorSala.get(at.sala_id).push(at.id)
  }
  const entregues = new Set(
    entregas
      .filter((e) => ['entregue', 'corrigida'].includes(e.status) || e.entregue_em)
      .map((e) => `${e.atividade_id}:${e.aluno_id}`),
  )
  const resultado = {}
  for (const a of alunos) {
    const vencidas = vencidasPorSala.get(a.sala_id) || []
    resultado[a.id] = {
      vencidas: vencidas.length,
      pendentes: vencidas.filter((id) => !entregues.has(`${id}:${a.id}`)).length,
    }
  }
  return resultado
}

const PESO = { alta: 3, media: 1 }

export function calcularRadarAtencao({ alunos = [], presencas = [], avaliacoes = [], atividades = [], entregas = [], agora = new Date() }) {
  const freq = calcularFrequencias(alunos, presencas)
  const medias = calcularMediasAprendizado(avaliacoes)
  const pend = calcularPendenciasEntrega({ alunos, atividades, entregas, agora })

  return alunos
    .map((aluno) => {
      const motivos = []
      const f = freq[aluno.id]
      if (f && f.chamadas >= 4 && f.taxa !== null && f.taxa < 0.75) {
        motivos.push({
          tipo: 'frequencia',
          gravidade: f.taxa < 0.6 ? 'alta' : 'media',
          rotulo: `Frequência de ${Math.round(f.taxa * 100)}% (${f.faltas} falta${f.faltas === 1 ? '' : 's'})`,
        })
      }
      if (f && f.faltasSeguidas >= 3) {
        motivos.push({ tipo: 'faltas_seguidas', gravidade: 'alta', rotulo: `${f.faltasSeguidas} faltas seguidas` })
      }
      const m = medias[aluno.id]
      if (m && m.quantidade >= 2 && m.media < 50) {
        motivos.push({ tipo: 'media', gravidade: m.media < 40 ? 'alta' : 'media', rotulo: `Média de aprendizado em ${m.media}%` })
      }
      if (m && m.queda >= 20) {
        motivos.push({ tipo: 'queda', gravidade: 'media', rotulo: `Queda de ${m.queda} pontos nas últimas avaliações` })
      }
      const p = pend[aluno.id]
      if (p && p.pendentes >= 2) {
        motivos.push({
          tipo: 'entregas',
          gravidade: p.pendentes >= 4 ? 'alta' : 'media',
          rotulo: `${p.pendentes} atividade${p.pendentes === 1 ? '' : 's'} vencida${p.pendentes === 1 ? '' : 's'} sem entrega`,
        })
      }
      const pontuacao = motivos.reduce((s, x) => s + PESO[x.gravidade], 0)
      return {
        aluno,
        motivos,
        pontuacao,
        nivel: pontuacao >= 3 ? 'alta' : pontuacao > 0 ? 'media' : 'ok',
        frequencia: f || null,
        aprendizado: m || null,
        entregas: p || null,
      }
    })
    .filter((x) => x.motivos.length > 0)
    .sort((x, y) => y.pontuacao - x.pontuacao || x.aluno.nome.localeCompare(y.aluno.nome, 'pt-BR'))
}

export function calcularAlunosSemTime(alunos = [], membros = []) {
  const comTime = new Set(membros.map((m) => m.aluno_id))
  return alunos.filter((a) => !comTime.has(a.id))
}

export function resumirInadimplencia(cobrancas = [], statusDe = (c) => c.status) {
  const porSala = new Map()
  let total = 0
  let atrasadas = 0
  let valorAtrasado = 0
  for (const c of cobrancas) {
    const status = statusDe(c)
    const chave = c.salaNome || 'Sem sala'
    if (!porSala.has(chave)) porSala.set(chave, { sala: chave, total: 0, atrasadas: 0, valorAtrasado: 0 })
    const linha = porSala.get(chave)
    linha.total += 1
    total += 1
    if (status === 'atrasado') {
      linha.atrasadas += 1
      linha.valorAtrasado += Number(c.valor || 0)
      atrasadas += 1
      valorAtrasado += Number(c.valor || 0)
    }
  }
  const salas = [...porSala.values()]
    .map((l) => ({ ...l, taxa: l.total ? Math.round((l.atrasadas / l.total) * 100) : 0 }))
    .sort((a, b) => b.taxa - a.taxa || a.sala.localeCompare(b.sala, 'pt-BR'))
  return { total, atrasadas, valorAtrasado, taxa: total ? Math.round((atrasadas / total) * 100) : 0, salas }
}

export function resumirDocentes({ professores = [], presencas = [], atividades = [], entregas = [], trilhas = [], avaliacoes = [], agora = new Date() }) {
  const inicioMes = new Date(agora.getFullYear(), agora.getMonth(), 1).toISOString().slice(0, 10)
  const atividadePorId = new Map(atividades.map((a) => [a.id, a]))
  return professores.map((prof) => {
    const chamadas = new Set(
      presencas.filter((p) => p.professor_id === prof.id && p.data >= inicioMes).map((p) => `${p.sala_id}:${p.data}`),
    ).size
    const minhasAtividades = atividades.filter((a) => a.professor_id === prof.id)
    const pendentesCorrecao = entregas.filter((e) => {
      const at = atividadePorId.get(e.atividade_id)
      return at?.professor_id === prof.id && e.status === 'entregue' && (e.nota === null || e.nota === undefined)
    }).length
    const trilhasPublicadas = trilhas.filter((t) => t.professor_id === prof.id && t.status === 'publicado').length
    const datasLancamento = avaliacoes.filter((a) => a.professor_id === prof.id && a.data).map((a) => a.data).sort()
    const ultimoLancamento = datasLancamento.at(-1) || null
    const diasSemLancar = ultimoLancamento
      ? Math.floor((agora.getTime() - new Date(`${ultimoLancamento}T12:00:00`).getTime()) / DIA_MS)
      : null
    return {
      ...prof,
      chamadasMes: chamadas,
      atividades: minhasAtividades.length,
      pendentesCorrecao,
      trilhasPublicadas,
      ultimoLancamento,
      diasSemLancar,
      alerta: pendentesCorrecao >= 10 || (diasSemLancar !== null && diasSemLancar > 14),
    }
  })
}

export function vagasDoPlano(limite, usados) {
  if (limite === null || limite === undefined) return { limite: null, usados, restantes: null, percentual: null }
  const restantes = Math.max(0, limite - (usados || 0))
  return { limite, usados, restantes, percentual: limite > 0 ? Math.min(100, Math.round(((usados || 0) / limite) * 100)) : 100 }
}
