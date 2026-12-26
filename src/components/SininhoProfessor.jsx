import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function SininhoProfessor({ professorId }) {
  const { perfil } = useAuth()
  const [quantidade, setQuantidade] = useState(0)

  useEffect(() => {
    let ativo = true
    async function atualizar() {
      const [{ count: gradeCount, error }, comRes, leiturasRes] = await Promise.all([
        supabase
          .from('solicitacoes_grade')
          .select('id', { count: 'exact', head: true })
          .eq('professor_id', professorId)
          .eq('status', 'pendente'),
        perfil?.escola_id
          ? supabase
              .from('comunicados_escola')
              .select('id')
              .eq('escola_id', perfil.escola_id)
              .in('publico', ['escola', 'professores'])
          : Promise.resolve({ data: [] }),
        supabase
          .from('comunicado_leituras')
          .select('comunicado_id')
          .eq('usuario_id', professorId),
      ])

      const lidos = new Set((leiturasRes?.data || []).map((l) => l.comunicado_id))
      const naoLidosCom = (comRes?.data || []).filter((c) => !lidos.has(c.id)).length
      if (ativo && !error) setQuantidade((gradeCount || 0) + naoLidosCom)
    }
    void atualizar()
    const timer = setInterval(atualizar, 30000)
    window.addEventListener('focus', atualizar)
    window.addEventListener('slark-notificacoes-atualizadas', atualizar)
    return () => {
      ativo = false
      clearInterval(timer)
      window.removeEventListener('focus', atualizar)
      window.removeEventListener('slark-notificacoes-atualizadas', atualizar)
    }
  }, [professorId, perfil?.escola_id])

  return (
    <Link
      to="/professor/notificacoes"
      aria-label={`Notificações: ${quantidade} pendentes`}
      className="relative p-2 rounded-full hover:bg-azul/10 shrink-0"
    >
      <Bell size={20} />
      {quantidade > 0 && (
        <span className="absolute -top-1 -right-1 rounded-full bg-azul px-1.5 text-[10px] text-white">
          {quantidade}
        </span>
      )}
    </Link>
  )
}
