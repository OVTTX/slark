import * as XLSX from 'xlsx'
import { normalizarChave } from './adminAlunosPlanilha.js'
import { calcularFrequencias } from './painelDiretor.js'

function formatarDataIso(ano, mes, dia) {
  const a = String(ano).padStart(4, '0')
  const m = String(mes).padStart(2, '0')
  const d = String(dia).padStart(2, '0')
  const teste = new Date(`${a}-${m}-${d}T12:00:00Z`)
  if (Number.isNaN(teste.getTime())) return ''
  if (teste.getUTCFullYear() !== Number(ano) || teste.getUTCMonth() + 1 !== Number(mes) || teste.getUTCDate() !== Number(dia)) {
    return ''
  }
  return `${a}-${m}-${d}`
}

export function normalizarDataPlanilha(valor) {
  if (valor === null || valor === undefined || valor === '') return ''
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
    return valor.toISOString().slice(0, 10)
  }
  if (typeof valor === 'number' && Number.isFinite(valor) && valor > 20000 && valor < 90000) {
    // Número serial de data do Excel (epoch 1900, 25569 = 1970-01-01)
    const d = new Date(Math.round((valor - 25569) * 86400 * 1000))
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString().slice(0, 10)
    }
  }
  const texto = String(valor).trim()
  const iso = texto.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (iso) return formatarDataIso(iso[1], iso[2], iso[3])

  const br = texto.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/)
  if (br) {
    const ano = br[3].length === 2 ? `20${br[3]}` : br[3]
    return formatarDataIso(ano, br[2], br[1])
  }
  return ''
}

export function interpretarPresencaValor(valor) {
  if (typeof valor === 'boolean') return valor
  const norm = normalizarChave(valor)
  if (!norm) return null
  if (['sim', 's', 'p', 'presente', '1', 'true', 'ok', 'x', 'c'].includes(norm)) return true
  if (['nao', 'n', 'f', 'falta', 'ausente', '0', 'false', '-'].includes(norm)) return false
  return null
}

function encontrarValor(obj, candidatos) {
  const chaves = Object.keys(obj || {})
  for (const c of candidatos) {
    const k = chaves.find((chave) => normalizarChave(chave) === c)
    if (k !== undefined) return obj[k]
  }
  return ''
}

export function gerarPlanilhaPresencasXlsx({
  nomeArquivo = 'presencas-slark',
  alunos = [],
  salas = [],
  presencas = [],
}) {
  const salaPorId = Object.fromEntries(salas.map((s) => [s.id, s.nome]))
  const alunoPorId = Object.fromEntries(alunos.map((a) => [a.id, a]))

  const linhasDetalhes = [...presencas]
    .sort((a, b) => String(b.data).localeCompare(String(a.data)))
    .map((p) => ({
      data: p.data,
      sala: salaPorId[p.sala_id] || alunoPorId[p.aluno_id]?.salaNome || '',
      aluno: alunoPorId[p.aluno_id]?.nome || '',
      presente: p.presente === false ? 'Não' : 'Sim',
    }))

  const freqMap = calcularFrequencias(alunos, presencas)
  const linhasResumo = [...alunos]
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    .map((a) => {
      const f = freqMap[a.id] || { presentes: 0, faltas: 0, chamadas: 0, taxa: null }
      return {
        Aluno: a.nome,
        Sala: salaPorId[a.sala_id] || a.salaNome || 'Sem sala',
        Presenças: f.presentes,
        Faltas: f.faltas,
        'Total de chamadas': f.chamadas,
        'Frequência (%)': f.taxa != null ? Math.round(f.taxa * 100) : '—',
      }
    })

  const wb = XLSX.utils.book_new()
  const wsDetalhes = XLSX.utils.json_to_sheet(
    linhasDetalhes.length
      ? linhasDetalhes
      : [{ data: new Date().toISOString().slice(0, 10), sala: salas[0]?.nome || '2A', aluno: alunos[0]?.nome || 'Maria Silva', presente: 'Sim' }],
  )
  const wsResumo = XLSX.utils.json_to_sheet(
    linhasResumo.length ? linhasResumo : [{ Aviso: 'Nenhum aluno cadastrado' }],
  )
  XLSX.utils.book_append_sheet(wb, wsDetalhes, 'Presencas')
  XLSX.utils.book_append_sheet(wb, wsResumo, 'Resumo por aluno')
  XLSX.writeFile(wb, `${nomeArquivo.replace(/\.xlsx$/i, '')}.xlsx`)
}

export function gerarModeloPresencasXlsx({ alunos = [], salas = [], dataPadrao = new Date().toISOString().slice(0, 10) }) {
  const salaPorId = Object.fromEntries(salas.map((s) => [s.id, s.nome]))
  const linhas = alunos.length
    ? [...alunos]
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
        .map((a) => ({
          data: dataPadrao,
          sala: salaPorId[a.sala_id] || a.salaNome || '',
          aluno: a.nome,
          presente: 'Sim',
        }))
    : [
        { data: dataPadrao, sala: salas[0]?.nome || '2A', aluno: 'Maria Silva', presente: 'Sim' },
        { data: dataPadrao, sala: salas[0]?.nome || '2A', aluno: 'João Santos', presente: 'Não' },
      ]

  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.json_to_sheet(linhas)
  ws['!cols'] = [{ wch: 14 }, { wch: 14 }, { wch: 30 }, { wch: 12 }]
  const wsInst = XLSX.utils.aoa_to_sheet([
    ['Campo', 'Valores aceitos', 'Exemplo'],
    ['data', 'AAAA-MM-DD ou DD/MM/AAAA', dataPadrao],
    ['sala', 'Nome exato da sala na Slark', salas[0]?.nome || '2A'],
    ['aluno', 'Nome do aluno cadastrado', alunos[0]?.nome || 'Maria Silva'],
    ['presente', 'Sim / Não ou P / F', 'Sim'],
  ])
  wsInst['!cols'] = [{ wch: 14 }, { wch: 32 }, { wch: 24 }]
  XLSX.utils.book_append_sheet(wb, ws, 'Presencas')
  XLSX.utils.book_append_sheet(wb, wsInst, 'Instrucoes')
  XLSX.writeFile(wb, `modelo-presencas-${dataPadrao}.xlsx`)
}

export function parsePlanilhaPresencasRegistros(registros = [], { alunos = [], salas = [], salaPadraoId = '' } = {}) {
  const salaPorNome = new Map(salas.map((s) => [normalizarChave(s.nome), s]))
  const alunosPorChave = new Map()
  for (const a of alunos) {
    const chaveNome = normalizarChave(a.nome)
    if (!alunosPorChave.has(chaveNome)) alunosPorChave.set(chaveNome, [])
    alunosPorChave.get(chaveNome).push(a)
  }

  function resolverAluno(nomeTexto, salaTexto) {
    const candidatos = alunosPorChave.get(normalizarChave(nomeTexto)) || []
    if (candidatos.length === 0) return { aluno: null, sala: null, motivo: `Aluno "${nomeTexto}" não encontrado` }

    const salaInformada = salaTexto ? salaPorNome.get(normalizarChave(salaTexto)) : null
    if (salaTexto && !salaInformada) {
      return { aluno: null, sala: null, motivo: `Sala "${salaTexto}" não encontrada` }
    }

    const salaAlvoId = salaInformada?.id || salaPadraoId || ''
    if (salaAlvoId) {
      const daSala = candidatos.find((c) => c.sala_id === salaAlvoId)
      if (daSala) return { aluno: daSala, salaId: daSala.sala_id, motivo: '' }
    }
    if (candidatos.length === 1) {
      if (!candidatos[0].sala_id && !salaAlvoId) {
        return { aluno: null, salaId: '', motivo: `Aluno "${nomeTexto}" está sem sala vinculada` }
      }
      return { aluno: candidatos[0], salaId: candidatos[0].sala_id || salaAlvoId, motivo: '' }
    }
    return { aluno: null, salaId: '', motivo: `Mais de um aluno chamado "${nomeTexto}" — informe a coluna "sala"` }
  }

  const chavesPrimeira = Object.keys(registros[0] || {})
  const colunasDataMatriz = chavesPrimeira
    .map((k) => ({ chave: k, dataIso: normalizarDataPlanilha(k) }))
    .filter((x) => Boolean(x.dataIso))

  const temColunaData = chavesPrimeira.some((k) => ['data', 'dia', 'data da chamada'].includes(normalizarChave(k)))
  const ehMatriz = !temColunaData && colunasDataMatriz.length > 0

  const saida = []
  const vistos = new Set()

  if (ehMatriz) {
    registros.forEach((reg, idx) => {
      const nome = String(encontrarValor(reg, ['aluno', 'nome', 'nome do aluno', 'estudante']) || '').trim()
      const salaTexto = String(encontrarValor(reg, ['sala', 'turma']) || '').trim()
      if (!nome) return

      for (const col of colunasDataMatriz) {
        const bruto = reg[col.chave]
        if (bruto === '' || bruto === null || bruto === undefined) continue
        const presente = interpretarPresencaValor(bruto)
        const { aluno, salaId, motivo: motivoAluno } = resolverAluno(nome, salaTexto)
        let motivo = motivoAluno
        if (!motivo && presente === null) motivo = `Valor "${bruto}" inválido (use Sim/Não ou P/F)`
        const chaveUnica = aluno && salaId ? `${salaId}:${aluno.id}:${col.dataIso}` : ''
        if (!motivo && chaveUnica && vistos.has(chaveUnica)) motivo = 'Registro duplicado na planilha'
        if (!motivo && chaveUnica) vistos.add(chaveUnica)

        saida.push({
          linha: idx + 2,
          data: col.dataIso,
          alunoNome: aluno?.nome || nome,
          salaNome: salas.find((s) => s.id === salaId)?.nome || salaTexto || '—',
          aluno_id: aluno?.id || null,
          sala_id: salaId || null,
          presente: presente ?? true,
          valido: !motivo,
          motivo,
        })
      }
    })
    return saida
  }

  registros.forEach((reg, idx) => {
    const nome = String(encontrarValor(reg, ['aluno', 'nome', 'nome do aluno', 'estudante']) || '').trim()
    const salaTexto = String(encontrarValor(reg, ['sala', 'turma']) || '').trim()
    const dataRaw = encontrarValor(reg, ['data', 'dia', 'data da chamada'])
    const presRaw = encontrarValor(reg, ['presente', 'presenca', 'status', 'situacao', 'frequencia'])

    if (!nome && !dataRaw && !presRaw) return

    const dataIso = normalizarDataPlanilha(dataRaw)
    const presente = presRaw === '' ? true : interpretarPresencaValor(presRaw)
    const { aluno, salaId, motivo: motivoAluno } = nome
      ? resolverAluno(nome, salaTexto)
      : { aluno: null, salaId: '', motivo: 'Sem nome do aluno' }

    let motivo = motivoAluno
    if (!motivo && !dataIso) motivo = `Data "${dataRaw}" inválida (use AAAA-MM-DD ou DD/MM/AAAA)`
    if (!motivo && presente === null) motivo = `Valor "${presRaw}" inválido (use Sim/Não ou P/F)`

    const chaveUnica = aluno && salaId && dataIso ? `${salaId}:${aluno.id}:${dataIso}` : ''
    if (!motivo && chaveUnica && vistos.has(chaveUnica)) motivo = 'Registro duplicado na planilha'
    if (!motivo && chaveUnica) vistos.add(chaveUnica)

    saida.push({
      linha: idx + 2,
      data: dataIso || String(dataRaw || ''),
      alunoNome: aluno?.nome || nome || '(sem nome)',
      salaNome: salas.find((s) => s.id === salaId)?.nome || salaTexto || '—',
      aluno_id: aluno?.id || null,
      sala_id: salaId || null,
      presente: presente ?? true,
      valido: !motivo,
      motivo,
    })
  })

  return saida
}

export function parsePlanilhaPresencasBuffer(buffer, opcoes = {}) {
  const wb = XLSX.read(buffer, { type: 'array', cellDates: false })
  const primeiraAba = wb.Sheets[wb.SheetNames[0]]
  if (!primeiraAba) return []
  const registros = XLSX.utils.sheet_to_json(primeiraAba, { defval: '' })
  return parsePlanilhaPresencasRegistros(registros, opcoes)
}
