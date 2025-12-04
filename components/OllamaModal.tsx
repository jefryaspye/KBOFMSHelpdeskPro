import React, { useState, useEffect, useRef } from 'react';
import { X, Bot, User, Send, Loader2, Server, Settings, Trash2, BrainCircuit } from 'lucide-react';

interface OllamaModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface OllamaMessage {
    role: 'user' | 'assistant';
    content: string;
}

const OLLAMA_MODELS = ['llama3', 'phi3', 'mistral', 'codellama', 'gemma'];

const OllamaModal: React.FC<OllamaModalProps> = ({ isOpen, onClose }) => {
  const [serverUrl, setServerUrl] = useState(() => localStorage.getItem('ollama_url') || 'http://localhost:11434');
  const [selectedModel, setSelectedModel] = useState(() => localStorage.getItem('ollama_model') || 'llama3');
  const [messages, setMessages] = useState<OllamaMessage[]>([{ role: 'assistant', content: 'Hello! I am your local AI assistant powered by Ollama. How can I help you today?' }]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  const handleSaveConfig = () => {
    localStorage.setItem('ollama_url', serverUrl);
    localStorage.setItem('ollama_model', selectedModel);
    alert('Configuration saved!');
  };

  const handleSend = async () => {
    if (!input.trim() || isThinking) return;

    const newMessages: OllamaMessage[] = [...messages, { role: 'user', content: input }];
    setMessages(newMessages);
    setInput('');
    setIsThinking(true);
    setError(null);

    try {
      const response = await fetch(`${serverUrl}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: selectedModel,
          messages: newMessages,
          stream: false,
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama server returned an error: ${response.statusText}`);
      }

      const data = await response.json();
      
      setMessages(prev => [...prev, data.message]);

    } catch (err: any) {
      setError(`Failed to connect to Ollama. Make sure the server is running at ${serverUrl}. Error: ${err.message}`);
    } finally {
      setIsThinking(false);
    }
  };
  
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const clearChat = () => {
    setMessages([{ role: 'assistant', content: 'Chat cleared. How can I assist you now?' }]);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-neutral-900 w-full max-w-2xl h-[85vh] rounded-2xl shadow-2xl border border-gray-200 dark:border-neutral-800 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-gray-100 dark:border-neutral-800 flex justify-between items-center bg-gray-50 dark:bg-neutral-950">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <BrainCircuit className="text-indigo-500" /> Local AI Chat (Ollama)
          </h2>
          <button onClick={onClose} className="p-1 rounded-full text-gray-400 hover:bg-gray-200 dark:hover:bg-neutral-800"><X size={20} /></button>
        </div>

        {/* Configuration */}
        <div className="p-4 border-b border-gray-100 dark:border-neutral-800 bg-gray-50 dark:bg-neutral-950/50 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                    <label className="text-xs font-bold text-gray-500 mb-1 block">Ollama Server URL</label>
                    <div className="relative">
                        <Server size={14} className="absolute left-2 top-2 text-gray-400" />
                        <input type="text" value={serverUrl} onChange={e => setServerUrl(e.target.value)} className="w-full text-xs pl-7 p-1.5 bg-white dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-md outline-none focus:ring-1 focus:ring-indigo-500" />
                    </div>
                </div>
                <div>
                    <label className="text-xs font-bold text-gray-500 mb-1 block">Model</label>
                    <select value={selectedModel} onChange={e => setSelectedModel(e.target.value)} className="w-full text-xs p-1.5 bg-white dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-md outline-none focus:ring-1 focus:ring-indigo-500">
                        {OLLAMA_MODELS.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                </div>
            </div>
            <button onClick={handleSaveConfig} className="text-xs bg-indigo-600 text-white px-3 py-1 rounded-md hover:bg-indigo-700 flex items-center gap-1"><Settings size={12}/> Save Config</button>
        </div>
        
        {/* Chat Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg, i) => (
                <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'assistant' ? 'bg-indigo-600 text-white' : 'bg-gray-300 dark:bg-neutral-700 text-gray-600'}`}>
                        {msg.role === 'assistant' ? <Bot size={16} /> : <User size={16} />}
                    </div>
                    <div className={`max-w-[80%] p-3 rounded-2xl ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-gray-100 dark:bg-neutral-800 text-gray-800 dark:text-gray-200 rounded-tl-none'}`}>
                        <p className="text-sm leading-relaxed">{msg.content}</p>
                    </div>
                </div>
            ))}
            {isThinking && (
                <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0"><Loader2 size={16} className="animate-spin" /></div>
                    <div className="p-3 bg-gray-100 dark:bg-neutral-800 rounded-2xl rounded-tl-none text-sm text-gray-400">Thinking...</div>
                </div>
            )}
            {error && <div className="p-3 bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300 text-xs rounded-lg">{error}</div>}
            <div ref={messagesEndRef}></div>
        </div>

        {/* Input Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-neutral-800">
            <div className="flex items-center gap-2">
                <button onClick={clearChat} title="Clear Chat" className="p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-800 rounded-full"><Trash2 size={16} /></button>
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask your local AI..."
                    className="w-full bg-gray-100 dark:bg-neutral-800 border-transparent rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                    disabled={isThinking}
                />
                <button 
                    onClick={handleSend}
                    disabled={!input.trim() || isThinking}
                    className="p-3 bg-indigo-600 text-white rounded-lg disabled:opacity-50 hover:bg-indigo-700"
                >
                    <Send size={18} />
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default OllamaModal;
