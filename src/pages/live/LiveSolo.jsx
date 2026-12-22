import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { liveRequest } from '../../lib/slark-live'

export default function LiveSolo() {
  const [decks,setDecks]=useState(null)
  const [deck,setDeck]=useState(null)
  const [index,setIndex]=useState(0)
  const [chosen,setChosen]=useState(null)
  const [result,setResult]=useState(null)
  const [card,setCard]=useState(null)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  useEffect(() => {
    let active=true
    liveRequest('solo-catalog').then(value => {if(active)setDecks(value)}).catch(error => {if(active)setError(error.message)})
    return () => {active=false}
  },[])
  async function act(fn) {
    if(busy)return
    setBusy(true);setError('')
    try{await fn()}catch(error){setError(error.message)}finally{setBusy(false)}
  }
  const pillBtn='rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] px-5 py-2.5 text-sm text-white transition disabled:opacity-40'
  return <section className="slark-live-outline-card mt-5 sm:mt-7 max-w-2xl rounded-[28px] border border-white/15 bg-white/[0.02] p-5 sm:p-7">
    {!deck && <>
      <h2 className="text-lg sm:text-xl font-bold italic text-white">Live Solo</h2>
      <p className="mt-2 text-xs sm:text-sm text-texto/60 leading-relaxed">Revise suas trilhas com flashcards e quizzes. O bot é uma simulação de treino; esta prática não distribui pontos de competição.</p>
    </>}
    {error && <p className="mt-4 text-sm text-red-400" role="alert">{error}</p>}
    {!deck ? (
      <div className="mt-5 flex flex-col gap-3">
        {decks?.map(item => (
          <button
            className="group w-full flex items-center gap-2 text-left active:scale-[0.99] transition disabled:opacity-40"
            key={item.id}
            disabled={busy}
            onClick={() => void act(async () => {setDeck(await liveRequest('solo-deck',null,{deck:item.id}));setIndex(0);setChosen(null);setResult(null);setCard(null)})}
          >
            <span className="flex-1 rounded-[24px] bg-[#2B2D4A]/85 border border-white/10 px-5 py-3.5">
              <strong className="block text-sm sm:text-base font-bold italic text-white leading-snug">{item.title}</strong>
              <span className="mt-1 block text-xs text-texto/60">{item.chapter} · {item.total} perguntas</span>
            </span>
            <span className="shrink-0 w-12 h-12 rounded-full bg-[#2B2D4A]/85 border border-white/10 flex items-center justify-center text-white group-hover:bg-white/15 transition">
              <ArrowRight size={18} />
            </span>
          </button>
        ))}
        {decks && !decks.length && <p className="text-sm text-texto/60">O professor ainda não publicou práticas nas suas trilhas.</p>}
        {!decks && !error && <p className="text-sm text-texto/60">Carregando práticas…</p>}
      </div>
    ) : (
      <>
        <div className="flex items-center justify-between gap-2 text-xs text-azul font-medium">
          <span>{deck.title}</span>
          <span className="rounded-full bg-[#2B2D4A]/85 border border-white/10 px-3 py-1 text-white/80 tabular-nums">{index+1}/{deck.items.length}</span>
        </div>
        <h3 className="mt-4 text-[1.45rem] sm:text-2xl font-semibold italic text-white leading-[1.2] tracking-tight">
          {deck.items[index].title}
        </h3>
        <div className="mt-5 flex flex-col gap-3">
          {deck.items[index].options.map((option,i) => {
            const isCorrect = result?.answer === i
            const isWrongChosen = result && chosen === i && result.answer !== i
            const dotClass = isCorrect
              ? 'bg-[#226B3E] border-[#3FD08A]/50'
              : isWrongChosen
                ? 'bg-[#6B2230] border-[#FF6B6B]/50'
                : 'bg-white/[0.16] border-white/10'
            return (
              <button
                className={`slark-live-option w-full rounded-[28px] bg-[#2C2E4B]/85 border pl-6 pr-2.5 py-2.5 min-h-[60px] flex items-center justify-between gap-4 text-left transition active:scale-[0.99] disabled:cursor-default ${
                  isCorrect ? 'border-[#3FD08A]/35' : isWrongChosen ? 'border-[#FF6B6B]/35' : 'border-white/10 hover:bg-[#353759]/90'
                }`}
                key={i}
                disabled={busy || !!result || !!card}
                onClick={() => void act(async () => {
                  setChosen(i)
                  setResult(await liveRequest('solo-answer',{deckId:deck.id,index,option:i}))
                })}
              >
                <span className="text-[16px] sm:text-lg font-medium italic text-white leading-snug py-1">{option}</span>
                <span aria-hidden="true" className={`shrink-0 w-11 h-11 rounded-full border transition-colors ${dotClass}`} />
              </button>
            )
          })}
        </div>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <button className={pillBtn} disabled={busy || !!card || !!result} onClick={() => void act(async () => setCard(await liveRequest('solo-card',null,{deck:deck.id,index:String(index)})))}>Virar flashcard</button>
          <button className={pillBtn} onClick={() => {setDeck(null);setChosen(null);setResult(null);setCard(null)}}>Voltar às práticas</button>
        </div>
        {(card || result) && (
          <div role="status" className="mt-5 rounded-[24px] border border-white/10 bg-[#2B2D4A]/65 p-5">
            <strong className="text-white">{card ? card.back : result.correct ? 'Você acertou!' : 'Vamos revisar.'}</strong>
            <p className="mt-2 text-sm text-texto/70 leading-relaxed">{card?.explanation || result.explanation}</p>
            {result && <p className="mt-2 text-xs text-texto/60">Bot de treino: {result.botCorrect ? 'acertou' : 'errou'}.</p>}
            <button
              className="mt-4 rounded-full bg-[#0651C3] hover:bg-[#1764d9] px-5 py-2.5 text-sm font-semibold text-white transition"
              onClick={() => {if(index<deck.items.length-1)setIndex(index+1);else setDeck(null);setChosen(null);setResult(null);setCard(null)}}
            >
              {index<deck.items.length-1 ? 'Próximo item' : 'Concluir prática'}
            </button>
          </div>
        )}
      </>
    )}
  </section>
}
