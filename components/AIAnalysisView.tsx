
import React, { useState, useRef, useEffect } from 'react';
import { ReportData } from '../types';
import { queryHelpdeskData, askSystemSupport } from '../services/geminiService';
import { Send, Bot, User, Trash2, Sparkles, Loader2, HelpCircle, LifeBuoy, Copy, Check } from 'lucide-react';

interface AIAnalysisViewProps {
  reports: Record<string, ReportData>;
}

interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string;
  timestamp: Date;
}

const ANALYST_QUERIES = [
  "Who had the highest workload last week?",
  "List all critical pending tickets.",
  "Summarize the common issues reported in L7.",
  "What is the average resolution time for Jefry?",
  "Compare ticket volume between Monday and Friday."
];

const SUPPORT_QUERIES = [
  "How do I perform a compliance audit?",
  "How do I generate an Executive Briefing?",
  "Where can I change the API Key?",
  "How do I import data from Excel?",
  "How do I use the Ticket Lookup?"
];

const AIAnalysisView: React.FC<AIAnalysisViewProps> = ({ reports }) => {
  const [mode, setMode] = useState<'analyst' | 'support'>('analyst');
  
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'ai',
      content: "Hello! I'm your AI Helpdesk Assistant. Select 'Data Analyst' to query your records or 'Customer Service' for help using the app.",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isThinking]);

  const handleSend = async (text: string = input) => {
    if (!text.trim() || isThinking) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date()
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setIsThinking(true);

    try {
      let response = "";
      
      if (mode === 'analyst') {
          const dataContext = Object.keys(reports).map(date => ({
            date,
            ...reports[date]
          }));
          const historyForAI = newMessages.map(msg => ({ role: msg.role, text: msg.content }));
          response = await queryHelpdeskData(text, dataContext, historyForAI);
      } else {
          response = await askSystemSupport(text);
      }

      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        content: response,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (error) {
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        content: "I encountered an error. Please check your API key and internet connection.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleCopy = (content: string, id: string) => {
    navigator.clipboard.writeText(content);
    setCopiedMessageId(id);
    setTimeout(() => setCopiedMessageId(null), 2000);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const clearChat = () => {
    setMessages([
      {
        id: Date.now().toString(),
        role: 'ai',
        content: mode === 'analyst' ? "Data Analyst active. Ask me about your ticket history." : "Customer Service active. How can I help you use the app?",
        timestamp: new Date()
      }
    ]);
  };

  return (
    <div className="max-w-[1200px] mx-auto bg-gray-100 dark:bg-black/20 min-h-screen p-4 md:p-8 flex flex-col gap-6">
      
      {/* Header */}
      <div className="bg-white dark:bg-neutral-900 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
            {mode === 'analyst' ? <Sparkles className="text-purple-500" /> : <LifeBuoy className="text-blue-500" />}
            {mode === 'analyst' ? 'AI Data Analyst' : 'Customer Service'}
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            {mode === 'analyst' ? "Query your entire helpdesk database using natural language." : "Get instant help on how to use features, troubleshoot, and navigate."}
          </p>
        </div>
        
        <div className="flex items-center gap-3">
            {/* Mode Toggle */}
            <div className="bg-gray-100 dark:bg-neutral-800 p-1 rounded-lg flex">
                <button 
                    onClick={() => setMode('analyst')}
                    className={`px-3 py-2 rounded-md text-xs font-bold flex items-center gap-2 transition-all ${mode === 'analyst' ? 'bg-white dark:bg-neutral-700 shadow text-purple-600 dark:text-purple-300' : 'text-gray-500'}`}
                >
                    <Sparkles size={14} /> Data Analyst
                </button>
                <button 
                    onClick={() => setMode('support')}
                    className={`px-3 py-2 rounded-md text-xs font-bold flex items-center gap-2 transition-all ${mode === 'support' ? 'bg-white dark:bg-neutral-700 shadow text-blue-600 dark:text-blue-300' : 'text-gray-500'}`}
                >
                    <LifeBuoy size={14} /> Customer Service
                </button>
            </div>

            <button 
            onClick={clearChat}
            className="text-xs flex items-center gap-1 px-3 py-2 bg-gray-100 dark:bg-neutral-800 hover:bg-gray-200 dark:hover:bg-neutral-700 text-gray-600 dark:text-gray-300 rounded-lg transition-colors"
            >
            <Trash2 size={14} /> Clear
            </button>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 bg-white dark:bg-neutral-900 rounded-xl shadow-xl border border-gray-200 dark:border-neutral-800 overflow-hidden flex flex-col h-[600px]">
        
        {/* Messages List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50 dark:bg-neutral-950/50">
          {messages.map((msg) => (
            <div 
              key={msg.id} 
              className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'} animate-in fade-in slide-in-from-bottom-2`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                  msg.role === 'ai' 
                    ? mode === 'analyst' ? 'bg-purple-600 text-white shadow-purple-500/20 shadow-lg' : 'bg-blue-600 text-white shadow-blue-500/20 shadow-lg'
                    : 'bg-gray-300 dark:bg-neutral-700 text-gray-600 dark:text-gray-300'
              }`}>
                {msg.role === 'ai' ? <Bot size={20} /> : <User size={20} />}
              </div>
              
              <div className={`max-w-[80%] p-4 rounded-2xl shadow-sm group ${
                msg.role === 'user' 
                  ? 'bg-slate-700 text-white rounded-tr-none' 
                  : 'bg-white dark:bg-neutral-800 text-gray-800 dark:text-gray-200 border border-gray-100 dark:border-neutral-700 rounded-tl-none'
              }`}>
                <div className="prose prose-sm max-w-none dark:prose-invert">
                   {msg.content.split('\n').map((line, i) => (
                      <p key={i} className="mb-1 leading-relaxed">
                        {line.replace(/\*\*(.*?)\*\*/g, (match, p1) => msg.role === 'user' ? p1 : `**${p1}**`).split('**').map((part, idx) => {
                             // Simple bold rendering for AI messages
                             if (idx % 2 === 1 && msg.role === 'ai') return <strong key={idx}>{part}</strong>;
                             return part;
                        })}
                      </p>
                   ))}
                </div>
                <div className="flex justify-between items-center mt-2">
                    <div className={`text-[10px] opacity-50 ${msg.role === 'user' ? 'text-slate-300' : 'text-gray-400'}`}>
                      {msg.timestamp.toLocaleTimeString()}
                    </div>
                    {msg.role === 'ai' && (
                        <button 
                            onClick={() => handleCopy(msg.content, msg.id)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 flex items-center gap-1 text-[10px] font-medium"
                            title="Copy to clipboard"
                        >
                            {copiedMessageId === msg.id ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
                            {copiedMessageId === msg.id ? <span className="text-green-500">Copied</span> : 'Copy'}
                        </button>
                    )}
                </div>
              </div>
            </div>
          ))}
          
          {/* Loading Indicator */}
          {isThinking && (
            <div className="flex gap-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className={`w-10 h-10 rounded-full text-white flex items-center justify-center shrink-0 animate-pulse ${mode === 'analyst' ? 'bg-purple-600' : 'bg-blue-600'}`}>
                <Bot size={20} />
              </div>
              <div className="bg-white dark:bg-neutral-800 p-4 rounded-2xl rounded-tl-none border border-gray-100 dark:border-neutral-700 flex items-center gap-3 shadow-sm">
                <Loader2 size={18} className={`animate-spin ${mode === 'analyst' ? 'text-purple-500' : 'text-blue-500'}`} />
                <span className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                    {mode === 'analyst' ? 'Analyzing database records...' : 'Searching manual & guidelines...'}
                </span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white dark:bg-neutral-900 border-t border-gray-200 dark:border-neutral-800">
          
          {/* Suggested Queries */}
          <div className="flex gap-2 overflow-x-auto pb-4 mb-2 scrollbar-hide">
            {(mode === 'analyst' ? ANALYST_QUERIES : SUPPORT_QUERIES).map((q, i) => (
              <button 
                key={i}
                onClick={() => handleSend(q)}
                disabled={isThinking}
                className={`whitespace-nowrap text-xs px-3 py-1.5 bg-gray-100 dark:bg-neutral-800 rounded-full border border-transparent transition-colors flex items-center gap-1 ${
                    mode === 'analyst' 
                    ? 'hover:bg-purple-100 dark:hover:bg-purple-900/30 hover:text-purple-700 dark:hover:text-purple-300 text-gray-600 dark:text-gray-400 hover:border-purple-200 dark:hover:border-purple-800'
                    : 'hover:bg-blue-100 dark:hover:bg-blue-900/30 hover:text-blue-700 dark:hover:text-blue-300 text-gray-600 dark:text-gray-400 hover:border-blue-200 dark:hover:border-blue-800'
                }`}
              >
                <HelpCircle size={12} /> {q}
              </button>
            ))}
          </div>

          <div className="relative flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={mode === 'analyst' ? "Ask about ticket stats, trends..." : "Ask how to use features..."}
              className={`w-full bg-gray-100 dark:bg-neutral-950 border-0 rounded-xl px-4 py-4 pr-12 text-gray-900 dark:text-white focus:ring-2 placeholder-gray-500 dark:placeholder-neutral-500 transition-all shadow-inner ${mode === 'analyst' ? 'focus:ring-purple-500' : 'focus:ring-blue-500'}`}
              disabled={isThinking}
            />
            <button 
              onClick={() => handleSend()}
              disabled={!input.trim() || isThinking}
              className={`absolute right-2 p-2 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md ${mode === 'analyst' ? 'bg-purple-600 hover:bg-purple-700' : 'bg-blue-600 hover:bg-blue-700'}`}
            >
              {isThinking ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
            </button>
          </div>
          <div className="text-center mt-2">
             <p className="text-[10px] text-gray-400">
                 {mode === 'analyst' ? "AI may make mistakes. Verify critical data in Database." : "Support Agent uses the internal manual to guide you."}
             </p>
          </div>
        </div>

      </div>
    </div>
  );
};

export default AIAnalysisView;
