export const PRECO_POR_ALUNO = 17

export function parseLimiteAlunos(valor) {
  const texto = String(valor ?? '').trim()
  if (texto === '') return null
  const num = Number(texto)
  if (!Number.isFinite(num) || num < 0) return null
  return Math.floor(num)
}

export function calcularValorMensalPlano(qtdAlunos, precoPorAluno = PRECO_POR_ALUNO) {
  if (qtdAlunos === null || qtdAlunos === undefined || qtdAlunos === '') return null
  const qtd = Number(qtdAlunos)
  if (!Number.isFinite(qtd) || qtd < 0) return null
  return Math.floor(qtd) * Number(precoPorAluno)
}

export function formatarMoedaBRL(valor) {
  if (valor === null || valor === undefined || !Number.isFinite(Number(valor))) return '—'
  return Number(valor).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}
