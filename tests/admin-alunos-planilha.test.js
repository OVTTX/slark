import test from 'node:test'
import assert from 'node:assert/strict'
import * as XLSX from 'xlsx'
import {
  criarLinhaVazia,
  gerarCsvModelo,
  parseCsvTexto,
  parsePlanilhaBuffer,
  parseTextoColado,
  validarLinhasAlunos,
} from '../src/lib/adminAlunosPlanilha.js'

const SALAS = [
  { id: 'sala-2a', nome: '2A', serie: '2º ano' },
  { id: 'sala-3b', nome: '3B', serie: '3º ano' },
]

const CARACTERISTICAS = [
  { id: 'car-criativo', nome: 'Criativo' },
  { id: 'car-obs', nome: 'Observador' },
]

test('parseCsvTexto interpreta CSV com ponto-e-vírgula, acentos e cabeçalhos flexíveis', () => {
  const csv = [
    'Nome do Aluno;E-mail;Turma;Característica',
    'João Conceição;joao@escola.com;2A;Criativo',
    'Lúcia Pereira;lucia@escola.com;;Observador',
  ].join('\n')

  const linhas = parseCsvTexto(csv, {
    salas: SALAS,
    caracteristicas: CARACTERISTICAS,
    salaPadraoId: 'sala-3b',
  })

  assert.equal(linhas.length, 2)
  assert.equal(linhas[0].nome, 'João Conceição')
  assert.equal(linhas[0].email, 'joao@escola.com')
  assert.equal(linhas[0].sala_id, 'sala-2a')
  assert.equal(linhas[0].caracteristica_id, 'car-criativo')

  // Sem coluna sala preenchida, herda salaPadraoId
  assert.equal(linhas[1].nome, 'Lúcia Pereira')
  assert.equal(linhas[1].sala_id, 'sala-3b')
  assert.equal(linhas[1].caracteristica_id, 'car-obs')
})

test('parseTextoColado aceita linhas coladas do Excel/Sheets (tab) com ou sem cabeçalho', () => {
  const tsv = 'Ana Lima\tana@escola.com\t2A\nBruno Costa\tbruno@escola.com'
  const linhas = parseTextoColado(tsv, {
    salas: SALAS,
    caracteristicas: CARACTERISTICAS,
    salaPadraoId: 'sala-3b',
  })

  assert.equal(linhas.length, 2)
  assert.equal(linhas[0].nome, 'Ana Lima')
  assert.equal(linhas[0].sala_id, 'sala-2a')
  assert.equal(linhas[1].nome, 'Bruno Costa')
  assert.equal(linhas[1].sala_id, 'sala-3b')
})

test('parsePlanilhaBuffer lê arquivos .xlsx e .csv UTF-8 corretamente', () => {
  const ws = XLSX.utils.aoa_to_sheet([
    ['nome', 'email', 'sala'],
    ['Carlos Eduardo', 'carlos@escola.com', '3B'],
    ['Fernanda Souza', 'fernanda@escola.com', 'Sala Inexistente'],
  ])
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Alunos')
  const xlsxBuf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })

  const linhasXlsx = parsePlanilhaBuffer(xlsxBuf, 'alunos.xlsx', { salas: SALAS })
  assert.equal(linhasXlsx.length, 2)
  assert.equal(linhasXlsx[0].sala_id, 'sala-3b')
  assert.equal(linhasXlsx[1].sala_id, '')
  assert.equal(linhasXlsx[1].salaTextoNaoEncontrado, 'Sala Inexistente')

  const csvModelo = gerarCsvModelo('2A', 'Criativo')
  const csvBytes = new TextEncoder().encode(csvModelo)
  const linhasCsv = parsePlanilhaBuffer(csvBytes, 'modelo.csv', {
    salas: SALAS,
    caracteristicas: CARACTERISTICAS,
  })
  assert.equal(linhasCsv.length, 2)
  assert.equal(linhasCsv[0].nome, 'Maria Silva')
  assert.equal(linhasCsv[0].sala_id, 'sala-2a')
  assert.equal(linhasCsv[0].caracteristica_id, 'car-criativo')
})

test('validarLinhasAlunos ignora linhas vazias e aponta e-mails inválidos, repetidos e salas não reconhecidas', () => {
  const linhas = [
    criarLinhaVazia('sala-2a'),
    { ...criarLinhaVazia('sala-2a'), nome: 'Maria', email: 'maria@escola.com' },
    { ...criarLinhaVazia('sala-2a'), nome: 'Maria Duplicada', email: 'MARIA@escola.com' },
    { ...criarLinhaVazia('sala-2a'), nome: 'Sem Email', email: '' },
    { ...criarLinhaVazia('sala-2a'), nome: 'Email Ruim', email: 'nao-e-email' },
    { ...criarLinhaVazia(''), nome: 'Sala Errada', email: 'sala@escola.com', salaTextoNaoEncontrado: '9Z' },
  ]

  const { preenchidas, prontos, comProblema } = validarLinhasAlunos(linhas)
  assert.equal(preenchidas.length, 5)
  assert.equal(prontos.length, 1)
  assert.equal(prontos[0].email, 'maria@escola.com')
  assert.equal(comProblema.length, 4)
  assert.match(comProblema[0].motivo, /repetido/i)
  assert.match(comProblema[1].motivo, /e-mail/i)
  assert.match(comProblema[2].motivo, /inválido/i)
  assert.match(comProblema[3].motivo, /9Z/)
})
