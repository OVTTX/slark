import DiretorSalas from './DiretorSalas'

// Mantém a rota /diretor/alunos funcionando perfeitamente, abrindo direto
// na aba "Todos os alunos" do painel unificado de Salas e Alunos.
export default function DiretorAlunos() {
  return <DiretorSalas abaInicial="alunos" />
}
