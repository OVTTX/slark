import test from 'node:test'
import assert from 'node:assert/strict'
import * as XLSX from 'xlsx'
import {
  normalizarDataPlanilha,
  interpretarPresencaValor,
  parsePlanilhaPresencasBuffer,
} from '../src/lib/presencasPlanilha.js'

const SALAS = [
  { id: 's1', nome: '2A' },
  { id: 's2', nome: '3B' },
]

const ALUNOS = [
  { id: 'a1', nome: 'João Silva', sala_id: 's1' },
  { id: 'a2', nome: 'Maria Souza', sala_id: 's1' },
  { id: 'a3', nome: 'João Silva', sala_id: 's2' },
]

test('normalizarDataPlanilha aceita ISO, DD/MM/AAAA e número serial do Excel', () => {
  assert.equal(normalizarDataPlanilha('2026-10-15'), '2026-10-15')
  assert.equal(normalizarDataPlanilha('15/10/2026'), '2026-10-15')
  assert.equal(normalizarDataPlanilha(46310), '2026-10-15')
  assert.equal(normalizarDataPlanilha('31/02/2026'), '')
})

test('interpretarPresencaValor entende Sim/Não, P/F e 1/0', () => {
  assert.equal(interpretarPresencaValor('Sim'), true)
  assert.equal(interpretarPresencaValor('P'), true)
  assert.equal(interpretarPresencaValor('Não'), false)
  assert.equal(interpretarPresencaValor('F'), false)
  assert.equal(interpretarPresencaValor('talvez'), null)
})

test('parsePlanilhaPresencasBuffer lê formato lista (.xlsx) e valida homônimos e erros', () => {
  const ws = XLSX.utils.aoa_to_sheet([
    ['data', 'sala', 'aluno', 'presente'],
    ['15/10/2026', '2A', 'João Silva', 'Sim'],
    ['2026-10-15', '3B', 'João Silva', 'Não'],
    ['2026-10-15', '2A', 'Aluno Fantasma', 'Sim'],
  ])
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Presencas')
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })

  const linhas = parsePlanilhaPresencasBuffer(buf, { alunos: ALUNOS, salas: SALAS })
  assert.equal(linhas.length, 3)
  assert.equal(linhas[0].valido, true)
  assert.equal(linhas[0].aluno_id, 'a1')
  assert.equal(linhas[0].presente, true)
  assert.equal(linhas[1].valido, true)
  assert.equal(linhas[1].aluno_id, 'a3')
  assert.equal(linhas[1].presente, false)
  assert.equal(linhas[2].valido, false)
  assert.match(linhas[2].motivo, /não encontrado/i)
})

test('parsePlanilhaPresencasBuffer lê formato matriz (diário de classe com datas nas colunas)', () => {
  const ws = XLSX.utils.aoa_to_sheet([
    ['Aluno', 'Sala', '01/10/2026', '02/10/2026'],
    ['Maria Souza', '2A', 'P', 'F'],
  ])
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Diario')
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })

  const linhas = parsePlanilhaPresencasBuffer(buf, { alunos: ALUNOS, salas: SALAS })
  assert.equal(linhas.length, 2)
  assert.equal(linhas[0].data, '2026-10-01')
  assert.equal(linhas[0].presente, true)
  assert.equal(linhas[1].data, '2026-10-02')
  assert.equal(linhas[1].presente, false)
})
