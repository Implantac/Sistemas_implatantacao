import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, Shield, AlertCircle } from 'lucide-react';

interface LoginProps {
  onLogin: (user: { name: string; email: string; role: string }) => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  // Credenciais válidas
  const validCredentials = {
    email: 'etcsuporte889@gmail.com',
    password: 'Use1235Use',
    user: {
      id: 'admin_001',
      name: 'Administrador ETC',
      email: 'etcsuporte889@gmail.com',
      role: 'admin_saas',
      avatar: 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=150&h=150&dpr=1',
      companyId: 'saas_company',
      permissions: ['all'],
      isActive: true,
      lastLogin: new Date().toISOString(),
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: new Date().toISOString()
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email.trim() || !password.trim()) {
      setError('Por favor, preencha todos os campos.');
      return;
    }

    setIsLoading(true);
    setError('');

    // Simular delay de autenticação
    await new Promise(resolve => setTimeout(resolve, 1500));

    if (email === validCredentials.email && password === validCredentials.password) {
      if (rememberMe) {
        localStorage.setItem('rememberedEmail', email);
      }
      onLogin(validCredentials.user);
    } else {
      setError('Email ou senha incorretos. Tente novamente.');
    }

    setIsLoading(false);
  };

  const fillDemoCredentials = () => {
    setEmail(validCredentials.email);
    setPassword(validCredentials.password);
    setError('');
  };

  // Load remembered email on component mount
  React.useEffect(() => {
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    if (rememberedEmail) {
      setEmail(rememberedEmail);
      setRememberMe(true);
    }
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-accent/20 to-purple-500/20 rounded-full blur-3xl animate-float"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-blue-500/20 to-accent/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }}></div>
      </div>
      
      <div className="w-full max-w-md">
        {/* Logo e Header */}
        <div className="text-center mb-10 animate-slideInFromTop">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-primary via-accent to-secondary rounded-3xl shadow-2xl mb-6 animate-glow">
            <span className="text-white font-bold text-2xl">USE</span>
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary via-accent to-secondary bg-clip-text text-transparent mb-3">
            IMPLANTAÇÃO USE SISTEMAS
          </h1>
          <p className="text-gray-600 dark:text-gray-300 text-lg font-medium">Sistema Enterprise de Acompanhamento de Implantações</p>
          <div className="flex items-center justify-center space-x-4 mt-4">
            <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-bold shadow-lg">🏢 Enterprise Ready</span>
            <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-bold shadow-lg">🏗️ Multi-Tenant</span>
            <span className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm font-bold shadow-lg">🧠 AI Powered</span>
            <span className="bg-orange-100 text-orange-800 px-3 py-1 rounded-full text-sm font-bold animate-pulse shadow-lg">🌍 Global Scale</span>
          </div>
        </div>

        {/* Card de Login */}
        <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-xl rounded-3xl shadow-2xl border border-gray-200/50 dark:border-gray-700/50 p-10 animate-scaleIn">
          <div className="mb-6">
            <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-3">Fazer Login</h2>
            <p className="text-gray-600 dark:text-gray-300 text-lg">Acesse sua conta para continuar</p>
          </div>

          {/* Demo Credentials Button */}
          <div className="mb-8 p-5 bg-gradient-to-r from-accent/10 to-accent/5 border-2 border-accent/30 rounded-2xl shadow-lg">
            <div className="flex items-center space-x-2 mb-2">
              <Shield size={18} className="text-accent animate-pulse" />
              <span className="text-base font-bold text-primary">Credenciais de Demonstração</span>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Use as credenciais abaixo para acessar como Administrador
            </p>
            <button
              type="button"
              onClick={fillDemoCredentials}
              className="w-full btn-primary text-white py-3 px-6 rounded-xl transition-all duration-300 text-base font-semibold transform hover:scale-105"
            >
              Preencher Credenciais Demo
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Email Field */}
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
                  className="w-full pl-12 pr-4 py-4 border-2 border-gray-300 dark:border-gray-600 rounded-2xl focus:ring-4 focus:ring-accent/30 focus:border-accent transition-all duration-300 bg-white/90 dark:bg-gray-700/90 backdrop-blur-sm text-gray-900 dark:text-white shadow-lg hover:shadow-xl"
                  placeholder="seu@email.com"
                  required
                />
              </div>
            </div>

            {/* Password Field */}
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

            {/* Remember Me */}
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
                className="text-base text-accent hover:text-accent-dark transition-all duration-300 font-semibold hover:scale-105"
              >
                Esqueceu a senha?
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-center space-x-3 p-4 bg-gradient-to-r from-red-50 to-red-100 border-2 border-red-200 rounded-2xl animate-shake shadow-lg">
                <AlertCircle size={20} className="text-danger animate-pulse" />
                <span className="text-base text-danger font-medium">{error}</span>
              </div>
            )}

            {/* Login Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-accent via-accent-dark to-accent text-white py-4 px-6 rounded-2xl hover:from-accent-dark hover:via-accent hover:to-accent-dark disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 font-bold text-lg shadow-2xl hover:shadow-accent/30 transform hover:scale-105 active:scale-95"
            >
              {isLoading ? (
                <div className="flex items-center justify-center space-x-3">
                  <div className="w-6 h-6 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-lg">Entrando...</span>
                </div>
              ) : (
                <span className="text-lg">Entrar no Sistema</span>
              )}
            </button>
          </form>

          {/* Footer Links */}
          <div className="mt-8 text-center space-y-3">
            <div className="text-sm text-gray-500 dark:text-gray-400">
              Não tem uma conta? <button className="text-accent hover:text-accent-dark font-semibold transition-colors duration-300">Entre em contato</button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-10 text-sm text-gray-500 dark:text-gray-400 animate-slideInFromBottom">
          <p className="font-medium">© 2025 USE Sistemas Enterprise Platform. Todos os direitos reservados.</p>
          <p className="mt-2 text-accent font-semibold">Versão 3.0.0 - Enterprise AI-Powered Implementation System</p>
          <div className="flex items-center justify-center space-x-4 mt-3">
            <span className="text-xs bg-gradient-to-r from-green-500 to-green-600 text-white px-2 py-1 rounded-full">99.9% Uptime</span>
            <span className="text-xs bg-gradient-to-r from-blue-500 to-blue-600 text-white px-2 py-1 rounded-full">ISO 27001</span>
            <span className="text-xs bg-gradient-to-r from-purple-500 to-purple-600 text-white px-2 py-1 rounded-full">SOC 2 Type II</span>
            <span className="text-xs bg-gradient-to-r from-orange-500 to-orange-600 text-white px-2 py-1 rounded-full">LGPD Compliant</span>
          </div>
        </div>
      </div>
    </div>
  );
};