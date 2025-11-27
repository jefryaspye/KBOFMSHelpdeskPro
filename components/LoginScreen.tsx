
import React, { useState } from 'react';
import { ShieldCheck, Mail, Lock, ArrowRight, CheckCircle, AlertCircle, Sun, Moon, LayoutDashboard, Database, BarChart3, Settings, Server, ArrowLeft, Globe, Command } from 'lucide-react';

interface LoginScreenProps {
  onLoginSuccess: (username: string) => void;
  isDarkMode?: boolean;
  toggleTheme?: () => void;
}

type LoginProvider = 'none' | 'gmail' | 'apple' | 'standard';

const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess, isDarkMode, toggleTheme }) => {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [loginProvider, setLoginProvider] = useState<LoginProvider>('none');
  
  // Login State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('');

  // SMTP Config State
  const [showSmtp, setShowSmtp] = useState(false);
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState('587');

  // Register State
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPass, setRegPass] = useState('');
  const [regSuccess, setRegSuccess] = useState<string | null>(null);

  const handleProviderSelect = (provider: LoginProvider) => {
      setLoginProvider(provider);
      setError(null);
      setPassword('');
      // Pre-fill SMTP based on provider
      if (provider === 'gmail') {
          setSmtpHost('smtp.gmail.com');
          setSmtpPort('587');
      } else if (provider === 'apple') {
          setSmtpHost('smtp.mail.me.com');
          setSmtpPort('587');
      } else {
          setSmtpHost('');
          setSmtpPort('');
      }
  };

  const handleStandardLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    setLoadingText('Authenticating...');

    // Simulate network delay for realistic feel
    await new Promise(resolve => setTimeout(resolve, 800));

    const lowerEmail = email.toLowerCase().trim();

    // 1. Hardcoded Credentials check (Admin)
    if ((lowerEmail === 'admin' || lowerEmail === 'admin@helpdesk.com') && password === 'KboFM@2025') {
      onLoginSuccess('System Administrator');
      return;
    }

    // 2. Hardcoded Credentials check (HR)
    if ((lowerEmail === 'hr' || lowerEmail === 'hr@helpdesk.com') && password === 'HR@2025') {
      onLoginSuccess('HR User');
      return;
    }

    // 3. Hardcoded Credentials check (Demo)
    if ((lowerEmail === 'demo' || lowerEmail === 'demo@helpdesk.com') && password === 'Demo') {
      onLoginSuccess('Demo User');
      return;
    }

    // 4. Check LocalStorage for registered users
    const storedUsers = JSON.parse(localStorage.getItem('kbofms_users') || '{}');
    if (storedUsers[email] && storedUsers[email].password === password) {
        onLoginSuccess(email);
        return;
    }

    setError('Invalid Email or Password.');
    setIsLoading(false);
  };

  const handleISPLogin = async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      
      if (!email || !password) {
          setError("Please enter your email and app password.");
          return;
      }

      setIsLoading(true);
      setLoadingText(`Connecting to ${smtpHost}...`);

      // Simulate SMTP Handshake
      setTimeout(() => {
          setLoadingText("Verifying credentials...");
          setTimeout(() => {
              setIsLoading(false);
              // In a real app, this would verify against the SMTP server
              // For this mock, we assume success if fields are filled
              onLoginSuccess(email);
          }, 1000);
      }, 1000);
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setRegSuccess(null);
    setError(null);

    if (!regName || !regPass || !regEmail) {
        setError("All fields are required.");
        return;
    }

    // Simulate saving user to local storage
    const storedUsers = JSON.parse(localStorage.getItem('kbofms_users') || '{}');
    if (storedUsers[regEmail]) {
        setError("User already exists.");
        return;
    }

    storedUsers[regEmail] = {
        name: regName,
        password: regPass,
        email: regEmail
    };

    localStorage.setItem('kbofms_users', JSON.stringify(storedUsers));
    
    setRegSuccess("Account created successfully! Please sign in.");
    setRegName('');
    setRegEmail('');
    setRegPass('');
    
    setTimeout(() => {
        setActiveTab('login');
        setRegSuccess(null);
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-neutral-950 flex items-center justify-center p-4 transition-colors duration-300 font-sans">
      
      {/* Theme Toggle */}
      {toggleTheme && (
        <button 
          onClick={toggleTheme}
          className="absolute top-6 right-6 z-20 p-2.5 rounded-full bg-white/80 dark:bg-neutral-800/80 hover:bg-white dark:hover:bg-neutral-700 shadow-lg border border-gray-200 dark:border-neutral-700 text-yellow-500 dark:text-yellow-300 transition-all backdrop-blur-sm"
          title="Toggle Theme"
        >
          {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      )}

      <div className="w-full max-w-5xl bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl overflow-hidden flex min-h-[600px] border border-gray-200 dark:border-neutral-800">
        
        {/* LEFT SIDE - Brand / Hero (Hidden on mobile) */}
        <div className="hidden md:flex w-1/2 bg-slate-900 relative flex-col justify-between p-12 text-white overflow-hidden">
            {/* Background Effects */}
            <div className="absolute top-0 left-0 w-full h-full z-0">
                <div className="absolute top-[-20%] right-[-20%] w-[400px] h-[400px] bg-blue-600/30 rounded-full blur-[80px]"></div>
                <div className="absolute bottom-[-20%] left-[-20%] w-[400px] h-[400px] bg-indigo-600/30 rounded-full blur-[80px]"></div>
                <div className="absolute w-full h-full bg-[url('https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop')] bg-cover bg-center opacity-10 mix-blend-overlay"></div>
            </div>

            <div className="relative z-10">
                <div className="flex items-center gap-3 mb-8">
                    <div className="bg-blue-600 p-2.5 rounded-lg shadow-lg shadow-blue-500/30">
                        <ShieldCheck size={28} className="text-white" />
                    </div>
                    <span className="text-2xl font-bold tracking-tight">Helpdesk Pro</span>
                </div>
                <h2 className="text-4xl font-bold leading-tight mb-4">
                    Facility Management <br/> <span className="text-blue-400">Reimagined.</span>
                </h2>
                <p className="text-slate-400 text-lg max-w-md">
                    Streamline operations, ensure compliance, and boost technician productivity with AI-driven analytics.
                </p>
            </div>

            <div className="relative z-10 grid grid-cols-2 gap-4 mt-12">
                <div className="bg-white/5 backdrop-blur-sm p-4 rounded-xl border border-white/10">
                    <LayoutDashboard className="text-blue-400 mb-3" size={24} />
                    <h4 className="font-bold mb-1">Real-time KPIs</h4>
                    <p className="text-xs text-slate-400">Monitor performance instantly.</p>
                </div>
                <div className="bg-white/5 backdrop-blur-sm p-4 rounded-xl border border-white/10">
                    <Database className="text-emerald-400 mb-3" size={24} />
                    <h4 className="font-bold mb-1">Secure Data</h4>
                    <p className="text-xs text-slate-400">Local & Cloud Sync options.</p>
                </div>
                <div className="bg-white/5 backdrop-blur-sm p-4 rounded-xl border border-white/10">
                    <BarChart3 className="text-purple-400 mb-3" size={24} />
                    <h4 className="font-bold mb-1">AI Analytics</h4>
                    <p className="text-xs text-slate-400">Generate strategic insights.</p>
                </div>
                <div className="bg-white/5 backdrop-blur-sm p-4 rounded-xl border border-white/10">
                    <ShieldCheck className="text-orange-400 mb-3" size={24} />
                    <h4 className="font-bold mb-1">ISO Compliance</h4>
                    <p className="text-xs text-slate-400">Automated auditing tools.</p>
                </div>
            </div>

            <div className="relative z-10 text-xs text-slate-500 mt-8">
                © 2025 Helpdesk Pro System. Secure Login.
            </div>
        </div>

        {/* RIGHT SIDE - Form */}
        <div className="w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center relative bg-white dark:bg-neutral-900">
            
            {/* Mobile Logo */}
            <div className="md:hidden flex items-center gap-2 mb-8 justify-center">
                <div className="bg-blue-600 p-2 rounded-lg">
                    <ShieldCheck size={24} className="text-white" />
                </div>
                <span className="text-xl font-bold text-gray-900 dark:text-white">Helpdesk Pro</span>
            </div>

            <div className="max-w-sm mx-auto w-full">
                {/* Main Header */}
                {loginProvider === 'none' && activeTab === 'login' ? (
                    <div className="mb-8 text-center">
                        <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Welcome Back</h3>
                        <p className="text-gray-500 dark:text-gray-400 text-sm">Select your login provider</p>
                    </div>
                ) : (
                    <div className="mb-8">
                        {activeTab === 'login' && (
                            <button 
                                onClick={() => handleProviderSelect('none')}
                                className="flex items-center gap-2 text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 mb-4 transition-colors"
                            >
                                <ArrowLeft size={14} /> Back to providers
                            </button>
                        )}
                        <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                            {activeTab === 'register' ? 'Create Account' : 
                             loginProvider === 'gmail' ? 'Sign in with Gmail' :
                             loginProvider === 'apple' ? 'Sign in with Apple' : 
                             'System Login'}
                        </h3>
                        <p className="text-gray-500 dark:text-gray-400 text-sm">
                            {activeTab === 'register' ? 'Enter your details to get started.' :
                             loginProvider === 'gmail' ? 'Use your Google Workspace credentials.' :
                             loginProvider === 'apple' ? 'Use your iCloud mail credentials.' :
                             'Enter your system ID and password.'}
                        </p>
                    </div>
                )}

                {/* Tabs (Only show on provider selection or register) */}
                {(loginProvider === 'none' || activeTab === 'register') && (
                    <div className="flex p-1 bg-gray-100 dark:bg-neutral-800 rounded-lg mb-6">
                        <button
                            onClick={() => { setActiveTab('login'); setLoginProvider('none'); setError(null); }}
                            className={`flex-1 py-2 text-sm font-semibold rounded-md transition-all ${activeTab === 'login' ? 'bg-white dark:bg-neutral-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
                        >
                            Sign In
                        </button>
                        <button
                            onClick={() => { setActiveTab('register'); setError(null); }}
                            className={`flex-1 py-2 text-sm font-semibold rounded-md transition-all ${activeTab === 'register' ? 'bg-white dark:bg-neutral-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
                        >
                            Sign Up
                        </button>
                    </div>
                )}

                {error && (
                    <div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-300 px-4 py-3 rounded-lg text-sm flex items-start gap-2 animate-in fade-in slide-in-from-top-2">
                        <AlertCircle size={18} className="shrink-0 mt-0.5" /> 
                        <span>{error}</span>
                    </div>
                )}
                
                {regSuccess && (
                    <div className="mb-6 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-300 px-4 py-3 rounded-lg text-sm flex items-start gap-2 animate-in fade-in slide-in-from-top-2">
                        <CheckCircle size={18} className="shrink-0 mt-0.5" />
                        <span>{regSuccess}</span>
                    </div>
                )}

                {activeTab === 'login' ? (
                    <>
                        {/* PROVIDER SELECTION SCREEN */}
                        {loginProvider === 'none' && (
                            <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-300">
                                <button 
                                    onClick={() => handleProviderSelect('gmail')}
                                    className="w-full py-4 px-6 bg-white dark:bg-neutral-800 border-2 border-gray-200 dark:border-neutral-700 hover:border-red-500 dark:hover:border-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 text-gray-700 dark:text-gray-200 font-bold rounded-xl transition-all flex items-center gap-4 group shadow-sm"
                                >
                                    <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600 dark:text-red-400 group-hover:scale-110 transition-transform">
                                        <Mail size={20} />
                                    </div>
                                    <div className="text-left">
                                        <div className="text-sm font-bold">Sign in with Gmail</div>
                                        <div className="text-[10px] text-gray-400">ISP / SMTP Configuration Available</div>
                                    </div>
                                    <ArrowRight className="ml-auto text-gray-300 group-hover:text-red-500" size={18} />
                                </button>

                                <button 
                                    onClick={() => handleProviderSelect('apple')}
                                    className="w-full py-4 px-6 bg-white dark:bg-neutral-800 border-2 border-gray-200 dark:border-neutral-700 hover:border-black dark:hover:border-white hover:bg-gray-50 dark:hover:bg-neutral-700 text-gray-700 dark:text-gray-200 font-bold rounded-xl transition-all flex items-center gap-4 group shadow-sm"
                                >
                                    <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-neutral-700 flex items-center justify-center text-black dark:text-white group-hover:scale-110 transition-transform">
                                        <Command size={20} />
                                    </div>
                                    <div className="text-left">
                                        <div className="text-sm font-bold">Sign in with Apple</div>
                                        <div className="text-[10px] text-gray-400">iCloud Mail / Secure SMTP</div>
                                    </div>
                                    <ArrowRight className="ml-auto text-gray-300 group-hover:text-black dark:group-hover:text-white" size={18} />
                                </button>

                                <div className="relative my-6">
                                    <div className="absolute inset-0 flex items-center">
                                        <div className="w-full border-t border-gray-200 dark:border-neutral-800"></div>
                                    </div>
                                    <div className="relative flex justify-center text-xs uppercase">
                                        <span className="bg-white dark:bg-neutral-900 px-2 text-gray-400">Or</span>
                                    </div>
                                </div>

                                <button 
                                    onClick={() => handleProviderSelect('standard')}
                                    className="w-full py-3 text-center text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                                >
                                    System Administrator Login
                                </button>
                            </div>
                        )}

                        {/* GMAIL / APPLE LOGIN FORM */}
                        {(loginProvider === 'gmail' || loginProvider === 'apple') && (
                            <form onSubmit={handleISPLogin} className="space-y-5 animate-in fade-in slide-in-from-right-8 duration-300">
                                <div className="space-y-1.5">
                                    <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                        {loginProvider === 'gmail' ? 'Gmail Address' : 'iCloud Email'}
                                    </label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-3 text-gray-400" size={18} />
                                        <input 
                                            type="email" 
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="w-full bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg py-2.5 pl-10 pr-4 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                            placeholder={loginProvider === 'gmail' ? "user@gmail.com" : "user@icloud.com"}
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <div className="flex justify-between items-center">
                                        <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                            {loginProvider === 'gmail' ? 'App Password' : 'App-Specific Password'}
                                        </label>
                                    </div>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-3 text-gray-400" size={18} />
                                        <input 
                                            type="password" 
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="w-full bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg py-2.5 pl-10 pr-4 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                            placeholder="••••••••••••••••"
                                        />
                                    </div>
                                </div>

                                {/* SMTP Configuration Modal/Section */}
                                <div className="bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg overflow-hidden">
                                    <button 
                                        type="button"
                                        onClick={() => setShowSmtp(!showSmtp)}
                                        className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-neutral-700 transition-colors"
                                    >
                                        <div className="flex items-center gap-2">
                                            <Settings size={14} /> SMTP Configuration
                                        </div>
                                        <div className={`transform transition-transform ${showSmtp ? 'rotate-180' : ''}`}>▼</div>
                                    </button>
                                    
                                    {showSmtp && (
                                        <div className="p-4 border-t border-gray-200 dark:border-neutral-700 space-y-3 bg-white dark:bg-neutral-900">
                                            <div className="grid grid-cols-3 gap-3">
                                                <div className="col-span-2 space-y-1">
                                                    <label className="text-[10px] uppercase font-bold text-gray-500">Outgoing Server (Host)</label>
                                                    <div className="relative">
                                                        <Globe className="absolute left-2 top-2 text-gray-400" size={12} />
                                                        <input 
                                                            type="text" 
                                                            value={smtpHost}
                                                            onChange={(e) => setSmtpHost(e.target.value)}
                                                            className="w-full bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded py-1.5 pl-7 pr-2 text-xs text-gray-900 dark:text-white outline-none focus:border-blue-500"
                                                        />
                                                    </div>
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-[10px] uppercase font-bold text-gray-500">Port</label>
                                                    <div className="relative">
                                                        <Server className="absolute left-2 top-2 text-gray-400" size={12} />
                                                        <input 
                                                            type="text" 
                                                            value={smtpPort}
                                                            onChange={(e) => setSmtpPort(e.target.value)}
                                                            className="w-full bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded py-1.5 pl-7 pr-2 text-xs text-gray-900 dark:text-white outline-none focus:border-blue-500"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-[10px] text-emerald-600 flex items-center gap-1">
                                                <ShieldCheck size={10} /> TLS/SSL Encryption Enabled
                                            </div>
                                        </div>
                                    )}
                                </div>
                                
                                <button 
                                    type="submit"
                                    disabled={isLoading}
                                    className={`w-full font-bold py-3 rounded-lg shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed ${
                                        loginProvider === 'gmail' 
                                        ? 'bg-red-600 hover:bg-red-700 text-white shadow-red-600/20' 
                                        : 'bg-black dark:bg-white hover:bg-gray-800 dark:hover:bg-gray-200 text-white dark:text-black'
                                    }`}
                                >
                                    {isLoading ? loadingText : (
                                        <>Sign In <ArrowRight size={18} /></>
                                    )}
                                </button>
                            </form>
                        )}

                        {/* STANDARD LOGIN FORM */}
                        {loginProvider === 'standard' && (
                            <form onSubmit={handleStandardLogin} className="space-y-5 animate-in fade-in slide-in-from-right-8 duration-300">
                                <div className="space-y-1.5">
                                    <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">System ID / Email</label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-3 text-gray-400" size={18} />
                                        <input 
                                            type="text" 
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="w-full bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg py-2.5 pl-10 pr-4 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                            placeholder="admin@helpdesk.com"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <div className="flex justify-between items-center">
                                        <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Password</label>
                                    </div>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-3 text-gray-400" size={18} />
                                        <input 
                                            type="password" 
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="w-full bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg py-2.5 pl-10 pr-4 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                            placeholder="••••••••"
                                        />
                                    </div>
                                </div>
                                
                                <button 
                                    type="submit"
                                    disabled={isLoading}
                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg shadow-lg shadow-blue-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                                >
                                    {isLoading ? loadingText : (
                                        <>Authenticate <ArrowRight size={18} /></>
                                    )}
                                </button>

                                <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-900/30 rounded-lg">
                                    <p className="text-xs text-center text-blue-700 dark:text-blue-300 font-medium">
                                        Admin Credentials: admin / KboFM@2025
                                    </p>
                                </div>
                            </form>
                        )}
                    </>
                ) : (
                    // REGISTER FORM
                    <form onSubmit={handleRegister} className="space-y-4">
                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Full Name</label>
                            <input 
                                type="text" 
                                value={regName}
                                onChange={(e) => setRegName(e.target.value)}
                                className="w-full bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg py-2.5 px-4 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                placeholder="John Doe"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Email address</label>
                            <input 
                                type="email" 
                                value={regEmail}
                                onChange={(e) => setRegEmail(e.target.value)}
                                className="w-full bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg py-2.5 px-4 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                placeholder="john@company.com"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Password</label>
                            <input 
                                type="password" 
                                value={regPass}
                                onChange={(e) => setRegPass(e.target.value)}
                                className="w-full bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg py-2.5 px-4 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                placeholder="Create a password"
                            />
                        </div>
                        <button 
                            type="submit"
                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-lg shadow-lg shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 mt-2"
                        >
                            Create Account
                        </button>
                    </form>
                )}
            </div>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;
