import { SlarkLoading } from '../components/SlarkLoading'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { HOME_POR_PERFIL } from '../lib/rotasPorPerfil'
import { ArrowRight, Loader2, CheckCircle2 } from 'lucide-react'
import LogoSlark from '../components/LogoSlark'
import '../styles/slark-login.css'

const EMAIL_DEMO_SUFIXO = '@slarkdemo.com.br'

// Fundo azul profundo com feixe diagonal luminoso —
// no mobile cruza o cartão central; no desktop rasga do topo-esquerdo ao brilho celeste na base direita.
function FundoLogin() {
  return (
    <div className="login-universe" aria-hidden="true">
      <div className="login-beam login-beam-glow" />
      <div className="login-beam login-beam-core" />
      <div className="login-beam login-beam-edge" />
      <div className="login-desktop-wash" />
    </div>
  )
}

// Input em pílula + botão circular de enviar (branco no mobile, vidro fosco no desktop).
function CampoComBotao({ tipo = 'text', label, valor, onChange, placeholder, carregando, autoFocus }) {
  return (
    <div className="mt-2 lg:mt-0">
      {label && (
        <label className="login-field-label block lg:hidden text-xs font-bold tracking-tight mb-2 pl-1">
          {label}
        </label>
      )}
      <div className="flex items-center gap-2.5 lg:gap-4">
        <input
          aria-label={tipo === 'email' ? 'Seu e-mail' : 'Sua senha'}
          autoComplete={tipo === 'email' ? 'email' : 'current-password'}
          type={tipo}
          required
          autoFocus={autoFocus}
          value={valor}
          onChange={onChange}
          placeholder={placeholder}
          className="login-pill-input flex-1 min-w-0 h-14 lg:h-[68px] px-5 lg:px-7 text-[15px] lg:text-[1.2rem] rounded-full transition"
        />
        <button
          type="submit"
          disabled={carregando}
          aria-label="Continuar"
          aria-busy={carregando}
          className="login-submit-circle shrink-0 w-14 h-14 lg:w-[68px] lg:h-[68px] rounded-full flex items-center justify-center transition disabled:opacity-60 active:scale-95"
        >
          {carregando ? <Loader2 size={24} className="animate-spin" /> : <ArrowRight size={24} strokeWidth={2} />}
        </button>
      </div>
    </div>
  )
}

export default function Login() {
  const { entrar, sessao, perfil, carregando: preparandoAcesso, erroAuth, tentarNovamente, sair } = useAuth()
  const navigate = useNavigate()

  // Redirect only after React has committed the shared session AND profile.
  useEffect(() => {
    if (!preparandoAcesso && sessao && perfil && HOME_POR_PERFIL[perfil.perfil]) {
      navigate(HOME_POR_PERFIL[perfil.perfil], { replace: true })
    }
  }, [preparandoAcesso, sessao, perfil, navigate])

  // A tela de login tem identidade visual própria (degradê escuro fixo) e não
  // deve mudar com o tema claro/escuro do resto do app — força o fundo do
  // <body> pra escuro enquanto essa tela estiver montada, e devolve ao sair.
  useEffect(() => {
    const anterior = document.body.style.background
    document.body.style.background = '#021244'
    return () => { document.body.style.background = anterior }
  }, [])

  // etapa: 'email' -> 'senha' (conta existente) -> 'criar_senha' (convite pendente)
  const [etapa, setEtapa] = useState('email')
  const [email, setEmail] = useState('')
  const [nomeConvite, setNomeConvite] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [carregando, setCarregando] = useState(false)

  const ehEmailDemo = email.trim().toLowerCase().endsWith(EMAIL_DEMO_SUFIXO)

  async function continuarComEmail(e) {
    e.preventDefault()
    setErro('')
    setCarregando(true)
    try {
      const emailNormalizado = email.trim().toLowerCase()
      const { data, error } = await supabase.rpc('verificar_email', { p_email: emailNormalizado })
      if (error) throw error
      const resultado = data?.[0]
      if (resultado?.situacao === 'tem_conta') {
        setEtapa('senha')
      } else if (resultado?.situacao === 'convite_pendente') {
        setNomeConvite(resultado.nome || '')
        setEtapa('criar_senha')
      } else {
        setErro('Não encontramos esse e-mail. Peça para seu professor ou diretor te cadastrar antes.')
      }
    } catch (err) {
      console.error(err)
      setErro('Não conseguimos verificar esse e-mail agora. Tente novamente.')
    } finally {
      setCarregando(false)
    }
  }

  async function entrarComSenha(e) {
    e.preventDefault()
    setErro('')
    setCarregando(true)
    try {
      const { error } = await entrar(email.trim().toLowerCase(), senha)
      if (error) throw error
    } catch (err) {
      setErro(['PROFILE_LOAD_FAILED', 'SESSION_NOT_READY'].includes(err.code) ? err.message : 'E-mail ou senha incorretos. Tente novamente.')
    } finally {
      setCarregando(false)
    }
  }

  async function criarSenha(e) {
    e.preventDefault()
    setErro('')
    if (senha.length < 6) {
      setErro('A senha precisa ter pelo menos 6 caracteres.')
      return
    }
    if (senha !== confirmarSenha) {
      setErro('As senhas não são iguais.')
      return
    }
    setCarregando(true)
    try {
      const emailNormalizado = email.trim().toLowerCase()
      const { error: erroCriar } = await supabase.rpc('criar_conta_aluno', { p_email: emailNormalizado, p_senha: senha })
      if (erroCriar) throw erroCriar

      const { error } = await entrar(emailNormalizado, senha)
      if (error) throw error
    } catch (err) {
      console.error(err)
      setErro(err.message?.includes('já existe') ? err.message : 'Não foi possível criar sua senha. Tente novamente.')
    } finally {
      setCarregando(false)
    }
  }

  async function esqueciSenha() {
    setErro('')
    setAviso('')
    if (ehEmailDemo) {
      setAviso('Contas de demonstração não podem redefinir senha. Use a senha demo informada pela equipe Slark.')
      return
    }
    setCarregando(true)
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase())
      if (error) throw error
      setAviso('Enviamos um link de redefinição de senha para o seu e-mail.')
    } catch (err) {
      console.error(err)
      setErro('Não foi possível enviar o e-mail de redefinição agora.')
    } finally {
      setCarregando(false)
    }
  }

  function voltar() {
    setEtapa('email')
    setSenha('')
    setConfirmarSenha('')
    setErro('')
    setAviso('')
  }

  return (
    <div className="slark-login min-h-[100svh] w-full relative font-display overflow-hidden text-[#FFFFFF]" style={{ '--c-onbg': '255 255 255' }}>
      <FundoLogin />

      <div className="relative z-10 min-h-[100svh] w-full flex flex-col lg:grid lg:grid-cols-2">
        {/* Desktop · Coluna esquerda sobre o degradê cru */}
        <div className="hidden lg:flex flex-col justify-end p-12 xl:p-16">
          <p className="text-[clamp(2.4rem,3.6vw,3.75rem)] font-extralight text-white leading-[1.12] tracking-[-0.04em] max-w-[14ch]">
            O método que<br />enxerga cada aluno.
          </p>
        </div>

        {/* Coluna principal (mobile centralizado · desktop metade direita em vidro de altura inteira) */}
        <div className="login-right-pane flex-1 flex flex-col justify-between w-full max-w-[420px] lg:max-w-none mx-auto px-6 pt-12 sm:pt-14 pb-8 lg:min-h-[100svh] lg:px-12 xl:px-16 lg:py-10 xl:py-12">
          {/* Topo: Conheça a SLARK */}
          <Link to="/" aria-label="Voltar ao início da Slark" className="login-header-brand block group">
            <span className="block text-[2.55rem] sm:text-[2.85rem] lg:text-[clamp(3rem,4.7vw,4.5rem)] font-semibold tracking-[-0.045em] leading-[0.95] text-white/80 lg:text-white group-hover:text-white transition">
              Conheça a
            </span>
            <LogoSlark className="w-[248px] sm:w-[276px] lg:w-full lg:max-w-[460px] h-auto text-white mt-2 lg:mt-3" />
          </Link>

          {/* Mobile: cartão de vidro arredondado · Desktop: bloco inferior do painel de vidro */}
          <div className="login-glass-card my-6 lg:my-0 flex flex-col justify-between lg:justify-end p-6 sm:p-8 lg:p-0">
            <div className="lg:mb-3.5">
              {etapa === 'email' && (
                <>
                  <h1 className="text-[1.75rem] sm:text-[1.95rem] lg:text-[1.75rem] font-bold italic lg:font-normal lg:not-italic text-white lg:text-white/95 tracking-[-0.03em] leading-tight">
                    Faça Log-in
                  </h1>
                  <p className="mt-2.5 text-[15px] text-white/85 font-light leading-snug max-w-[26ch] lg:hidden">
                    Digite seu e-mail de acesso para continuar
                  </p>
                </>
              )}

              {etapa === 'senha' && (
                <>
                  <h1 className="text-[1.75rem] sm:text-[1.95rem] lg:text-[1.75rem] font-bold italic lg:font-normal lg:not-italic text-white lg:text-white/95 tracking-[-0.03em] leading-tight">
                    Digite sua senha
                  </h1>
                  <p className="mt-2 text-[14px] text-white/85 lg:text-[#04153F]/80 font-light lg:font-medium truncate">
                    {email}
                  </p>
                </>
              )}

              {etapa === 'criar_senha' && (
                <>
                  <h1 className="text-[1.65rem] sm:text-[1.85rem] lg:text-[1.75rem] font-bold italic lg:font-normal lg:not-italic text-white lg:text-white/95 tracking-[-0.03em] leading-tight">
                    Olá{nomeConvite ? `, ${nomeConvite.split(' ')[0]}` : ''}!
                  </h1>
                  <p className="mt-2 text-[15px] text-white/85 lg:text-[#04153F]/80 font-light lg:font-medium leading-snug">
                    Crie uma senha para ativar seu acesso
                  </p>
                </>
              )}
            </div>

            <div className="mt-12 lg:mt-0">
              {!preparandoAcesso && !sessao && etapa === 'email' && (
                <form onSubmit={continuarComEmail}>
                  <CampoComBotao
                    tipo="email"
                    label="E-mail"
                    valor={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seuemail@slark.com"
                    carregando={carregando}
                    autoFocus
                  />
                </form>
              )}

              {!preparandoAcesso && !sessao && etapa === 'senha' && (
                <form onSubmit={entrarComSenha}>
                  <CampoComBotao
                    tipo="password"
                    label="Senha"
                    valor={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder="Sua senha"
                    carregando={carregando}
                    autoFocus
                  />
                  <div className="mt-3.5 flex items-center justify-between gap-2 text-xs lg:text-sm">
                    <button type="button" onClick={voltar} className="rounded-full bg-[#04153F]/60 lg:bg-[#04153F]/12 border border-white/15 lg:border-[#04153F]/20 px-3.5 py-1.5 text-white/90 lg:text-[#031032] hover:bg-[#04153F]/80 lg:hover:bg-[#04153F]/20 font-medium transition">
                      Trocar e-mail
                    </button>
                    <button type="button" onClick={esqueciSenha} className="rounded-full bg-[#04153F]/60 lg:bg-[#04153F]/12 border border-white/15 lg:border-[#04153F]/20 px-3.5 py-1.5 text-white/95 lg:text-[#031032] hover:bg-[#04153F]/80 lg:hover:bg-[#04153F]/20 font-medium transition">
                      Esqueci minha senha
                    </button>
                  </div>
                </form>
              )}

              {!preparandoAcesso && !sessao && etapa === 'criar_senha' && (
                <form onSubmit={criarSenha} className="space-y-3">
                  <input
                    type="password"
                    required
                    autoFocus
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="login-pill-input w-full h-14 px-6 rounded-full text-[15px] lg:text-base transition"
                  />
                  <input
                    type="password"
                    required
                    value={confirmarSenha}
                    onChange={(e) => setConfirmarSenha(e.target.value)}
                    placeholder="Repita a senha"
                    className="login-pill-input w-full h-14 px-6 rounded-full text-[15px] lg:text-base transition"
                  />
                  <button
                    type="submit"
                    disabled={carregando}
                    className="login-submit-circle w-full h-14 rounded-full font-semibold text-sm lg:text-base transition disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {carregando ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                    {carregando ? 'Criando…' : 'Criar senha e entrar'}
                  </button>
                  <button type="button" onClick={voltar} className="w-full rounded-full bg-[#04153F]/60 lg:bg-[#04153F]/12 border border-white/15 lg:border-[#04153F]/20 py-2 text-xs lg:text-sm text-white/90 lg:text-[#031032] hover:bg-[#04153F]/80 lg:hover:bg-[#04153F]/20 font-medium transition">
                    Trocar e-mail
                  </button>
                </form>
              )}

              {preparandoAcesso && <SlarkLoading compact />}
              {erroAuth && !preparandoAcesso && (
                <div className="space-y-3">
                  <p role="alert" className="text-xs sm:text-sm leading-relaxed text-white bg-[#04143D]/75 border border-white/20 px-4 py-3 rounded-2xl">
                    {erroAuth}
                  </p>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => { setErro(''); tentarNovamente() }}
                      className="rounded-full bg-white text-[#04143D] font-semibold px-4 py-2.5 text-xs"
                    >
                      Tentar novamente
                    </button>
                    <button type="button" onClick={sair} className="login-card-link text-xs underline underline-offset-4">
                      Voltar ao login
                    </button>
                  </div>
                </div>
              )}
              {erro && !erroAuth && (
                <p role="alert" className="mt-3 text-xs sm:text-sm text-white bg-[#7A1828]/85 backdrop-blur-md border border-red-200/30 px-4 py-3 rounded-2xl">
                  {erro}
                </p>
              )}
              {aviso && (
                <p role="status" className="mt-3 text-xs sm:text-sm text-white bg-[#0B4A34]/85 backdrop-blur-md border border-white/20 px-4 py-3 rounded-2xl">
                  {aviso}
                </p>
              )}

              {/* Rodapé Desktop centralizado logo abaixo do campo */}
              <p className="hidden lg:block mt-5 text-center text-[13px] font-medium text-[#031032]">
                Quer ser Slark?{' '}
                <a
                  href="https://wa.me/5511945699915"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#031032] hover:underline underline-offset-4 font-semibold"
                >
                  Entre em contato.
                </a>
              </p>
            </div>
          </div>

          {/* Rodapé Mobile: slogan e contato */}
          <footer className="lg:hidden text-center pb-1">
            <p className="text-[1.18rem] sm:text-[1.3rem] font-light italic text-white/95 tracking-[-0.02em] leading-snug">
              O método que enxerga cada aluno.
            </p>
            <p className="mt-4 text-xs sm:text-[13px] text-white/75">
              Quer ser Slark?{' '}
              <a
                href="https://wa.me/5511945699915"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white/95 underline underline-offset-4 hover:text-white font-normal"
              >
                Entre em contato.
              </a>
            </p>
          </footer>
        </div>
      </div>
    </div>
  )
}
