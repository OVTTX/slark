// Cartão de estatística no estilo "vidro" (glassmorphism) da nova identidade Slark:
// fundo translúcido com desfoque, borda fina de luz e um selo com o ícone no canto.
// No mobile ele fica mais baixo e com o valor maior, seguindo as telas do app.
export default function StatCard({ icon: Icon, label, value, sub, valorCor = 'text-white' }) {
  return (
    <div className="slark-panel slark-stat relative rounded-[26px] bg-white/[0.045] backdrop-blur-xl border border-white/10 p-5 sm:p-7 min-h-[148px] sm:min-h-[180px] flex flex-col justify-between gap-3 overflow-hidden">
      <div className="absolute -top-10 -right-10 w-28 h-28 rounded-full bg-azul/10 blur-2xl" />
      <div className="relative flex items-start justify-between gap-3">
        <span className="slark-stat-label text-[13px] sm:text-sm text-texto/60">{label}</span>
        {Icon && (
          <span className="slark-stat-icon shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center text-white/90">
            <Icon size={16} />
          </span>
        )}
      </div>
      <div>
        <div className={`slark-stat-value relative text-[2rem] sm:text-4xl font-bold leading-none ${valorCor}`}>{value}</div>
        {sub && <div className="relative mt-2 text-[11px] sm:text-xs text-texto/45 leading-snug">{sub}</div>}
      </div>
    </div>
  )
}
