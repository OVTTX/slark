import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PRECO_POR_ALUNO,
  parseLimiteAlunos,
  calcularValorMensalPlano,
  formatarMoedaBRL,
} from '../src/lib/planoPreco.js'

test('PRECO_POR_ALUNO é R$ 17 e calcula corretamente o valor mensal do plano', () => {
  assert.equal(PRECO_POR_ALUNO, 17)
  assert.equal(calcularValorMensalPlano(0), 0)
  assert.equal(calcularValorMensalPlano(50), 850)
  assert.equal(calcularValorMensalPlano(100), 1700)
  assert.equal(calcularValorMensalPlano(250), 4250)
  assert.equal(calcularValorMensalPlano(null), null)
  assert.equal(calcularValorMensalPlano(''), null)
})

test('parseLimiteAlunos trata vazio como sem limite e inteiros positivos corretamente', () => {
  assert.equal(parseLimiteAlunos(''), null)
  assert.equal(parseLimiteAlunos('   '), null)
  assert.equal(parseLimiteAlunos(-5), null)
  assert.equal(parseLimiteAlunos('120'), 120)
  assert.equal(parseLimiteAlunos('120.9'), 120)
  assert.equal(parseLimiteAlunos(0), 0)
})

test('formatarMoedaBRL formata valores em reais corretamente', () => {
  assert.match(formatarMoedaBRL(17), /R\$\s*17,00/)
  assert.match(formatarMoedaBRL(1700), /R\$\s*1\.700,00/)
  assert.equal(formatarMoedaBRL(null), '—')
})
