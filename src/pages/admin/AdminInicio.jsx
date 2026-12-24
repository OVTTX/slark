import { PainelLoading } from '../../components/SlarkLoading'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import {
  BentoCard,
  BentoDotNumber,
  BentoAnimatedNumber,
  BentoHalfGauge,
  BentoTickBar,
  BentoCapsuleBars,
} from '../../../components/ui/slark-bento-primitives'
import { Building2, Users, CreditCard, DollarSign, TrendingUp, Trophy } from 'lucide-react'

export default function AdminInicio() {
  const [m, setM] = useState({ escolas: 0, alunos: 0, ativas: 0, receita: 0, pendentes: 0, pontos: 0 })
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    async function carregar() {
      try {
        // Contagens reais do banco (head:true traz só o count, sem dados)
        const [escolas, alunos, ativas, pagamentos, pontuacoes] = await Promise.all([
          supabase.from('escolas').select('id', { count: 'exact', head: true }),
          supabase.from('alunos').select('id', { count: 'exact', head: true }),
          supabase.from('assinaturas').select('id', { count: 'exact', head: true }).eq('status', 'ativa'),
          supabase.from('pagamentos').select('valor, status'),
          supabase.from('alunos').select('pontos'),
        ])
        const receita = (pagamentos.data || []).filter(p => p.status === 'pago').reduce((s, p) => s + Number(p.valor), 0)
        const pendentes = (pagamentos.data || []).filter(p => p.status !== 'pago').length
        const pontos = (pontuacoes.data || []).reduce((s, a) => s + (a.pontos || 0), 0)
        setM({
          escolas: escolas.count || 0,
          alunos: alunos.count || 0,
          ativas: ativas.count || 0,
          receita, pendentes, pontos,
        })
      } catch (e) {
        console.warn('Conecte o Supabase para ver os dados reais.', e)
      } finally {
        setCarregando(false)
      }
    }
    carregar()
  }, [])

  const taxaAtivas = m.escolas > 0 ? Math.min(100, Math.round((m.ativas / m.escolas) * 100)) : 0
  const alunosPorEscola = m.escolas > 0 ? Math.round(m.alunos / m.escolas) : 0
  const resumoBarras = [
    { label: 'Escolas', value: m.escolas },
    { label: 'Ativas', value: m.ativas, accent: true },
    { label: 'Pendentes', value: m.pendentes },
  ]

  return (
    <div className="sfb">
      <header className="sfb-top">
        <div className="sfb-title-group">
          <h1 className="sfb-title">Painel da Equipe Slark</h1>
          <p className="sfb-subtitle">Visão geral do ecossistema — todas as escolas clientes.</p>
        </div>
      </header>

      {carregando ? (
        <PainelLoading columns={3} count={6} withDetails={false} />
      ) : (
        <div className="sfb-grid">
          {/* Hero Azul (8 cols): Receita recebida */}
          <BentoCard tone="blue" span="sfb-span-8" index={0} label="Receita recebida" className="min-h-[300px] justify-between">
            <div>
              <div className="sfb-row">
                <h2 className="sfb-ttl flex items-center gap-2">
                  <DollarSign size={18} className="opacity-85" /> Receita recebida
                </h2>
                <span className="sfb-chip">Pagamentos confirmados</span>
              </div>

              <div className="mt-6 flex flex-wrap items-end gap-4">
                <BentoDotNumber value={Math.round(m.receita)} prefix="R$ " pitch={7} />
                <div className="pb-1">
                  <div className="sfb-delta">{m.ativas} assinaturas ativas</div>
                  <div className="sfb-muted mt-0.5">{m.pendentes} pagamento{m.pendentes === 1 ? '' : 's'} pendente{m.pendentes === 1 ? '' : 's'}</div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/15">
              <div className="sfb-row text-xs text-white/75 mb-2">
                <span>Saúde da base assinante</span>
                <span className="font-mono text-white font-semibold">{taxaAtivas}% ativas</span>
              </div>
              <BentoTickBar percent={taxaAtivas} ticks={44} />
            </div>
          </BentoCard>

          {/* Grafite Gauge (4 cols): Assinaturas ativas */}
          <BentoCard tone="graph" span="sfb-span-4" index={1} label="Assinaturas ativas" className="min-h-[300px] justify-between">
            <div className="sfb-row">
              <h2 className="sfb-ttl">Assinaturas ativas</h2>
              <CreditCard size={16} className="opacity-70" />
            </div>

            <BentoHalfGauge percent={taxaAtivas} caption="das escolas" />

            <ul className="sfb-list mt-1">
              <li className="sfb-list-row">
                <i className="sfb-dot" style={{ background: 'var(--sfb-c1)' }} />
                <span className="flex-1 font-semibold">Escolas</span>
                <span className="font-mono text-xs">{m.escolas}</span>
              </li>
              <li className="sfb-list-row">
                <i className="sfb-dot" style={{ background: 'var(--sfb-c2)' }} />
                <span className="flex-1 font-semibold">Assinaturas ativas</span>
                <span className="font-mono text-xs">{m.ativas}</span>
              </li>
              <li className="sfb-list-row">
                <i className="sfb-dot" style={{ background: 'var(--sfb-c3)' }} />
                <span className="flex-1 font-semibold">Pagamentos pendentes</span>
                <span className="font-mono text-xs">{m.pendentes}</span>
              </li>
            </ul>
          </BentoCard>

          {/* KPI Row (4 × 3 cols) */}
          <BentoCard tone="lime" span="sfb-span-3" index={2} label="Escolas" className="min-h-[168px] justify-between">
            <div className="sfb-row">
              <span className="sfb-cap">Escolas</span>
              <span className="sfb-chip">Clientes</span>
            </div>
            <div className="my-3 flex items-center gap-2.5">
              <Building2 size={24} className="opacity-90 shrink-0" />
              <span className="sfb-big">
                <BentoAnimatedNumber value={m.escolas} />
              </span>
            </div>
            <div className="sfb-muted text-[11px]">Média de {alunosPorEscola} alunos/escola</div>
          </BentoCard>

          <BentoCard tone="glass" span="sfb-span-3" index={3} label="Alunos no total" className="min-h-[168px] justify-between">
            <div className="sfb-row">
              <span className="sfb-cap">Alunos no total</span>
              <Users size={15} className="opacity-60" />
            </div>
            <div className="my-3 sfb-big text-[2.2rem]">
              <BentoAnimatedNumber value={m.alunos} />
            </div>
            <div className="sfb-muted text-[11px]">Base ativa no ecossistema</div>
          </BentoCard>

          <BentoCard tone="glass" span="sfb-span-3" index={4} label="Pagamentos pendentes" className="min-h-[168px] justify-between">
            <div className="sfb-row">
              <span className="sfb-cap">Pendentes</span>
              <TrendingUp size={15} className="opacity-60" />
            </div>
            <div className="my-3 sfb-big text-[2.2rem]">
              <BentoAnimatedNumber value={m.pendentes} />
            </div>
            <div className="sfb-muted text-[11px]">Pagamentos pendentes</div>
          </BentoCard>

          <BentoCard tone="glass" span="sfb-span-3" index={5} label="Pontos Slark gerados" className="min-h-[168px] justify-between">
            <div className="sfb-row">
              <span className="sfb-cap">Pontos Slark</span>
              <Trophy size={15} className="opacity-60" />
            </div>
            <div className="my-3 sfb-big text-[2.2rem]">
              <BentoAnimatedNumber value={m.pontos} />
            </div>
            <div className="sfb-muted text-[11px]">Pontos Slark gerados</div>
          </BentoCard>

          {/* Bottom Row: Comparativo (Green 7 cols) + Nota Supabase (Copper 5 cols) */}
          <BentoCard tone="green" span="sfb-span-7" index={6} label="Resumo do Ecossistema" className="min-h-[240px] justify-between">
            <div className="sfb-row">
              <h2 className="sfb-ttl">Resumo do Ecossistema</h2>
              <span className="sfb-chip sfb-chip-soft">Tempo real</span>
            </div>
            <div className="mt-3">
              <BentoCapsuleBars items={resumoBarras} max={Math.max(1, m.escolas, m.ativas, m.pendentes)} suffix="" />
            </div>
          </BentoCard>

          <BentoCard tone="copper" span="sfb-span-5" index={7} label="Conexão com o banco" className="min-h-[240px] justify-between">
            <div>
              <div className="sfb-row mb-3">
                <h2 className="sfb-ttl">Sincronização ao vivo</h2>
                <span className="sfb-chip">Supabase</span>
              </div>
              <p className="text-sm text-white/80 leading-relaxed">
                Os números acima vêm direto do banco. Enquanto o Supabase não estiver conectado, eles aparecem zerados — após plugar as chaves e cadastrar escolas, tudo preenche sozinho.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-xs text-white/75">
              <span>Receita total</span>
              <span className="font-mono font-semibold text-white">R$ {m.receita.toLocaleString('pt-BR')}</span>
            </div>
          </BentoCard>
        </div>
      )}
    </div>
  )
}
