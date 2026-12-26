import * as XLSX from 'xlsx'

export const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function normalizarChave(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}

function encontrarValor(linha, candidatos) {
  const chaves = Object.keys(linha || {})
  for (const candidato of candidatos) {
    const achou = chaves.find((k) => normalizarChave(k) === candidato)
    if (achou !== undefined) return linha[achou]
  }
  return ''
}

let contadorId = 0
export function criarLinhaVazia(salaId = '', caracteristicaId = '') {
  contadorId += 1
  return {
    id: `row-${Date.now()}-${contadorId}`,
    nome: '',
    email: '',
    sala_id: salaId || '',
    salaTextoNaoEncontrado: '',
    caracteristica_id: caracteristicaId || '',
  }
}

export function resolverSalaId(textoSala, salas = [], salaPadraoId = '') {
  const limpo = String(textoSala ?? '').trim()
  if (!limpo) return { sala_id: salaPadraoId || '', naoEncontrada: '' }
  const chave = normalizarChave(limpo)
  if (['sem sala', 'sem turma', 'nenhuma', '-'].includes(chave)) {
    return { sala_id: '', naoEncontrada: '' }
  }
  const encontrada = salas.find(
    (s) =>
      s.id === limpo ||
      normalizarChave(s.nome) === chave ||
      (s.serie && normalizarChave(`${s.nome} ${s.serie}`) === chave),
  )
  if (encontrada) return { sala_id: encontrada.id, naoEncontrada: '' }
  return { sala_id: '', naoEncontrada: limpo }
}

export function resolverCaracteristicaId(textoCarac, caracteristicas = []) {
  const limpo = String(textoCarac ?? '').trim()
  if (!limpo) return ''
  const chave = normalizarChave(limpo)
  const encontrada = caracteristicas.find(
    (c) => c.id === limpo || normalizarChave(c.nome) === chave,
  )
  return encontrada ? encontrada.id : ''
}

export function mapearRegistrosParaLinhas(registros, { salas = [], caracteristicas = [], salaPadraoId = '' } = {}) {
  return (registros || []).map((reg) => {
    const nome = String(
      encontrarValor(reg, ['nome', 'aluno', 'nome do aluno', 'estudante', 'nome completo']) || '',
    ).trim()
    const email = String(
      encontrarValor(reg, ['email', 'e-mail', 'email do aluno', 'e-mail do aluno', 'correio']) || '',
    )
      .trim()
      .toLowerCase()
    const salaRaw = String(encontrarValor(reg, ['sala', 'turma', 'classe', 'serie']) || '').trim()
    const caracRaw = String(
      encontrarValor(reg, ['caracteristica', 'perfil', 'perfil slark', 'caracteristica slark']) || '',
    ).trim()

    const { sala_id, naoEncontrada } = resolverSalaId(salaRaw, salas, salaPadraoId)
    const caracteristica_id = resolverCaracteristicaId(caracRaw, caracteristicas)

    return {
      ...criarLinhaVazia(sala_id, caracteristica_id),
      nome,
      email,
      salaTextoNaoEncontrado: naoEncontrada,
    }
  }).filter((l) => l.nome || l.email || l.salaTextoNaoEncontrado)
}

function detectarDelimitadorCsv(texto) {
  const primeiraLinha = String(texto || '').split(/\r?\n/).find((l) => l.trim().length > 0) || ''
  const tabs = (primeiraLinha.match(/\t/g) || []).length
  const pontoVirgula = (primeiraLinha.match(/;/g) || []).length
  const virgula = (primeiraLinha.match(/,/g) || []).length
  if (tabs > 0 && tabs >= pontoVirgula && tabs >= virgula) return '\t'
  if (pontoVirgula > virgula) return ';'
  return ','
}

function splitLinhaDelimitada(linha, delim) {
  const resultado = []
  let atual = ''
  let emAspas = false
  for (let i = 0; i < linha.length; i += 1) {
    const ch = linha[i]
    if (ch === '"') {
      if (emAspas && linha[i + 1] === '"') {
        atual += '"'
        i += 1
      } else {
        emAspas = !emAspas
      }
    } else if (ch === delim && !emAspas) {
      resultado.push(atual.trim())
      atual = ''
    } else {
      atual += ch
    }
  }
  resultado.push(atual.trim())
  return resultado
}

function pareceCabecalho(celulas) {
  const normalizadas = celulas.map((c) => normalizarChave(c))
  const temNome = normalizadas.some((c) => ['nome', 'aluno', 'nome do aluno', 'estudante', 'nome completo'].includes(c))
  const temEmail = normalizadas.some((c) => ['email', 'e-mail', 'email do aluno', 'e-mail do aluno'].includes(c))
  return temNome || temEmail
}

export function parseCsvTexto(texto, opcoes = {}) {
  const limpo = String(texto || '').replace(/^\uFEFF/, '')
  const linhasRaw = limpo
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
  if (linhasRaw.length === 0) return []

  const delim = detectarDelimitadorCsv(limpo)
  const matriz = linhasRaw.map((l) => splitLinhaDelimitada(l, delim))
  if (matriz.length === 0) return []

  if (pareceCabecalho(matriz[0])) {
    const headers = matriz[0]
    const objetos = matriz.slice(1).map((cols) => {
      const obj = {}
      headers.forEach((h, idx) => {
        obj[h] = cols[idx] ?? ''
      })
      return obj
    })
    return mapearRegistrosParaLinhas(objetos, opcoes)
  }

  const objetos = matriz.map((cols) => ({
    nome: cols[0] ?? '',
    email: cols[1] ?? '',
    sala: cols[2] ?? '',
    caracteristica: cols[3] ?? '',
  }))
  return mapearRegistrosParaLinhas(objetos, opcoes)
}

export function parsePlanilhaBuffer(buffer, nomeArquivo = '', opcoes = {}) {
  const ehCsv = /\.csv$/i.test(nomeArquivo)
  if (ehCsv) {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)
    let texto = new TextDecoder('utf-8').decode(bytes)
    if (texto.includes('\uFFFD')) {
      texto = new TextDecoder('iso-8859-1').decode(bytes)
    }
    return parseCsvTexto(texto, opcoes)
  }

  const wb = XLSX.read(buffer, { type: 'array' })
  const primeiraAba = wb.Sheets[wb.SheetNames[0]]
  if (!primeiraAba) return []
  const registros = XLSX.utils.sheet_to_json(primeiraAba, { defval: '' })
  return mapearRegistrosParaLinhas(registros, opcoes)
}

export function parseTextoColado(texto, opcoes = {}) {
  return parseCsvTexto(texto, opcoes)
}

export function linhaEstaVazia(linha) {
  return !String(linha?.nome || '').trim() && !String(linha?.email || '').trim()
}

export function validarLinhasAlunos(linhas = [], emailsExistentes = new Set()) {
  const vistos = new Set()
  const existentes = new Set(
    Array.from(emailsExistentes || []).map((e) => String(e || '').trim().toLowerCase()).filter(Boolean),
  )

  const linhasValidadas = linhas.map((l) => {
    const nome = String(l.nome || '').trim()
    const email = String(l.email || '').trim().toLowerCase()
    const vazia = !nome && !email

    if (vazia) {
      return { ...l, nome, email, vazia: true, valido: false, motivo: '' }
    }

    let motivo = ''
    if (!nome) motivo = 'Informe o nome'
    else if (!email) motivo = 'Informe o e-mail'
    else if (!REGEX_EMAIL.test(email)) motivo = 'E-mail inválido'
    else if (vistos.has(email)) motivo = 'E-mail repetido na planilha'
    else if (existentes.has(email)) motivo = 'E-mail já cadastrado'
    else if (l.salaTextoNaoEncontrado && !l.sala_id) {
      motivo = `Sala "${l.salaTextoNaoEncontrado}" não encontrada — escolha na lista`
    }

    if (email && !vistos.has(email)) vistos.add(email)

    return { ...l, nome, email, vazia: false, valido: !motivo, motivo }
  })

  const preenchidas = linhasValidadas.filter((l) => !l.vazia)
  const prontos = preenchidas.filter((l) => l.valido)
  const comProblema = preenchidas.filter((l) => !l.valido)

  return { linhasValidadas, preenchidas, prontos, comProblema }
}

export function gerarCsvModelo(salaExemplo = '2A', caracteristicaExemplo = '') {
  const linhas = [
    ['nome', 'email', 'sala', 'caracteristica'],
    ['Maria Silva', 'maria.silva@escola.com', salaExemplo || '2A', caracteristicaExemplo || ''],
    ['João Santos', 'joao.santos@escola.com', salaExemplo || '2A', ''],
  ]
  return '\uFEFF' + linhas.map((r) => r.join(';')).join('\n')
}
