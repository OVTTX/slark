import test from 'node:test'
import assert from 'node:assert/strict'
import { CATALOGO, PADRAO, acessoCompleto, ehVtx, podeUsar, preferenciasValidas, progressoNivel } from '../src/lib/personalizacao.js'

test('admins and VTX accounts unlock the full catalog (except custom fonts for VTX)', () => {
  const admin = { perfil: 'admin_slark' }
  assert.ok(acessoCompleto(admin))
  for (const item of CATALOGO) assert.ok(podeUsar(item, 0, true, admin))

  for (const perfil of [{ perfil: 'aluno', nome: 'Conta VtX' }, { perfil: 'professor', email: 'vtx@example.com' }]) {
    assert.ok(ehVtx(perfil))
    assert.ok(acessoCompleto(perfil))
    for (const item of CATALOGO) {
      if (item.tipo === 'fonte' && item.id !== 'padrao') {
        assert.equal(podeUsar(item, 9999, true, perfil), false)
      } else {
        assert.ok(podeUsar(item, 0, true, perfil))
      }
    }
    assert.equal(preferenciasValidas({ ...PADRAO, fonte: 'clash' }, 9999, true, perfil).fonte, 'padrao')
  }
  assert.equal(acessoCompleto({ perfil: 'aluno', nome: 'Ana' }), false)
})

test('Clash Display Variable unlocks at 400 points for non-VTX students', () => {
  const clash = CATALOGO.find((i) => i.tipo === 'fonte' && i.id === 'clash')
  assert.ok(clash)
  assert.equal(clash.nome, 'Clash Display Variable')
  const aluno = { perfil: 'aluno', nome: 'Ana', email: 'ana@escola.com' }
  assert.equal(podeUsar(clash, 399, false, aluno), false)
  assert.equal(podeUsar(clash, 400, false, aluno), true)
  assert.equal(preferenciasValidas({ ...PADRAO, fonte: 'clash' }, 400, false, aluno).fonte, 'clash')
})

test('Gold unlocks at 1500, never before', () => {
  const gold = CATALOGO.find((i) => i.tipo === 'skin' && i.id === 'ouro')
  assert.equal(podeUsar(gold, 1499), false)
  assert.equal(podeUsar(gold, 1500), true)
})

test('unknown or locked stored selections fall back to accessible originals', () => {
  assert.deepEqual(preferenciasValidas({ skin: 'ouro', texto: 'inexistente', moldura: 'ouro', fonte: 'clash' }, 0, false), PADRAO)
  assert.deepEqual(preferenciasValidas({ skin: 'ouro', texto: 'dourado', moldura: 'ouro', fonte: 'clash' }, 0, true), { skin: 'ouro', texto: 'dourado', moldura: 'ouro', fonte: 'clash' })
})

test('thresholds and style levels handle invalid and negative points', () => {
  assert.equal(podeUsar(CATALOGO.find((i) => i.id === 'aurora'), 99), false)
  assert.equal(podeUsar(CATALOGO.find((i) => i.id === 'aurora'), 100), true)
  assert.equal(progressoNivel(-1).nivel, 1)
  assert.equal(progressoNivel(1500).nivel, 16)
  assert.equal(progressoNivel(NaN).progresso, 0)
})

test('every theme unlocks at its threshold and survives saved preference validation', () => {
  const skins = CATALOGO.filter((i) => i.tipo === 'skin')
  assert.equal(skins.length, 12)
  for (const skin of skins) {
    if (skin.pontos > 0) assert.equal(podeUsar(skin, skin.pontos - 1), false, skin.id)
    assert.equal(podeUsar(skin, skin.pontos), true, skin.id)
    assert.equal(preferenciasValidas({ ...PADRAO, skin: skin.id }, skin.pontos, false).skin, skin.id)
    assert.equal(preferenciasValidas({ ...PADRAO, skin: skin.id }, 0, true).skin, skin.id)
  }
})

test('Noir is available from the start and can be restored without spending points', () => {
  assert.equal(preferenciasValidas({ ...PADRAO, skin: 'noir' }, 0, false).skin, 'noir')
  assert.equal(CATALOGO.find((i) => i.id === 'noir').fundo, '#000000')
})

test('professors and directors can optionally use every cosmetic with zero points', () => {
  for (const perfil of ['professor', 'diretor']) {
    const conta = { perfil, nome: 'Conta comum', email: 'conta@escola.test' }
    const completo = acessoCompleto(conta)
    assert.equal(completo, true)
    for (const item of CATALOGO) assert.equal(podeUsar(item, 0, completo, conta), true)
    assert.deepEqual(
      preferenciasValidas({ skin: 'slark', texto: 'padrao', moldura: 'padrao', fonte: 'padrao' }, 0, completo, conta),
      { skin: 'slark', texto: 'padrao', moldura: 'padrao', fonte: 'padrao' },
    )
  }
  assert.equal(acessoCompleto({ perfil: 'aluno', nome: 'Aluno', email: 'aluno@escola.test' }), false)
})
