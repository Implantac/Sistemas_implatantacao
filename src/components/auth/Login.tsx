import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, AlertCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface LoginProps {
  notice?: string;
}

export const Login: React.FC<LoginProps> = ({ notice }) => {
  const { signIn, resetPassword, applyPasswordReset } = useAuth();
  const AUTH_TOKEN_STORAGE_KEY = 'authToken';
  const REMEMBERED_EMAIL_STORAGE_KEY = 'rememberedEmail';
  const [mode, setMode] = useState<'login' | 'requestReset' | 'applyReset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [confirmResetPassword, setConfirmResetPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  const getLoginErrorMessage = (value: unknown) => {
    const rawMessage = value instanceof Error ? value.message : '';

    switch (rawMessage) {
      case 'Invalid email or password':
        return 'Email ou senha incorretos.';
      case 'Account is deactivated':
        return 'Sua conta esta desativada. Fale com o suporte.';
      case 'Too many requests':
        return 'Muitas tentativas de login. Aguarde alguns minutos e tente novamente.';
      case 'Failed to login':
        return 'Nao foi possivel entrar agora. Tente novamente em instantes.';
      case 'Email is required':
        return 'Informe um email valido.';
      case 'Password and confirmation are required':
        return 'Preencha e confirme a nova senha.';
      case 'Passwords do not match':
        return 'As senhas informadas nao coincidem.';
      case 'Password must be at least 8 characters long':
        return 'A nova senha deve ter pelo menos 8 caracteres.';
      case 'Reset token is required':
        return 'Informe o token de redefinicao.';
      case 'Reset token is invalid or expired':
        return 'O token de redefinicao expirou ou e invalido.';
      case 'Failed to request password reset':
        return 'Nao foi possivel iniciar a recuperacao de senha.';
      case 'Failed to reset password':
        return 'Nao foi possivel redefinir a senha.';
      default:
        return rawMessage || 'Nao foi possivel autenticar. Verifique seus dados e tente novamente.';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();

    setIsLoading(true);
    setError('');
    setSuccess('');

    try {
      if (mode === 'requestReset') {
        if (!normalizedEmail) {
          setError('Informe um email valido.');
          return;
        }

        await resetPassword(normalizedEmail);
        setSuccess('Instrucoes de recuperacao enviadas para seu email.');
        setMode('login');
      } else if (mode === 'applyReset') {
        if (!resetToken.trim() || !resetPasswordValue.trim() || !confirmResetPassword.trim()) {
          setError('Preencha e confirme a nova senha.');
          return;
        }

        if (resetPasswordValue.length < 8) {
          setError('A nova senha deve ter pelo menos 8 caracteres.');
          return;
        }
        if (resetPasswordValue !== confirmResetPassword) {
          setError('As senhas informadas nao coincidem.');
          return;
        }
        await applyPasswordReset(resetToken.trim(), resetPasswordValue);
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('resetToken');
        window.history.replaceState(null, '', cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
        setMode('login');
        setPassword('');
        setResetPasswordValue('');
        setConfirmResetPassword('');
        setResetToken('');
        setSuccess('Senha redefinida com sucesso. Entre com sua nova senha.');
      } else {
        if (!normalizedEmail || !password.trim()) {
          setError('Por favor, preencha todos os campos.');
          return;
        }

        await signIn(normalizedEmail, password);
        if (rememberMe) {
          localStorage.setItem(REMEMBERED_EMAIL_STORAGE_KEY, normalizedEmail);
        } else {
          localStorage.removeItem(REMEMBERED_EMAIL_STORAGE_KEY);
        }
      }
    } catch (err) {
      setError(getLoginErrorMessage(err));
      localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    const rememberedEmail = localStorage.getItem(REMEMBERED_EMAIL_STORAGE_KEY);
    if (rememberedEmail) {
      setEmail(rememberedEmail);
      setRememberMe(true);
    }
  }, []);

  React.useEffect(() => {
    const url = new URL(window.location.href);
    const tokenFromUrl = url.searchParams.get('resetToken');
    if (tokenFromUrl) {
      setResetToken(tokenFromUrl);
      setMode('applyReset');
      setSuccess('Token de redefinicao detectado. Defina sua nova senha.');
    }
  }, []);

  const titleByMode = {
    login: 'Fazer Login',
    requestReset: 'Recuperar Senha',
    applyReset: 'Redefinir Senha'
  } as const;

  const descriptionByMode = {
    login: 'Use seu email corporativo e a senha cadastrada no ambiente.',
    requestReset: 'Informe seu email para gerar um link seguro de redefinicao.',
    applyReset: 'Defina uma nova senha para concluir a recuperacao da conta.'
  } as const;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-accent/20 to-purple-500/20 rounded-full blur-3xl animate-float"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-blue-500/20 to-accent/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }}></div>
      </div>
      
      <div className="w-full max-w-md">
        <div className="text-center mb-10 animate-slideInFromTop">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-primary via-accent to-secondary rounded-3xl shadow-2xl mb-6 animate-glow">
            <span className="text-white font-bold text-2xl">USE</span>
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary via-accent to-secondary bg-clip-text text-transparent mb-3">
            IMPLANTACAO USE SISTEMAS
          </h1>
          <p className="text-gray-600 dark:text-gray-300 text-lg font-medium">Sistema Enterprise de Acompanhamento de Implantacoes</p>
        </div>

        <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-xl rounded-3xl shadow-2xl border border-gray-200/50 dark:border-gray-700/50 p-10 animate-scaleIn">
          <div className="mb-8 text-center">
            <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-3">{titleByMode[mode]}</h2>
            <p className="text-gray-600 dark:text-gray-300 text-lg">{descriptionByMode[mode]}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            {notice && (
              <div className="flex items-center space-x-3 p-4 bg-gradient-to-r from-blue-50 to-blue-100 border-2 border-blue-200 rounded-2xl shadow-lg">
                <AlertCircle size={20} className="text-blue-600" />
                <span className="text-base font-medium text-blue-900">{notice}</span>
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-base font-semibold text-gray-700 dark:text-gray-300 mb-3">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  className="w-full pl-12 pr-4 py-4 border-2 border-gray-300 dark:border-gray-600 rounded-2xl focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all duration-300 bg-white/90 dark:bg-gray-700/90 backdrop-blur-sm text-gray-900 dark:text-white shadow-lg hover:shadow-xl"
                  placeholder="nome@empresa.com.br"
                  required={mode !== 'applyReset'}
                />
              </div>
              <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
                {mode === 'login'
                  ? 'O acesso respeita o perfil e as permissoes cadastradas para sua conta.'
                  : 'Usamos esse email para localizar a conta e gerar a redefinicao.'}
              </p>
            </div>

            {mode === 'login' && (
              <div>
                <label htmlFor="password" className="block text-base font-semibold text-gray-700 dark:text-gray-300 mb-3">
                  Senha
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    className="w-full pl-12 pr-12 py-4 border-2 border-gray-300 dark:border-gray-600 rounded-2xl focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all duration-300 bg-white/90 dark:bg-gray-700/90 backdrop-blur-sm text-gray-900 dark:text-white shadow-lg hover:shadow-xl"
                    placeholder="Digite sua senha"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-accent transition-all duration-300 hover:scale-110 p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-600"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'applyReset' && (
              <>
                <div>
                  <label htmlFor="resetToken" className="block text-base font-semibold text-gray-700 dark:text-gray-300 mb-3">
                    Token de redefinicao
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      id="resetToken"
                      type="text"
                      value={resetToken}
                      onChange={(e) => setResetToken(e.target.value)}
                      className="w-full pl-12 pr-4 py-4 border-2 border-gray-300 dark:border-gray-600 rounded-2xl focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all duration-300 bg-white/90 dark:bg-gray-700/90 backdrop-blur-sm text-gray-900 dark:text-white shadow-lg hover:shadow-xl"
                      placeholder="Cole o token recebido"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="resetPassword" className="block text-base font-semibold text-gray-700 dark:text-gray-300 mb-3">
                    Nova senha
                  </label>
                  <input
                    id="resetPassword"
                    type="password"
                    value={resetPasswordValue}
                    onChange={(e) => setResetPasswordValue(e.target.value)}
                    autoComplete="new-password"
                    className="w-full px-4 py-4 border-2 border-gray-300 dark:border-gray-600 rounded-2xl focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all duration-300 bg-white/90 dark:bg-gray-700/90 backdrop-blur-sm text-gray-900 dark:text-white shadow-lg hover:shadow-xl"
                    placeholder="Digite a nova senha"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="confirmResetPassword" className="block text-base font-semibold text-gray-700 dark:text-gray-300 mb-3">
                    Confirmar nova senha
                  </label>
                  <input
                    id="confirmResetPassword"
                    type="password"
                    value={confirmResetPassword}
                    onChange={(e) => setConfirmResetPassword(e.target.value)}
                    autoComplete="new-password"
                    className="w-full px-4 py-4 border-2 border-gray-300 dark:border-gray-600 rounded-2xl focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all duration-300 bg-white/90 dark:bg-gray-700/90 backdrop-blur-sm text-gray-900 dark:text-white shadow-lg hover:shadow-xl"
                    placeholder="Repita a nova senha"
                    required
                  />
                </div>
              </>
            )}

            {mode === 'login' && (
              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded-lg border-gray-300 text-accent focus:ring-accent w-5 h-5"
                  />
                  <span className="ml-3 text-base font-medium text-gray-600 dark:text-gray-300">Lembrar-me</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setMode('requestReset');
                    setError('');
                    setSuccess('');
                  }}
                  className="text-base text-accent hover:text-accent-dark transition-all duration-300 font-semibold hover:scale-105"
                >
                  Esqueci minha senha
                </button>
              </div>
            )}

            {error && (
              <div className="flex items-center space-x-3 p-4 bg-gradient-to-r from-red-50 to-red-100 border-2 border-red-200 rounded-2xl animate-shake shadow-lg">
                <AlertCircle size={20} className="text-danger animate-pulse" />
                <span className="text-base text-danger font-medium">{error}</span>
              </div>
            )}

            {success && (
              <div className="flex items-center space-x-3 p-4 bg-gradient-to-r from-emerald-50 to-emerald-100 border-2 border-emerald-200 rounded-2xl shadow-lg">
                <AlertCircle size={20} className="text-emerald-700" />
                <span className="text-base font-medium text-emerald-900">{success}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-accent via-accent-dark to-accent text-white py-4 px-6 rounded-2xl hover:from-accent-dark hover:via-accent hover:to-accent-dark disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 font-bold text-lg shadow-2xl hover:shadow-accent/30 transform hover:scale-105 active:scale-95"
            >
              {isLoading ? (
                <div className="flex items-center justify-center space-x-3">
                  <div className="w-6 h-6 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-lg">
                    {mode === 'login' ? 'Entrando...' : mode === 'requestReset' ? 'Gerando link...' : 'Redefinindo...'}
                  </span>
                </div>
              ) : (
                <span className="text-lg">
                  {mode === 'login'
                    ? 'Entrar no Sistema'
                    : mode === 'requestReset'
                      ? 'Gerar Link de Recuperacao'
                      : 'Salvar Nova Senha'}
                </span>
              )}
            </button>
          </form>

          <div className="mt-8 text-center space-y-3">
            <div className="text-sm text-gray-500 dark:text-gray-400">
              {mode === 'login' ? (
                <>
                  Nao tem uma conta? <button className="text-accent hover:text-accent-dark font-semibold transition-colors duration-300">Solicite seu acesso</button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setSuccess('');
                  }}
                  className="text-accent hover:text-accent-dark font-semibold transition-colors duration-300"
                >
                  Voltar para o login
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="text-center mt-10 text-sm text-gray-500 dark:text-gray-400 animate-slideInFromBottom">
          <p className="font-medium">© 2025 USE Sistemas Enterprise Platform. Todos os direitos reservados.</p>
          <p className="mt-2 text-accent font-semibold">Versao 3.0.0 - Sistema de Implantacao</p>
        </div>
      </div>
    </div>
  );
};

