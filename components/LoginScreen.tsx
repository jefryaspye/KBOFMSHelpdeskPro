
import React, { useState } from 'react';
import { ShieldCheck, Mail, Lock, ArrowRight, CheckCircle, AlertCircle, Sun, Moon, LayoutDashboard, Database, BarChart3, Settings, Server, ArrowLeft, Globe, Command, X, FileText } from 'lucide-react';
import { setSessionPassphrase } from '../utils/security'; // Import the new function

interface LoginScreenProps {
  onLoginSuccess: (username: string, passphrase?: string) => void; // Updated to accept optional passphrase
  isDarkMode?: boolean;
  toggleTheme?: () => void;
  isProductionMode: boolean; // New prop for production mode
}

type LoginProvider = 'none' | 'gmail' | 'apple' | 'standard';

const EULA_TEXT = `
**END USER LICENSE AGREEMENT (EULA)**

**1. ACCEPTANCE OF TERMS**
By creating an account, accessing, or using the Helpdesk Daily Report Pro application ("Software"), you agree to be bound by the terms of this Agreement. If you do not agree to the terms of this Agreement, do not install or use the Software.

**2. LICENSE GRANT**
We grant you a revocable, non-exclusive, non-transferable, limited license to use the Software strictly in accordance with the terms of this Agreement for internal business or personal use.

**3. RESTRICTIONS**
You agree not to, and you will not permit others to:
- License, sell, rent, lease, assign, distribute, transmit, host, outsource, disclose, or otherwise commercially exploit the Software.
- Modify, make derivative works of, disassemble, decrypt, reverse compile, or reverse engineer any part of the Software.
- Remove, alter, or obscure any proprietary notice (including any copyright notice) of the Developer or its affiliates.

**4. INTELLECTUAL PROPERTY**
The Software, including without limitation all copyrights, patents, trademarks, trade secrets, and other intellectual property rights are, and shall remain, the sole and exclusive property of the Developer.

**5. DATA PRIVACY & SECURITY**
You acknowledge that this Software may process sensitive operational data. 
- **Local Data:** Data stored locally on your device is your sole responsibility. We are not liable for data loss due to device failure or local security breaches.
- **Cloud Sync:** If you enable Cloud Sync features (e.g., Supabase, Google Drive), you acknowledge that data will be transmitted over the internet. While we use industry-standard encryption, we cannot guarantee absolute security.
- **Compliance:** You are responsible for ensuring your use of the Software complies with applicable data protection laws (e.g., PDPA, GDPR) relevant to your jurisdiction.

**6. DISCLAIMER OF WARRANTY**
The Software is provided "AS IS" without warranty of any kind. We disclaim all warranties, whether express or implied, including the implied warranties of merchantability, fitness for a particular purpose, and non-infringement.

**7. LIMITATION OF LIABILITY**
In no event shall the Developer be liable for any special, incidental, indirect, or consequential damages whatsoever (including, but not limited to, damages for loss of profits, loss of data, or other information, for business interruption, for personal injury, or loss of privacy) arising out of the use of or inability to use the Software.

**8. TERMINATION**
This Agreement is effective until terminated. Your rights under this Agreement will terminate immediately if you fail to comply with any provision of this Agreement.
`;

const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess, isDarkMode, toggleTheme, isProductionMode }) => {
  const [loginProvider, setLoginProvider] = useState<LoginProvider>('none');
  
  // Login State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [masterPassphrase, setMasterPassphrase] = useState(''); // New state for encryption passphrase
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('');
  const [eulaAccepted, setEulaAccepted] = useState(false); // New EULA state

  // SMTP Config State
  const [showSmtp, setShowSmtp] = useState(false);
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState('587');

  // EULA Modal State
  const [showEula, setShowEula] = useState(false);

  const handleProviderSelect = (provider: LoginProvider) => {
      setLoginProvider(provider);
      setError(null);
      setPassword('');
      setMasterPassphrase(''); // Reset passphrase on provider switch
      setEulaAccepted(false); // Reset EULA on provider switch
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

    // Check EULA for standard login
    if (!eulaAccepted) {
      setError("You must accept the EULA and Terms of Service to log in.");
      setIsLoading(false);
      return;
    }

    // 1. Hardcoded Credentials check (Admin)
    // CRITICAL SECURITY WARNING: Hardcoded credentials are a severe vulnerability.
    // In a production system, these MUST be replaced with a secure authentication backend.
    if ((lowerEmail === 'admin' || lowerEmail === 'admin@helpdesk.com') && password === 'KboFM@2025') {
      if (!masterPassphrase) {
        setError("Admin login requires a Master Passphrase for encryption. Please enter one.");
        setIsLoading(false);
        return;
      }
      setSessionPassphrase(masterPassphrase); // Store passphrase for session encryption
      onLoginSuccess('System Administrator', masterPassphrase); // Pass passphrase to context
      return;
    }

    // 2. Hardcoded Credentials check (HR)
    // CRITICAL SECURITY WARNING: Hardcoded credentials are a severe vulnerability.
    if ((lowerEmail === 'hr' || lowerEmail === 'hr@helpdesk.com') && password === 'HR@2025') {
      onLoginSuccess('HR User');
      return;
    }

    // 3. Hardcoded Credentials check (Demo) - This should be removed in production
    // CRITICAL SECURITY WARNING: Hardcoded credentials are a severe vulnerability.
    if ((lowerEmail === 'demo' || lowerEmail === 'demo@helpdesk.com') && password === 'Demo') {
      // Allow demo user only if not in production mode
      if (isProductionMode) {
          setError("Demo login is disabled in Production Mode.");
          setIsLoading(false);
          return;
      }
      onLoginSuccess('Demo User');
      return;
    }

    // 4. Check LocalStorage for registered users
    // CRITICAL SECURITY WARNING: Client-side storage of user credentials (even hashed/encrypted) is generally insecure.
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

      if (!eulaAccepted) {
          setError("You must accept the EULA and Terms of Service to log in.");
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

  const isSystemAdminLogin = (email: string) => {
    const lowerEmail = email.toLowerCase().trim();
    return lowerEmail === 'admin' || lowerEmail === 'admin@helpdesk.com';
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

      {/* EULA Modal */}
      {showEula && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-white dark:bg-neutral-900 w-full max-w-2xl rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] border border-gray-200 dark:border-neutral-800">
                <div className="p-4 border-b border-gray-200 dark:border-neutral-800 flex justify-between items-center bg-gray-50 dark:bg-neutral-950">
                    <h3 className="font-bold text-lg text-gray-900 dark:text-white flex items-center gap-2">
                        <FileText size={20} /> End User License Agreement
                    </h3>
                    <button onClick={() => setShowEula(false)} className="text-gray-500 hover:text-gray-800 dark:hover:text-white p-1">
                        <X size={24} />
                    </button>
                </div>
                <div className="p-6 overflow-y-auto">
                    <div className="prose prose-sm dark:prose-invert max-w-none text-gray-600 dark:text-gray-300">
                        {EULA_TEXT.split('\n').map((line, i) => (
                            <p key={i} className={`mb-2 ${line.startsWith('**') ? 'font-bold text-gray-900 dark:text-white mt-4' : ''}`}>
                                {line.replace(/\*\*/g, '')}
                            </p>
                        ))}
                    </div>
                </div>
                <div className="p-4 border-t border-gray-200 dark:border-neutral-800 bg-gray-50 dark:bg-neutral-950 flex justify-end gap-3">
                    <button 
                        onClick={() => setShowEula(false)} 
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-colors shadow-lg"
                    >
                        I Understand
                    </button>
                </div>
            </div>
        </div>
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
                    KBO <br/> <span className="text-blue-400">Facility Management Services</span>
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
                {loginProvider === 'none' ? (
                    <div className="mb-8 text-center">
                        <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Welcome Back</h3>
                        <p className="text-gray-500 dark:text-gray-400 text-sm">Select your login provider</p>
                    </div>
                ) : (
                    <div className="mb-8">
                        <button 
                            onClick={() => handleProviderSelect('none')}
                            className="flex items-center gap-2 text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 mb-4 transition-colors"
                        >
                            <ArrowLeft size={14} /> Back to providers
                        </button>
                        <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                            {loginProvider === 'gmail' ? 'Sign in with Gmail' :
                             loginProvider === 'apple' ? 'Sign in with Apple' : 
                             'System Login'}
                        </h3>
                        <p className="text-gray-500 dark:text-gray-400 text-sm">
                            {loginProvider === 'gmail' ? 'Use your Google Workspace credentials.' :
                             loginProvider === 'apple' ? 'Use your iCloud mail credentials.' :
                             'Enter your system ID and password.'}
                        </p>
                    </div>
                )}

                {error && (
                    <div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-300 px-4 py-3 rounded-lg text-sm flex items-start gap-2 animate-in fade-in slide-in-from-top-2">
                        <AlertCircle size={18} className="shrink-0 mt-0.5" /> 
                        <span>{error}</span>
                    </div>
                )}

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

                        {/* Conditionally render Demo User login */}
                        {!isProductionMode ? (
                            <button 
                                onClick={() => handleProviderSelect('standard')}
                                className="w-full py-3 text-center text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                            >
                                System Administrator Login
                            </button>
                        ) : (
                            <p className="text-center text-xs text-gray-400 dark:text-gray-500 italic mt-4">
                                Demo login is disabled in Production Mode.
                            </p>
                        )}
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
                        
                        {/* EULA Checkbox */}
                        <div className="flex items-center gap-2 mt-4">
                            <input
                                type="checkbox"
                                id="eula-agree"
                                checked={eulaAccepted}
                                onChange={(e) => setEulaAccepted(e.target.checked)}
                                className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                            />
                            <label htmlFor="eula-agree" className="text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                                I agree to the <button type="button" onClick={() => setShowEula(true)} className="underline text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-500 transition-colors">EULA & Terms of Service</button>
                            </label>
                        </div>

                        <button 
                            type="submit"
                            disabled={isLoading || !eulaAccepted}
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

                        <div className="mt-4 text-center">
                            <p className="text-[10px] text-gray-400">
                                This system is for authorized personnel only.
                            </p>
                        </div>
                    </form>
                )}

                {/* STANDARD LOGIN FORM */}
                {loginProvider === 'standard' && (
                    <form onSubmit={handleStandardLogin} className="space-y-5 animate-in fade-in slide-in-from-right-8 duration-300">
                        <div className="space-y-1.5">
                            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">System ID / Email</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-3 text-gray-400" size={18} />
                                <input 
                                    type="text" 
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    onBlur={(e) => { // Reset passphrase if not admin
                                      if (!isSystemAdminLogin(e.target.value)) setMasterPassphrase('');
                                    }}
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
                        
                        {/* Master Passphrase input for Admin */}
                        {isSystemAdminLogin(email) && (
                            <div className="space-y-1.5 bg-red-50 dark:bg-red-900/10 p-3 rounded-lg border border-red-200 dark:border-red-800 animate-in fade-in slide-in-from-top-2">
                                <label className="text-sm font-bold text-red-700 dark:text-red-300">Master Passphrase (Encryption Key)</label>
                                <p className="text-xs text-red-600 dark:text-red-400 mb-2">
                                  This passphrase will be used to encrypt/decrypt sensitive settings. <strong>Remember it!</strong>
                                </p>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-3 text-red-400" size={18} />
                                    <input 
                                        type="password" 
                                        value={masterPassphrase}
                                        onChange={(e) => setMasterPassphrase(e.target.value)}
                                        className="w-full bg-red-100 dark:bg-red-900/30 border border-red-300 dark:border-red-700 rounded-lg py-2.5 pl-10 pr-4 text-red-900 dark:text-white placeholder-red-400 focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all"
                                        placeholder="Enter your master passphrase"
                                    />
                                </div>
                            </div>
                        )}

                        {/* EULA Checkbox for Standard Login */}
                        <div className="flex items-center gap-2 mt-4">
                            <input
                                type="checkbox"
                                id="eula-agree-standard"
                                checked={eulaAccepted}
                                onChange={(e) => setEulaAccepted(e.target.checked)}
                                className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                            />
                            <label htmlFor="eula-agree-standard" className="text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                                I agree to the <button type="button" onClick={() => setShowEula(true)} className="underline text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-500 transition-colors">EULA & Terms of Service</button>
                            </label>
                        </div>

                        <button 
                            type="submit"
                            disabled={isLoading || !eulaAccepted || (isSystemAdminLogin(email) && !masterPassphrase)}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg shadow-lg shadow-blue-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                            {isLoading ? loadingText : (
                                <>Authenticate <ArrowRight size={18} /></>
                            )}
                        </button>

                        <div className="text-center">
                            <p className="text-[10px] text-gray-400">
                                This system is for authorized personnel only.
                            </p>
                        </div>
                    </form>
                )}
            </div>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;