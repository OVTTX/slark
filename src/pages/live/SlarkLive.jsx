import LiveSolo from './LiveSolo'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { liveRequest } from '../../lib/slark-live'
import LiveRanking from './LiveRanking'

const button = 'rounded-full bg-azul px-5 py-3 text-sm font-semibold text-white disabled:opacity-40'
const field = 'mt-2 w-full rounded-xl border bg-bg p-3 text-texto'
const freshItem = type => type === 'slide' ? {type,title:'',text:''} : {type:'quiz',title:'',options:['','','',''],correct:0,seconds:30,explanation:''}

export default function SlarkLive() {
  const { perfil, demoAtiva } = useAuth()
  const [params, setParams] = useSearchParams()
  const pin = params.get('pin') || ''
  const staff = perfil?.perfil !== 'aluno'
  const [rooms,setRooms] = useState([])
  const [trails,setTrails] = useState([])
  const [room,setRoom] = useState(null)
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const [activity,setActivity] = useState('live')
  const [creating,setCreating] = useState(false)
  const [items,setItems] = useState([freshItem('quiz')])
  const [now,setNow] = useState(Date.now())
  const [pinInput,setPinInput] = useState('')
  const [selectedByIndex,setSelectedByIndex] = useState({})
  const [token,setToken] = useState(() => sessionStorage.getItem(`slark-live:${perfil.id}:${pin}`) || '')
  const revision = useRef(0)
  const base = perfil.perfil === 'admin_slark' ? 'admin' : perfil.perfil

  async function perform(task) {
    if (busy) return
    setBusy(true); setError('')
    try { await task() } catch (error) { setError(error.message) } finally { setBusy(false) }
  }
  useEffect(() => {
    setToken(sessionStorage.getItem(`slark-live:${perfil.id}:${pin}`) || '')
    setRoom(null); setError(''); setSelectedByIndex({})
  }, [perfil.id,pin])
  useEffect(() => {
    if (!staff || pin || demoAtiva) return
    let active = true
    Promise.all([liveRequest('rooms'),liveRequest('catalog')]).then(([rooms,trails]) => {
      if (active) { setRooms(rooms); setTrails(trails) }
    }).catch(error => { if (active) setError(error.message) })
    return () => { active = false }
  }, [staff,pin,demoAtiva,creating])
  useEffect(() => {
    if (!pin || (!staff && !token) || demoAtiva) return
    let disposed = false
    const controller = new AbortController()
    const requestRevision = ++revision.current
    async function poll() {
      try {
        const value = await liveRequest(staff ? 'teacher' : 'state', null, {pin,...(!staff ? {token} : {})}, controller.signal)
        if (!disposed && revision.current === requestRevision) { setRoom(value); setError('') }
      } catch(error) { if (!disposed && error.name !== 'AbortError') setError(error.message) }
      if (!disposed) timer = setTimeout(poll, 1500)
    }
    let timer
    void poll()
    return () => { disposed = true; clearTimeout(timer); controller.abort() }
  }, [pin,staff,token,demoAtiva])
  useEffect(() => { const timer=setInterval(() => setNow(Date.now()),500); return () => clearInterval(timer) }, [])
  async function control(command) {
    const value = await liveRequest('control',{pin,command})
    setRoom(value)
  }
  function changeItem(index,patch) { setItems(items => items.map((item,i) => i === index ? {...item,...patch} : item)) }
  const seconds = room?.endsAt ? Math.max(0,Math.ceil((room.endsAt-now)/1000)) : 0
  const waiting = room?.nextQuestionAt > now
  const tournament = room?.tournament
  const canAnswer = room?.status === 'active' && room.item?.type === 'quiz' && room.openedAt && !room.revealed && seconds > 0 && !room.answered && (!tournament || tournament.own?.eligible)

  const emQuizAluno = Boolean(room && !staff && room.status === 'active' && room.item?.type === 'quiz')
  const resultadoAtual = room?.revealed && Array.isArray(room?.results)
    ? [...room.results].reverse().find(r => r.question === room.item?.title)
    : null
  const chosenOption = room?.index != null && selectedByIndex[room.index] !== undefined
    ? selectedByIndex[room.index]
    : resultadoAtual?.answer?.option ?? null

  return <div className="slark-live-shell text-texto">
    <div className={`${emQuizAluno ? 'hidden sm:flex' : 'flex'} flex-wrap items-center justify-between gap-4`}>
      <div>
        <p className="hidden sm:block text-xs uppercase tracking-widest text-azul">Dentro do seu universo Slark</p>
        <h1 className="sm:mt-2 !text-[2.1rem] sm:!text-4xl font-bold italic tracking-tight">Slark Live</h1>
        <p className="mt-1.5 sm:mt-3 text-xs sm:text-sm text-texto/60 leading-snug">Slides, quizzes e desafios com os quartetos da sua turma.</p>
      </div>
      {pin && (
        <button
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#2B2D4A]/80 px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-white/15 transition"
          onClick={() => { setParams({}); setRoom(null) }}
        >
          <ArrowLeft size={14} /> Voltar
        </button>
      )}
    </div>

    {emQuizAluno && (
      <div className="sm:hidden mb-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => { setParams({}); setRoom(null) }}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#2B2D4A]/80 border border-white/10 px-3 py-1.5 text-[11px] text-white/75"
        >
          <ArrowLeft size={12} /> Sair
        </button>
        <span className="rounded-full bg-white/[0.08] border border-white/10 px-3 py-1 text-[11px] text-white/75 font-medium">
          Live Room · {pin}
        </span>
      </div>
    )}

    {demoAtiva && <p role="status" className="mt-5 rounded-[24px] border border-white/15 bg-white/[0.03] p-5 text-sm">Você está visualizando um perfil de demonstração. Para conduzir ou jogar uma partida, use o seu perfil administrativo ou uma conta de teste autenticada.</p>}
    {error && <p role="alert" className="mt-5 rounded-2xl bg-red-400/10 border border-red-400/20 p-4 text-sm text-red-400">{error}</p>}

    {!pin && (
      <div
        role="tablist"
        aria-label="Modos do Slark Live"
        className="slark-live-tabs mt-5 sm:mt-6 w-full sm:w-auto sm:inline-grid grid grid-cols-3 gap-1 p-1 rounded-full bg-[#2B2D4A]/85 border border-white/10"
      >
        {[['live','Live Room'],['solo','Live Solo'],['ranking','Classificações']].map(([key,label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={activity===key}
            aria-pressed={activity===key}
            onClick={() => setActivity(key)}
            className={`rounded-full px-3 sm:px-6 py-2.5 text-xs sm:text-sm font-medium transition ${
              activity===key
                ? 'bg-[#0651C3] text-white shadow-md shadow-[#0651C3]/35'
                : 'text-white/75 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    )}

    {!pin && activity==='solo' && !demoAtiva && <LiveSolo />}
    {!pin && activity==='ranking' && <LiveRanking />}

    {!pin && activity==='live' && !demoAtiva && <>
      {staff ? <section className="mt-6 rounded-3xl border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4"><h2 className="text-xl font-bold">Minhas partidas</h2><button className={button} onClick={() => setCreating(value => !value)}>{creating ? 'Fechar criação' : 'Criar Slark Live Room'}</button></div>
        {creating && <form className="mt-5 space-y-5" onSubmit={event => { event.preventDefault(); const form=new FormData(event.currentTarget); const solo=event.nativeEvent.submitter?.value==='solo'; void perform(async () => {
          if(solo) { await liveRequest('solo-publish',{title:form.get('name'),chapter:form.get('chapter'),trailId:form.get('trailId'),items});setCreating(false);setActivity('solo');return }
          const value=await liveRequest('create',{name:form.get('name'),chapter:form.get('chapter'),trailId:form.get('trailId'),mode:form.get('mode'),items})
          setCreating(false); setParams({pin:value.pin}); setRoom(value)
        }) }}>
          <label className="block text-sm">Nome da partida<input name="name" required maxLength={100} className={field} placeholder="Missão do capítulo" /></label>
          <label className="block text-sm">Trilha e turma<select name="trailId" required className={field}><option value="">Selecione a trilha</option>{trails.map(trail => <option value={trail.id} key={trail.id}>{trail.titulo}</option>)}</select></label>
          {!trails.length && <p className="text-sm text-texto/60">Crie uma trilha vinculada a uma turma e cadastre quartetos com quatro integrantes para começar. <Link className="text-azul underline" to={`/${base}/trilhas`}>Abrir trilhas</Link></p>}
          <label className="block text-sm">Capítulo<input name="chapter" required maxLength={100} className={field} /></label>
          <label className="block text-sm">Formato<select name="mode" className={field}><option value="classic">Quiz e apresentação</option><option value="tournament">Mata-mata · cinco perguntas por fase</option></select></label>
          {items.map((item,index) => <fieldset key={index} className="space-y-3 rounded-2xl border p-4"><legend className="px-2 text-sm">{index+1}. {item.type === 'quiz' ? 'Pergunta' : 'Slide'}</legend>
            <label className="block text-sm">Título<input required maxLength={200} value={item.title} onChange={event => changeItem(index,{title:event.target.value})} className={field} /></label>
            {item.type === 'slide' ? <label className="block text-sm">Conteúdo<textarea maxLength={6000} value={item.text} onChange={event => changeItem(index,{text:event.target.value})} className={field} /></label> : <>
              {item.options.map((option,i) => <label key={i} className="block text-sm">Alternativa {String.fromCharCode(65+i)}<input required maxLength={300} value={option} onChange={event => changeItem(index,{options:item.options.map((text,j) => i === j ? event.target.value : text)})} className={field} /></label>)}
              <label className="block text-sm">Alternativa correta<select className={field} value={item.correct} onChange={event => changeItem(index,{correct:Number(event.target.value)})}>{item.options.map((_,i) => <option key={i} value={i}>{String.fromCharCode(65+i)}</option>)}</select></label>
              <label className="block text-sm">Tempo em segundos<input className={field} type="number" min={5} max={300} required value={item.seconds} onChange={event => changeItem(index,{seconds:Number(event.target.value)})} /></label>
              <label className="block text-sm">Explicação<textarea className={field} maxLength={2000} value={item.explanation} onChange={event => changeItem(index,{explanation:event.target.value})} /></label>
            </>}
            {items.length > 1 && <button type="button" className="text-sm text-red-400" onClick={() => setItems(items => items.filter((_,i) => i !== index))}>Remover item</button>}
          </fieldset>)}
          <div className="flex flex-wrap gap-3"><button className="rounded-full border px-4 py-2 text-sm" type="button" disabled={items.length>=80} onClick={() => setItems(items => [...items,freshItem('quiz')])}>+ Pergunta</button><button className="rounded-full border px-4 py-2 text-sm" type="button" disabled={items.length>=80} onClick={() => setItems(items => [...items,freshItem('slide')])}>+ Slide</button><button className={button} type="submit" disabled={busy || !trails.length}>{busy ? 'Salvando…' : 'Gerar PIN'}</button><button className="rounded-full border px-4 py-2 text-sm" type="submit" value="solo" disabled={busy || !trails.length}>Publicar para Live Solo</button></div>
        </form>}
        <div className="mt-5 space-y-3">{rooms.map(room => <button key={room.pin} onClick={() => setParams({pin:room.pin})} className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-left"><span><strong>{room.name}</strong><small className="mt-1 block text-texto/60">{room.status === 'ready' ? 'Aguardando turma' : room.status === 'active' ? 'Em andamento' : 'Encerrada'}</small></span><span className="font-bold tracking-widest text-azul">{room.pin} →</span></button>)}{!rooms.length && <p className="text-texto/60">Suas partidas aparecerão aqui.</p>}</div>
      </section> : (
        <form
          className="slark-live-outline-card mt-5 sm:mt-7 max-w-xl rounded-[28px] border border-white/15 bg-white/[0.02] p-5 sm:p-7"
          onSubmit={event => {
            event.preventDefault()
            const valor = (pinInput || String(new FormData(event.currentTarget).get('pin') || '')).trim()
            if (valor) setParams({ pin: valor })
          }}
        >
          <h2 className="text-lg sm:text-xl font-bold italic text-white">Entrar na partida</h2>
          <label className="mt-3.5 block text-[11px] sm:text-xs text-texto/60">
            PIN exibido no telão
            <input
              name="pin"
              value={pinInput}
              onChange={event => setPinInput(event.target.value.replace(/\D/g, '').slice(0, 6))}
              className="slark-live-pill-input mt-2 w-full h-12 px-5 font-mono text-sm tracking-[0.28em] placeholder:tracking-[0.28em]"
              inputMode="numeric"
              pattern="[0-9]{6}"
              minLength={6}
              maxLength={6}
              placeholder="000000"
              required
            />
          </label>
          <button
            type="submit"
            className={`slark-live-pill-btn mt-3 w-full h-12 rounded-full border text-sm font-medium transition active:scale-[0.99] ${
              pinInput.length === 6
                ? 'border-[#0651C3] bg-[#0651C3] text-white shadow-lg shadow-[#0651C3]/30'
                : 'border-white/15 bg-white/[0.03] text-white hover:bg-white/[0.08]'
            }`}
          >
            Continuar
          </button>
        </form>
      )}
    </>}

    {pin && !staff && !token && !demoAtiva && (
      <form
        className="slark-live-outline-card mt-5 sm:mt-7 max-w-xl rounded-[28px] border border-white/15 bg-white/[0.02] p-5 sm:p-7"
        onSubmit={event => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          void perform(async () => {
            const value = await liveRequest('join', { pin, teamCode: form.get('teamCode') })
            sessionStorage.setItem(`slark-live:${perfil.id}:${pin}`, value.token)
            setToken(value.token)
          })
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-bold italic text-white">Partida {pin}</h2>
          <span className="rounded-full bg-[#2B2D4A]/85 border border-white/10 px-3 py-1 text-[11px] text-white/80">Live Room</span>
        </div>
        <p className="mt-2.5 text-xs sm:text-sm text-texto/60 leading-relaxed">Um dispositivo por quarteto. Use o código fixo entregue pelo professor.</p>
        <label className="mt-4 block text-[11px] sm:text-xs text-texto/60">
          Código do seu quarteto
          <input
            className="slark-live-pill-input mt-2 w-full h-12 px-5 font-mono text-sm tracking-[0.2em]"
            name="teamCode"
            placeholder="Digite o código"
            required
            autoComplete="off"
          />
        </label>
        <button
          className="mt-3 w-full h-12 rounded-full bg-[#0651C3] hover:bg-[#1764d9] text-white text-sm font-medium shadow-lg shadow-[#0651C3]/30 transition disabled:opacity-40"
          disabled={busy}
          type="submit"
        >
          Conectar quarteto
        </button>
      </form>
    )}

    {room && (
      <section className={emQuizAluno ? 'mt-1 sm:mt-7 max-w-2xl mx-auto' : 'mt-6 rounded-[28px] border bg-card p-6 sm:p-8'}>
        {staff && <>
          <h2 className="text-xl font-bold">{room.name}</h2>
          <p className="mt-2 text-texto/60">Clique no PIN para abrir o telão sem login em outra guia.</p>
          <a className="my-5 inline-block text-5xl font-bold tracking-widest text-azul" href={`/slark-live/telao/${pin}`} target="_blank" rel="noopener noreferrer">{pin} ↗</a>
          <p className="mb-5 text-sm text-texto/60">Espelhe a guia do telão e mantenha esta aba para conduzir a partida.</p>
        </>}

        {room.status === 'ready' ? (
          <p className="text-lg sm:text-xl">{staff ? 'Tudo pronto para começar.' : 'Seu quarteto está conectado. Aguarde o professor.'}</p>
        ) : room.status === 'closed' ? (
          <>
            <h2 className="text-2xl font-bold italic">{room.completed ? 'Resultado final' : 'Partida encerrada'}</h2>
            {!room.completed && <p className="mt-3 text-texto/60">Encerrada sem premiação final.</p>}
            <ol className="mt-4 space-y-2.5">
              {room.standings?.map(row => (
                <li key={row.teamId} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#2B2D4A]/65 p-4">
                  <strong className="text-azul">{row.place}º</strong>
                  <span className="flex-1">{row.name} · {row.correct} acertos</span>
                  <strong>+{row.points} pts</strong>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <>
            {tournament && <p className="mb-3 text-xs sm:text-sm text-azul font-medium">{tournament.roundLabel} · Pergunta {tournament.question} de 5{tournament.tiebreak ? ' · Desempate' : ''}</p>}

            <h2 className="text-[1.6rem] sm:text-3xl font-semibold italic text-white leading-[1.2] tracking-tight">
              {room.item?.title}
            </h2>

            {room.item?.type === 'slide' ? (
              <p className="mt-5 whitespace-pre-wrap text-base sm:text-lg leading-relaxed text-white/90">{room.item.text}</p>
            ) : (
              <>
                <div className="mt-6 flex flex-col gap-3">
                  {room.item?.options.map((option, index) => {
                    const isCorrect = room.revealed && room.item.correct === index
                    const isWrongChosen = room.revealed && chosenOption === index && room.item.correct !== index
                    const isPickedPending = !room.revealed && chosenOption === index

                    const dotClass = isCorrect
                      ? 'bg-[#226B3E] border-[#3FD08A]/50'
                      : isWrongChosen
                        ? 'bg-[#6B2230] border-[#FF6B6B]/50'
                        : isPickedPending
                          ? 'bg-[#0651C3] border-white/30'
                          : 'bg-white/[0.16] border-white/10'

                    return (
                      <button
                        key={index}
                        type="button"
                        className={`slark-live-option w-full rounded-[28px] bg-[#2C2E4B]/85 border pl-6 pr-2.5 py-2.5 min-h-[60px] flex items-center justify-between gap-4 text-left transition active:scale-[0.99] disabled:cursor-default ${
                          isCorrect
                            ? 'border-[#3FD08A]/35'
                            : isWrongChosen
                              ? 'border-[#FF6B6B]/35'
                              : isPickedPending
                                ? 'border-[#0651C3]/60'
                                : 'border-white/10 hover:bg-[#353759]/90'
                        }`}
                        disabled={staff || !canAnswer || busy}
                        onClick={() => void perform(async () => {
                          await liveRequest('answer', { pin, token, option: index })
                          setSelectedByIndex(prev => ({ ...prev, [room.index]: index }))
                          setRoom(current => ({ ...current, answered: true }))
                        })}
                      >
                        <span className="text-[17px] sm:text-lg font-medium italic text-white leading-snug py-1">
                          {option}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`shrink-0 w-11 h-11 rounded-full border transition-colors ${dotClass}`}
                        />
                      </button>
                    )
                  })}
                </div>

                {/* Timer circular centralizado (igual ao mockup) */}
                <div className="mt-6 flex flex-col items-center gap-2">
                  {room.openedAt && !room.revealed ? (
                    <div
                      aria-label={`Tempo restante: ${seconds} segundos`}
                      className="w-12 h-12 rounded-full bg-[#2C2E4B]/85 border border-white/10 flex items-center justify-center text-white text-sm font-medium tabular-nums"
                    >
                      {seconds}
                    </div>
                  ) : !room.openedAt && !room.revealed ? (
                    <p className="text-xs sm:text-sm text-texto/60">Aguarde a abertura da pergunta</p>
                  ) : null}

                  {room.answered && !room.revealed && !staff && (
                    <p role="status" className="text-xs sm:text-sm font-medium text-azul">
                      Respondido! Aguardando revelação…
                    </p>
                  )}
                </div>

                {room.revealed && room.item?.explanation && (
                  <p className="mt-5 rounded-2xl bg-white/[0.04] border border-white/10 p-4 text-sm text-texto/75 leading-relaxed">
                    {room.item.explanation}
                  </p>
                )}
              </>
            )}

            {!staff && tournament?.own && (
              <p className="mt-5 text-center text-xs sm:text-sm text-texto/60">
                {tournament.own.label} · {tournament.own.status === 'eliminated' ? 'Seu quarteto foi eliminado. Acompanhe pelo telão.' : tournament.own.status === 'qualified' ? 'Classificado! Aguarde a próxima fase.' : 'Combine a resposta com seu quarteto.'}
              </p>
            )}
          </>
        )}

        {staff && room.status !== 'closed' && <div className="mt-6 flex flex-wrap gap-3">
          {room.status === 'ready' ? <button className={button} disabled={busy} onClick={() => void perform(() => control('start'))}>Iniciar partida</button> : <>
            {room.item?.type === 'quiz' && !room.openedAt && <button className={button} disabled={busy || waiting} onClick={() => void perform(() => control('open'))}>Abrir pergunta</button>}
            {room.item?.type === 'quiz' && room.openedAt && !room.revealed && <button className={button} disabled={busy} onClick={() => void perform(() => control('reveal'))}>Revelar resposta</button>}
            {(room.revealed || room.item?.type === 'slide') && <button className={button} disabled={busy || waiting} onClick={() => void perform(() => control(tournament?.phase === 'round-complete' ? 'advance-round' : 'next'))}>{waiting ? `Próximo item em ${Math.ceil((room.nextQuestionAt-now)/1000)}s` : tournament?.phase === 'round-complete' ? 'Avançar fase' : 'Próximo item / finalizar'}</button>}
          </>}
          <button className="rounded-full border border-red-400/40 px-4 py-3 text-sm text-red-400" disabled={busy} onClick={() => { if(window.confirm('Encerrar esta partida sem premiação final?')) void perform(() => control('close')) }}>Encerrar partida</button>
        </div>}

        {staff && <details className="mt-7"><summary className="cursor-pointer font-semibold">Quartetos e códigos fixos</summary><div className="mt-4 grid gap-3 sm:grid-cols-2">{room.teams.map(team => <div className="rounded-xl border p-4" key={team.id}><strong>{team.name}</strong><p className="mt-2 text-xl tracking-widest text-azul">{team.code}</p><p className="mt-2 text-xs text-texto/60">{team.members?.map(member => member.name).join(' · ')}</p><p className="mt-2 text-sm">{team.joined ? 'Conectado ✓' : 'Aguardando entrada'}</p></div>)}</div></details>}
      </section>
    )}
  </div>
}
