export const PADRAO = Object.freeze({ skin: 'slark', texto: 'padrao', moldura: 'padrao', fonte: 'padrao' })
export const CATALOGO = [
  { id:'slark', tipo:'skin', nome:'Slark Original', pontos:0, cor:'#0651C3', fundo:'#000026', descricao:'O seu universo em azul-noite.' },
  { id:'noir', tipo:'skin', nome:'Noir', pontos:0, cor:'#D1D1D1', fundo:'#000000', descricao:'Preto puro. Texto cinza-claro. O essencial em foco.' },
  { id:'aurora', tipo:'skin', nome:'Aurora', pontos:100, cor:'#3FD08A', fundo:'#052823', descricao:'Novas conexões em verde e azul.' },
  { id:'oceano', tipo:'skin', nome:'Oceano', pontos:300, cor:'#45BDEB', fundo:'#051C35', descricao:'Azul profundo para explorar ideias.' },
  { id:'ametista', tipo:'skin', nome:'Ametista', pontos:750, cor:'#BF88FF', fundo:'#200E38', descricao:'Uma atmosfera violeta para criar.' },
  { id:'rosa', tipo:'skin', nome:'Rosa Nebulosa', pontos:450, cor:'#F4A5D0', fundo:'#210F23', descricao:'Rosa e ameixa para iluminar suas ideias.' },
  { id:'solar', tipo:'skin', nome:'Pôr do Sol', pontos:600, cor:'#FFBD8F', fundo:'#26130F', descricao:'Terracota e laranja no ritmo de novas descobertas.' },
  { id:'floresta', tipo:'skin', nome:'Floresta', pontos:900, cor:'#96D7A7', fundo:'#0D2019', descricao:'Verde-musgo e tons naturais para se concentrar.' },
  { id:'cosmos', tipo:'skin', nome:'Cosmos', pontos:1200, cor:'#BDB5FF', fundo:'#14102C', descricao:'Índigo e lavanda para explorar além do óbvio.' },
  { id:'grafite', tipo:'skin', nome:'Grafite', pontos:1800, cor:'#C3D1DC', fundo:'#14171B', descricao:'Carvão e prata em uma edição minimalista.' },
  { id:'rubi', tipo:'skin', nome:'Rubi', pontos:2100, cor:'#FFA4B8', fundo:'#250E18', descricao:'Vinho e rubi para celebrar sua trajetória.' },
  { id:'ouro', tipo:'skin', nome:'Slark Gold', pontos:1500, cor:'#8A6318', fundo:'#FFFCF5', descricao:'Edição especial em branco, marfim e dourado.' },
  { id:'padrao', tipo:'texto', nome:'Texto original', pontos:0, cor:'#FFFFFF' },
  { id:'gelo', tipo:'texto', nome:'Gelo', pontos:100, cor:'#BDEEFF' },
  { id:'azul', tipo:'texto', nome:'Azul celeste', pontos:300, cor:'#9BC5FF' },
  { id:'dourado', tipo:'texto', nome:'Luz dourada', pontos:1000, cor:'#E8C878' },
  { id:'padrao', tipo:'fonte', nome:'Fonte original', pontos:0, cor:'#FFFFFF', fontFamily:'inherit', descricao:'A tipografia padrão da Slark.' },
  { id:'jakarta', tipo:'fonte', nome:'Plus Jakarta Sans', pontos:150, cor:'#BDEEFF', fontFamily:"'Plus Jakarta Sans', sans-serif", descricao:'Leitura limpa, moderna e equilibrada.' },
  { id:'clash', tipo:'fonte', nome:'Clash Display Variable', pontos:400, cor:'#9BC5FF', fontFamily:"'Clash Display', sans-serif", descricao:'Tipografia variável geométrica e marcante.' },
  { id:'syne', tipo:'fonte', nome:'Syne', pontos:800, cor:'#BF88FF', fontFamily:"'Syne', sans-serif", descricao:'Traço futurista e expressivo para destacar títulos.' },
  { id:'mono', tipo:'fonte', nome:'JetBrains Mono', pontos:1200, cor:'#3FD08A', fontFamily:"'JetBrains Mono', monospace", descricao:'Estilo técnico e preciso inspirado em código.' },
  { id:'padrao', tipo:'moldura', nome:'Sem moldura', pontos:0, cor:'#7182A3' },
  { id:'orbita', tipo:'moldura', nome:'Órbita', pontos:200, cor:'#6FA8FF' },
  { id:'constelacao', tipo:'moldura', nome:'Constelação', pontos:500, cor:'#BF88FF' },
  { id:'ouro', tipo:'moldura', nome:'Moldura Gold', pontos:1500, cor:'#C79D42' },
]
export function ehVtx(perfil) {
  return /vtx/i.test(`${perfil?.nome || ''} ${perfil?.email || ''}`)
}
export function acessoCompleto(perfil) {
  return ['admin_slark', 'professor', 'diretor'].includes(perfil?.perfil) || ehVtx(perfil)
}
export function podeUsar(item, pontos = 0, completo = false, perfil = null) {
  if (!item) return false
  if (item.tipo === 'fonte' && item.id !== 'padrao' && ehVtx(perfil)) return false
  return completo || Math.max(0, Number(pontos) || 0) >= item.pontos
}
export function preferenciasValidas(preferencias, pontos, completo, perfil = null) {
  return Object.fromEntries(Object.entries(PADRAO).map(([tipo, fallback]) => {
    const item = CATALOGO.find(i => i.tipo === tipo && i.id === preferencias?.[tipo])
    return [tipo, podeUsar(item, pontos, completo, perfil) ? item.id : fallback]
  }))
}
export function progressoNivel(pontos) {
  const total = Math.max(0, Number(pontos) || 0)
  return { nivel: Math.floor(total / 100) + 1, progresso: total % 100, faltam: 100 - total % 100 }
}
