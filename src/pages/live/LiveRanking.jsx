import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { classificarTimes } from '../../lib/team-ranking'

export default function LiveRanking({ standalone = false }) {
  const { perfil, demoAtiva } = useAuth()
  const [data,setData]=useState(null)
  const [sala,setSala]=useState('')
  const [scope,setScope]=useState('turma')
  const [error,setError]=useState('')
  const [refresh,setRefresh]=useState(0)
  const [escolas,setEscolas]=useState([])
  const [escola,setEscola]=useState('')
  useEffect(()=>{
    if(perfil?.perfil!=='admin_slark')return
    let active=true
    supabase.from('escolas').select('id,nome').order('nome').then(({data,error})=>{
      if(active && !error)setEscolas(data || [])
    })
    return ()=>{active=false}
  },[perfil?.id,perfil?.perfil])
  useEffect(()=>{
    let active=true
    setError('')
    async function load(){
      let selected=sala || null
      const school=escola || (demoAtiva ? perfil?.escola_id : null)
      if(!selected && school){
        const result=await supabase.from('salas').select('id').eq('escola_id',school).order('nome').limit(1).maybeSingle()
        if(result.error)throw result.error
        if(!result.data){if(active)setData({salas:[],timesEscola:[],salaId:null,escolaId:school});return}
        selected=result.data.id
      }
      const result=await supabase.rpc('slark_live_ranking',{p_sala:selected})
      if(result.error)throw result.error
      if(active)setData(result.data)
    }
    void load().catch(error=>{if(active)setError(error.message)})
    return ()=>{active=false}
  },[perfil?.id,perfil?.escola_id,demoAtiva,sala,escola,refresh])
  useEffect(()=>{
    const reload=()=>setRefresh(value=>value+1)
    window.addEventListener('focus',reload)
    const timer=setInterval(reload,15000)
    return ()=>{window.removeEventListener('focus',reload);clearInterval(timer)}
  },[])
  const selected=sala || data?.salaId
  const rows=classificarTimes(data,selected,scope)
  const base=perfil?.perfil==='admin_slark'?'admin':perfil?.perfil
  return <section className="slark-live-outline-card mt-5 sm:mt-7 rounded-[28px] border border-white/15 bg-white/[0.02] p-5 sm:p-7">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg sm:text-xl font-bold italic">{standalone?'Classificação dos times':'Classificações'}</h2>{!standalone && <Link className="text-xs sm:text-sm text-azul underline" to={`/${base}/${base==='admin'?'pontuacao':'ranking'}`}>Ver ranking completo</Link>}</div>
    <p className="mt-2 text-xs sm:text-sm text-texto/60 leading-relaxed">Times classificados pelos próprios pontos. 1º: 20 pontos · 2º: 7 · 3º: 5 · do 4º em diante: 0 por partida concluída.</p>
    {perfil?.perfil==='admin_slark' && escolas.length>0 && <label className="mt-4 block text-xs sm:text-sm">Escola de referência<select className="slark-live-pill-input mt-2 w-full h-11 px-4" value={escola || data?.escolaId || ''} onChange={event=>{setEscola(event.target.value);setSala('');setData(null)}}><option value="" disabled>Selecione a escola</option>{escolas.map(row=><option value={row.id} key={row.id}>{row.nome}</option>)}</select></label>}
    <div className="mt-4 flex flex-wrap gap-2" aria-label="Abrangência do ranking">{[['turma','Sala'],['serie','Salas da mesma série'],['escola','Escola']].map(([key,label])=><button key={key} type="button" aria-pressed={scope===key} onClick={()=>setScope(key)} className={`rounded-full border px-4 py-2 text-xs sm:text-sm transition ${scope===key?'bg-[#0651C3] border-[#0651C3] text-white':'border-white/15 bg-white/[0.04] text-white/80 hover:text-white'}`}>{label}</button>)}</div>
    {!!data?.salas.length && <label className="mt-4 block text-xs sm:text-sm">Sala<select aria-label="Selecionar sala" className="slark-live-pill-input mt-2 w-full h-11 px-4" value={selected || ''} onChange={event=>setSala(event.target.value)}>{data.salas.map(row=><option key={row.id} value={row.id}>{row.nome} · {row.serie}</option>)}</select></label>}
    <p className="mt-3 text-xs text-texto/50">{scope==='turma'?'Times da sala selecionada.':scope==='serie'?'Times de todas as salas da mesma série e etapa.':'Times de toda a escola.'} Empates compartilham a posição.</p>
    {error?<p role="alert" className="mt-4 text-sm text-red-400">{error}</p>:!data?<p className="mt-4 text-sm text-texto/60">Carregando classificação…</p>:<ol className="mt-4 space-y-2.5">{rows.map(row=><li className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#2B2D4A]/65 px-4 py-3.5" key={row.id}><strong className="w-9 text-azul">{row.position}º</strong><span className="min-w-0 flex-1"><span className="block font-semibold text-white">{row.nome}</span>{scope!=='turma' && <small className="text-texto/60">{row.salaNome}</small>}</span><strong className="shrink-0 text-white">{row.pontos} <small className="text-texto/60">pts</small></strong></li>)}{!rows.length && <li className="py-5 text-sm text-texto/60">Nenhum time cadastrado neste recorte.</li>}</ol>}
  </section>
}
