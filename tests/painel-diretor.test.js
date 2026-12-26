import test from 'node:test'
import assert from 'node:assert/strict'
import {
  calcularFrequencias,
  calcularMediasAprendizado,
  calcularPendenciasEntrega,
  calcularRadarAtencao,
  calcularAlunosSemTime,
  resumirInadimplencia,
  resumirDocentes,
  vagasDoPlano,
} from '../src/lib/painelDiretor.js'

test('calcularFrequencias calcula taxa e faltas seguidas por sala', () => {
  const alunos = [
    { id: 'a1', nome: 'Ana', sala_id: 's1' },
    { id: 'a2', nome: 'Bruno', sala_id: 's1' },
  ]
  const presencas = [
    { aluno_id: 'a1', sala_id: 's1', data: '2026-10-01', presente: true },
    { aluno_id: 'a2', sala_id: 's1', data: '2026-10-01', presente: true },
    { aluno_id: 'a1', sala_id: 's1', data: '2026-10-02', presente: true },
    { aluno_id: 'a1', sala_id: 's1', data: '2026-10-03', presente: true },
    { aluno_id: 'a1', sala_id: 's1', data: '2026-10-04', presente: true },
  ]
  const freq = calcularFrequencias(alunos, presencas)
  assert.equal(freq.a1.taxa, 1)
  assert.equal(freq.a1.faltasSeguidas, 0)
  assert.equal(freq.a2.taxa, 0.25)
  assert.equal(freq.a2.faltasSeguidas, 3)
})

test('calcularMediasAprendizado calcula média geral e queda brusca', () => {
  const avaliacoes = [
    { aluno_id: 'a1', valor: 90, data: '2026-09-01' },
    { aluno_id: 'a1', valor: 86, data: '2026-09-05' },
    { aluno_id: 'a1', valor: 84, data: '2026-09-10' },
    { aluno_id: 'a1', valor: 50, data: '2026-09-20' },
    { aluno_id: 'a1', valor: 45, data: '2026-09-25' },
    { aluno_id: 'a1', valor: 40, data: '2026-09-30' },
  ]
  const medias = calcularMediasAprendizado(avaliacoes)
  assert.equal(medias.a1.media, 66)
  assert.equal(medias.a1.mediaRecente, 45)
  assert.equal(medias.a1.queda, 42)
})

test('calcularRadarAtencao prioriza alunos com múltiplos fatores de risco', () => {
  const agora = new Date('2026-10-20T12:00:00Z')
  const alunos = [
    { id: 'a1', nome: 'Em Risco', sala_id: 's1' },
    { id: 'a2', nome: 'Tranquilo', sala_id: 's1' },
  ]
  const presencas = [
    { aluno_id: 'a2', sala_id: 's1', data: '2026-10-01', presente: true },
    { aluno_id: 'a2', sala_id: 's1', data: '2026-10-02', presente: true },
    { aluno_id: 'a2', sala_id: 's1', data: '2026-10-03', presente: true },
    { aluno_id: 'a2', sala_id: 's1', data: '2026-10-04', presente: true },
  ]
  const atividades = [
    { id: 'at1', sala_id: 's1', prazo: '2026-10-05T23:59:00Z' },
    { id: 'at2', sala_id: 's1', prazo: '2026-10-10T23:59:00Z' },
  ]
  const entregas = [
    { atividade_id: 'at1', aluno_id: 'a2', status: 'entregue' },
    { atividade_id: 'at2', aluno_id: 'a2', status: 'corrigida' },
  ]
  const radar = calcularRadarAtencao({ alunos, presencas, avaliacoes: [], atividades, entregas, agora })
  assert.equal(radar.length, 1)
  assert.equal(radar[0].aluno.id, 'a1')
  assert.equal(radar[0].nivel, 'alta')
  assert.ok(radar[0].motivos.some((m) => m.tipo === 'frequencia'))
  assert.ok(radar[0].motivos.some((m) => m.tipo === 'entregas'))
})

test('calcularAlunosSemTime, resumirInadimplencia, resumirDocentes e vagasDoPlano funcionam corretamente', () => {
  const semTime = calcularAlunosSemTime(
    [{ id: 'a1' }, { id: 'a2' }, { id: 'a3' }],
    [{ aluno_id: 'a1' }],
  )
  assert.deepEqual(semTime.map((a) => a.id), ['a2', 'a3'])

  const inad = resumirInadimplencia([
    { salaNome: '2A', valor: 500, status: 'atrasado' },
    { salaNome: '2A', valor: 500, status: 'pago' },
    { salaNome: '3B', valor: 400, status: 'pago' },
  ])
  assert.equal(inad.taxa, 33)
  assert.equal(inad.valorAtrasado, 500)
  assert.equal(inad.salas[0].sala, '2A')
  assert.equal(inad.salas[0].taxa, 50)

  const docs = resumirDocentes({
    professores: [{ id: 'p1', nome: 'Prof 1' }],
    presencas: [
      { professor_id: 'p1', sala_id: 's1', data: '2026-10-02' },
      { professor_id: 'p1', sala_id: 's1', data: '2026-10-02' },
      { professor_id: 'p1', sala_id: 's1', data: '2026-10-05' },
    ],
    atividades: [{ id: 'at1', professor_id: 'p1' }],
    entregas: [{ atividade_id: 'at1', status: 'entregue', nota: null }],
    trilhas: [{ professor_id: 'p1', status: 'publicado' }],
    avaliacoes: [{ professor_id: 'p1', data: '2026-10-01' }],
    agora: new Date('2026-10-20T12:00:00Z'),
  })
  assert.equal(docs[0].chamadasMes, 2)
  assert.equal(docs[0].pendentesCorrecao, 1)
  assert.equal(docs[0].trilhasPublicadas, 1)
  assert.equal(docs[0].alerta, true)

  const vagas = vagasDoPlano(100, 75)
  assert.equal(vagas.restantes, 25)
  assert.equal(vagas.percentual, 75)
  assert.equal(vagasDoPlano(null, 30).restantes, null)
})
