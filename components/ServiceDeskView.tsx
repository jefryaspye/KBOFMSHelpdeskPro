
import React, { useState, useMemo } from 'react';
import { ReportData, MainTicket } from '../types';
import { 
  Headset, 
  PlusCircle, 
  User, 
  AlertCircle, 
  Clock, 
  CheckCircle2, 
  ArrowRight, 
  Search,
  LayoutGrid,
  List,
  MoreHorizontal,
  Briefcase,
  ChevronDown,
  MessageSquare,
  Bot,
  Sparkles,
  Loader2,
  X,
  Wrench
} from 'lucide-react';
import { parseWhatsAppMessage } from '../services/geminiService';
import MaintenanceModal from './MaintenanceModal';

interface ServiceDeskViewProps {
  reports: Record<string, ReportData>;
  currentDate: string;
  onUpdateReport: (date: string, data: ReportData) => void;
}

const generateId = () => Math.random().toString(36).substring(2, 9);

const ServiceDeskView: React.FC<ServiceDeskViewProps> = ({ reports, currentDate, onUpdateReport }) => {
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [filterTech, setFilterTech] = useState<string>('All');
  
  // Form State
  const [subject, setSubject] = useState('');
  const [requester, setRequester] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [category, setCategory] = useState('Helpdesk');
  const [assignee, setAssignee] = useState('');
  const [description, setDescription] = useState('');
  
  // UI State for Searchable Dropdown
  const [isAssigneeDropdownOpen, setIsAssigneeDropdownOpen] = useState(false);

  // WhatsApp Integration State
  const [isWhatsAppOpen, setIsWhatsAppOpen] = useState(false);
  const [whatsAppMessage, setWhatsAppMessage] = useState('');
  const [isAnalysingWA, setIsAnalysingWA] = useState(false);
  const [waAnalysisResult, setWaAnalysisResult] = useState<{ item: string, requester: string, priority: string, category: string, assignee: string, description: string } | null>(null);

  // Maintenance Modal State
  const [isMaintenanceModalOpen, setIsMaintenanceModalOpen] = useState(false);

  const currentReport = useMemo(() => {
    return reports[currentDate] || {
      date: currentDate, // Fallback, though parent usually handles formatting
      mainTickets: [],
      collabTickets: [],
      pendingTickets: [],
      techTeamMetrics: [],
      upcomingProjects: []
    } as unknown as ReportData;
  }, [reports, currentDate]);

  // Get active technicians for assignment dropdown
  const technicians = useMemo(() => {
    const techs = new Set<string>();
    currentReport.techTeamMetrics.forEach(t => {
        if(t.name && t.name !== '-') techs.add(t.name);
    });
    return Array.from(techs);
  }, [currentReport]);

  // Combine active tickets for the board (Main Tickets that are actively being worked on or open)
  const activeTickets = useMemo(() => {
      return currentReport.mainTickets;
  }, [currentReport]);

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    addTicketToReport({
        item: subject,
        createdBy: requester || 'CS Agent',
        assignee: assignee || 'Unassigned',
        priority: priority,
        team: category,
        remarks: description,
        status: 'Open',
        escalation: priority === 'Critical' ? 'Yes' : 'No'
    });

    // Reset Form
    setSubject('');
    setRequester('');
    setDescription('');
    setPriority('Medium');
    setAssignee('');
    setWaAnalysisResult(null);
    setWhatsAppMessage('');
    setIsWhatsAppOpen(false);
  };

  const addTicketToReport = (ticketData: any) => {
      const newTicket: MainTicket = {
        id: generateId(),
        no: (currentReport.mainTickets.length + 1).toString(),
        ticketNumber: `INC-${Math.floor(1000 + Math.random() * 9000)}`,
        item: ticketData.item,
        createdBy: ticketData.createdBy || 'System',
        duration: '', 
        assignee: ticketData.assignee,
        status: ticketData.status || 'Open',
        priority: ticketData.priority,
        team: ticketData.team,
        ticketAgeHours: '0',
        escalation: ticketData.escalation || 'No',
        remarks: ticketData.remarks
    };

    const updatedReport = {
        ...currentReport,
        mainTickets: [...currentReport.mainTickets, newTicket]
    };

    onUpdateReport(currentDate, updatedReport);
  };

  const handleMaintenanceSubmit = (data: any) => {
      addTicketToReport({
          item: data.item,
          createdBy: 'Maintenance Scheduler',
          assignee: data.assignee,
          priority: data.priority,
          team: data.team,
          remarks: data.remarks ? `${data.remarks} (Due: ${data.dueDate})` : `Scheduled Maintenance Due: ${data.dueDate}`,
          status: 'Scheduled',
          escalation: 'No'
      });
  };

  const handleQuickAction = (ticketId: string, action: 'claim' | 'close' | 'priority') => {
      const updatedTickets = currentReport.mainTickets.map(t => {
          if (t.id === ticketId) {
              if (action === 'claim') return { ...t, assignee: 'Me', status: 'In Progress' }; // 'Me' would be dynamic in real auth
              if (action === 'close') return { ...t, status: 'Closed' };
              if (action === 'priority') return { ...t, priority: 'Critical', escalation: 'Yes' };
          }
          return t;
      });
      
      onUpdateReport(currentDate, { ...currentReport, mainTickets: updatedTickets });
  };

  // WhatsApp AI Logic
  const handleAnalyzeWhatsApp = async () => {
      if (!whatsAppMessage.trim()) return;
      setIsAnalysingWA(true);
      // Pass available technicians for smarter assignment
      const result = await parseWhatsAppMessage(whatsAppMessage, technicians);
      if (result) {
          setWaAnalysisResult(result);
      } else {
          alert("AI could not parse the message. Please try again.");
      }
      setIsAnalysingWA(false);
  };

  const handleApplyWhatsApp = () => {
      if (!waAnalysisResult) return;
      setSubject(waAnalysisResult.item);
      setRequester(waAnalysisResult.requester);
      setPriority(waAnalysisResult.priority);
      setCategory(waAnalysisResult.category);
      setDescription(waAnalysisResult.description);
      setAssignee(waAnalysisResult.assignee || '');
      // Close WA panel but keep data in main form for review
      setIsWhatsAppOpen(false);
  };

  const getPriorityColor = (p: string) => {
      const priority = p || 'Medium';
      switch (priority) {
          case 'Critical':
              return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800';
          case 'High':
              return 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800';
          case 'Medium':
              return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800';
          case 'Low':
              return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
          default:
              return 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700';
      }
  };

  const getStatusColor = (s: string) => {
      const status = s?.toLowerCase() || '';
      if (status.includes('closed') || status.includes('resolved')) return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800';
      if (status.includes('progress')) return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800';
      if (status.includes('hold') || status.includes('pending')) return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800';
      return 'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300 border-blue-100 dark:border-blue-800';
  };

  return (
    <div className="max-w-[1400px] mx-auto bg-gray-100 dark:bg-black/20 min-h-screen p-4 md:p-6 flex gap-6 h-[calc(100vh-100px)] relative">
      
      {/* --- MODALS --- */}
      <MaintenanceModal 
        isOpen={isMaintenanceModalOpen} 
        onClose={() => setIsMaintenanceModalOpen(false)} 
        onSubmit={handleMaintenanceSubmit}
        technicians={technicians}
      />

      {/* WhatsApp Intelligence Modal / Slide-over */}
      {isWhatsAppOpen && (
          <div className="absolute inset-0 z-50 flex justify-center items-center bg-black/50 backdrop-blur-sm">
              <div className="bg-white dark:bg-neutral-900 w-full max-w-md rounded-2xl shadow-2xl border border-green-500 overflow-hidden flex flex-col">
                  <div className="bg-[#075E54] text-white p-4 flex justify-between items-center">
                      <div className="flex items-center gap-2">
                          <MessageSquare size={20} />
                          <h3 className="font-bold">WhatsApp Business Intelligence</h3>
                      </div>
                      <button onClick={() => setIsWhatsAppOpen(false)} className="hover:bg-white/20 p-1 rounded-full"><X size={20} /></button>
                  </div>
                  
                  <div className="p-6 flex-1 overflow-y-auto bg-[#e5ddd5] dark:bg-neutral-800">
                      <p className="text-xs text-center text-gray-500 dark:text-gray-400 mb-4 bg-white/50 dark:bg-black/20 inline-block px-2 py-1 rounded-full mx-auto">
                          Simulate an incoming client message below
                      </p>
                      
                      <div className="flex flex-col gap-3">
                          <div className="bg-white dark:bg-neutral-900 p-2 rounded-lg rounded-tl-none shadow-sm max-w-[85%] self-start border border-gray-100 dark:border-neutral-700">
                              <p className="text-sm text-gray-800 dark:text-gray-200">
                                  Hi, I'm the AI Helpdesk Agent. Paste the customer's message here and I will convert it into a ticket.
                              </p>
                          </div>

                          <textarea 
                              value={whatsAppMessage}
                              onChange={(e) => setWhatsAppMessage(e.target.value)}
                              placeholder="e.g. 'Hi, urgent issue! Water leaking from the ceiling in Room 305. Please send someone ASAP.'"
                              className="w-full p-3 rounded-lg border border-gray-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 text-sm focus:ring-2 focus:ring-[#25D366] outline-none resize-none shadow-inner"
                              rows={4}
                          />

                          <button 
                              onClick={handleAnalyzeWhatsApp}
                              disabled={isAnalysingWA || !whatsAppMessage}
                              className="self-end bg-[#25D366] hover:bg-[#128C7E] text-white px-4 py-2 rounded-lg font-bold shadow-md transition-colors flex items-center gap-2 disabled:opacity-50"
                          >
                              {isAnalysingWA ? <Loader2 className="animate-spin" size={16} /> : <Bot size={16} />}
                              AI Process Message
                          </button>

                          {waAnalysisResult && (
                              <div className="mt-4 bg-white dark:bg-neutral-900 p-4 rounded-lg border border-green-200 dark:border-green-900/30 shadow-lg animate-in fade-in slide-in-from-bottom-4">
                                  <h4 className="text-xs font-bold text-green-700 dark:text-green-400 uppercase mb-3 flex items-center gap-1">
                                      <Sparkles size={12} /> Extracted Ticket Data
                                  </h4>
                                  <div className="space-y-2 text-sm">
                                      <div className="flex justify-between border-b border-dashed pb-1 border-gray-200 dark:border-neutral-700">
                                          <span className="text-gray-500">Subject:</span>
                                          <span className="font-bold text-gray-800 dark:text-gray-200">{waAnalysisResult.item}</span>
                                      </div>
                                      <div className="flex justify-between border-b border-dashed pb-1 border-gray-200 dark:border-neutral-700">
                                          <span className="text-gray-500">Priority:</span>
                                          <span className={`font-bold px-1.5 rounded text-xs ${waAnalysisResult.priority === 'Critical' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'}`}>
                                              {waAnalysisResult.priority}
                                          </span>
                                      </div>
                                      <div className="flex justify-between border-b border-dashed pb-1 border-gray-200 dark:border-neutral-700">
                                          <span className="text-gray-500">Team:</span>
                                          <span className="font-bold text-gray-800 dark:text-gray-200">{waAnalysisResult.category}</span>
                                      </div>
                                      {waAnalysisResult.assignee && (
                                        <div className="flex justify-between border-b border-dashed pb-1 border-gray-200 dark:border-neutral-700">
                                            <span className="text-gray-500">Assign To:</span>
                                            <span className="font-bold text-gray-800 dark:text-gray-200">{waAnalysisResult.assignee}</span>
                                        </div>
                                      )}
                                      <div className="flex justify-between">
                                          <span className="text-gray-500">Requester:</span>
                                          <span className="font-bold text-gray-800 dark:text-gray-200">{waAnalysisResult.requester}</span>
                                      </div>
                                  </div>
                                  <button 
                                      onClick={handleApplyWhatsApp}
                                      className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg font-bold shadow transition-colors"
                                  >
                                      Convert to Ticket
                                  </button>
                              </div>
                          )}
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* LEFT: Ticket Creation Form (Hidden on Mobile if needed, or stacked) */}
      <div className="hidden lg:flex w-1/3 min-w-[350px] bg-white dark:bg-neutral-900 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800 flex-col overflow-hidden">
        <div className="p-5 border-b border-gray-100 dark:border-neutral-800 bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-neutral-800 dark:to-neutral-900 flex justify-between items-center">
            <div>
                <h2 className="text-lg font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-2">
                    <PlusCircle size={20} /> New Ticket Entry
                </h2>
                <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1">Log a new call or issue.</p>
            </div>
            <button 
                onClick={() => setIsWhatsAppOpen(true)}
                className="bg-[#25D366] hover:bg-[#128C7E] text-white p-2 rounded-full shadow-md transition-all group relative"
                title="Import from WhatsApp"
            >
                <MessageSquare size={20} />
                <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white animate-pulse"></span>
            </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6">
            <form onSubmit={handleCreateTicket} className="space-y-5">
                <div>
                    <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1.5">Subject / Issue</label>
                    <input 
                        type="text" 
                        required
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="e.g. Printer Jam in L2"
                        className="w-full p-3 bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1.5">Requester</label>
                        <div className="relative">
                            <User className="absolute left-3 top-3 text-gray-400" size={16} />
                            <input 
                                type="text" 
                                value={requester}
                                onChange={(e) => setRequester(e.target.value)}
                                placeholder="Name"
                                className="w-full p-2.5 pl-9 bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1.5">Team</label>
                        <select 
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="w-full p-2.5 bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                        >
                            <option value="Helpdesk">Helpdesk</option>
                            <option value="Networking">Networking</option>
                            <option value="Facilities">Facilities</option>
                            <option value="Vendor">Vendor</option>
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1.5">Priority</label>
                        <select 
                            value={priority}
                            onChange={(e) => setPriority(e.target.value)}
                            className="w-full p-2.5 bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                        >
                            <option value="Low">Low</option>
                            <option value="Medium">Medium</option>
                            <option value="High">High</option>
                            <option value="Critical">Critical</option>
                        </select>
                    </div>
                    <div className="relative">
                        <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1.5">Assign To (Optional)</label>
                        <div className="relative">
                            <input
                                type="text"
                                value={assignee}
                                onChange={(e) => {
                                    setAssignee(e.target.value);
                                    setIsAssigneeDropdownOpen(true);
                                }}
                                onFocus={() => setIsAssigneeDropdownOpen(true)}
                                onBlur={() => setTimeout(() => setIsAssigneeDropdownOpen(false), 200)}
                                placeholder="Search or Select..."
                                className="w-full p-2.5 bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                            />
                            <div className="absolute right-3 top-3 text-gray-400 pointer-events-none">
                                <ChevronDown size={16} />
                            </div>
                        </div>
                        
                        {/* Searchable Dropdown Results */}
                        {isAssigneeDropdownOpen && (
                            <div className="absolute z-20 w-full mt-1 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg shadow-xl max-h-48 overflow-y-auto">
                                {technicians
                                    .filter(t => t.toLowerCase().includes(assignee.toLowerCase()))
                                    .map(t => (
                                        <div 
                                            key={t}
                                            className="px-3 py-2 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 cursor-pointer text-sm text-gray-700 dark:text-gray-200 transition-colors"
                                            onClick={() => {
                                                setAssignee(t);
                                                setIsAssigneeDropdownOpen(false);
                                            }}
                                        >
                                            {t}
                                        </div>
                                    ))
                                }
                                {technicians.filter(t => t.toLowerCase().includes(assignee.toLowerCase())).length === 0 && (
                                    <div className="px-3 py-2 text-xs text-gray-400 italic">
                                        {assignee ? "Press enter to use custom name" : "Start typing..."}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1.5">Description / Remarks</label>
                    <textarea 
                        rows={4}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full p-3 bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white resize-none"
                        placeholder="Additional details..."
                    />
                </div>

                <button 
                    type="submit"
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-lg transition-all flex items-center justify-center gap-2"
                >
                    <CheckCircle2 size={18} /> Create Ticket
                </button>
            </form>
        </div>
      </div>

      {/* RIGHT: Live Task Board */}
      <div className="flex-1 flex flex-col bg-white dark:bg-neutral-900 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800 overflow-hidden">
         
         {/* Toolbar */}
         <div className="p-4 border-b border-gray-100 dark:border-neutral-800 flex flex-col lg:flex-row justify-between items-center gap-3">
             <div className="flex items-center gap-4 w-full lg:w-auto justify-between lg:justify-start">
                 <div className="flex items-center gap-2">
                    <Headset className="text-indigo-600 dark:text-indigo-400" />
                    <h2 className="font-bold text-gray-800 dark:text-white">Service Queue</h2>
                 </div>
                 <div className="hidden md:flex items-center gap-2 bg-gray-100 dark:bg-neutral-800 p-1 rounded-lg">
                     <button 
                        onClick={() => setFilterTech('All')}
                        className={`px-3 py-1 rounded text-xs font-medium transition-all ${filterTech === 'All' ? 'bg-white dark:bg-neutral-700 shadow text-black dark:text-white' : 'text-gray-500'}`}
                     >
                         All
                     </button>
                     {technicians.map(t => (
                         <button 
                            key={t}
                            onClick={() => setFilterTech(t)}
                            className={`px-3 py-1 rounded text-xs font-medium transition-all ${filterTech === t ? 'bg-white dark:bg-neutral-700 shadow text-black dark:text-white' : 'text-gray-500'}`}
                         >
                             {t}
                         </button>
                     ))}
                 </div>
             </div>

             <div className="flex gap-2 w-full lg:w-auto">
                 <div className="relative flex-1 lg:flex-none">
                     <Search className="absolute left-2.5 top-2 text-gray-400" size={14} />
                     <input type="text" placeholder="Search active..." className="w-full lg:w-40 pl-8 pr-3 py-1.5 bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg text-sm outline-none focus:border-indigo-500" />
                 </div>
                 
                 {/* Mobile New Ticket Button (Visible only on small screens) */}
                 <button 
                    onClick={() => setIsMaintenanceModalOpen(true)}
                    className="lg:hidden bg-blue-600 text-white p-1.5 rounded-lg shadow-sm"
                    title="Maintenance Request"
                 >
                    <Wrench size={16} />
                 </button>

                 {/* Desktop Maintenance Button */}
                 <button 
                    onClick={() => setIsMaintenanceModalOpen(true)}
                    className="hidden lg:flex items-center gap-2 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors"
                 >
                    <Wrench size={14} /> Maintenance
                 </button>

                 <div className="flex bg-gray-100 dark:bg-neutral-800 p-1 rounded-lg">
                     <button onClick={() => setViewMode('board')} className={`p-1.5 rounded ${viewMode === 'board' ? 'bg-white dark:bg-neutral-700 shadow' : 'text-gray-400'}`}><LayoutGrid size={16}/></button>
                     <button onClick={() => setViewMode('list')} className={`p-1.5 rounded ${viewMode === 'list' ? 'bg-white dark:bg-neutral-700 shadow' : 'text-gray-400'}`}><List size={16}/></button>
                 </div>
             </div>
         </div>

         {/* Board Content */}
         <div className="flex-1 bg-gray-50 dark:bg-black/20 p-4 overflow-y-auto">
             {viewMode === 'board' ? (
                 <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                     {activeTickets
                        .filter(t => filterTech === 'All' || t.assignee.includes(filterTech))
                        .map(ticket => (
                         <div key={ticket.id} className="bg-white dark:bg-neutral-800 p-4 rounded-xl border border-gray-200 dark:border-neutral-700 shadow-sm group hover:shadow-md transition-all">
                             <div className="flex justify-between items-start mb-3">
                                 <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase border ${getPriorityColor(ticket.priority)}`}>
                                     {ticket.priority}
                                 </span>
                                 <span className="text-xs font-mono text-gray-400">#{ticket.ticketNumber}</span>
                             </div>
                             <h3 className="font-bold text-gray-800 dark:text-gray-200 mb-1 line-clamp-2">{ticket.item}</h3>
                             <p className="text-xs text-gray-500 dark:text-gray-400 mb-4 line-clamp-2">{ticket.remarks || 'No additional details provided.'}</p>
                             
                             <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-neutral-800">
                                 <div className="flex items-center gap-2">
                                     <div className="w-6 h-6 bg-indigo-100 dark:bg-indigo-900/50 rounded-full flex items-center justify-center text-indigo-700 dark:text-indigo-300 text-xs font-bold">
                                         {ticket.assignee ? ticket.assignee.charAt(0) : '?'}
                                     </div>
                                     <div className="flex flex-col">
                                         <span className="text-[10px] text-gray-400 uppercase font-bold">Assignee</span>
                                         <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{ticket.assignee || 'Unassigned'}</span>
                                     </div>
                                 </div>
                                 
                                 <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                     {ticket.status !== 'Closed' && (
                                         <button 
                                            onClick={() => handleQuickAction(ticket.id, 'close')}
                                            className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded" title="Mark Closed"
                                         >
                                             <CheckCircle2 size={16} />
                                         </button>
                                     )}
                                     <button className="p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-700 rounded">
                                         <MoreHorizontal size={16} />
                                     </button>
                                 </div>
                             </div>
                         </div>
                     ))}
                     {activeTickets.length === 0 && (
                         <div className="col-span-full py-12 text-center text-gray-400 flex flex-col items-center">
                             <div className="bg-white dark:bg-neutral-800 p-4 rounded-full mb-3">
                                <Briefcase size={32} className="opacity-20" />
                             </div>
                             <p>No active tickets found for today.</p>
                         </div>
                     )}
                 </div>
             ) : (
                 <table className="w-full text-sm text-left bg-white dark:bg-neutral-900 rounded-lg overflow-hidden shadow-sm">
                     <thead className="bg-gray-50 dark:bg-neutral-950 text-gray-500 font-bold uppercase text-xs">
                         <tr>
                             <th className="p-3">Ticket #</th>
                             <th className="p-3">Priority</th>
                             <th className="p-3">Subject</th>
                             <th className="p-3">Assignee</th>
                             <th className="p-3">Status</th>
                             <th className="p-3 text-right">Action</th>
                         </tr>
                     </thead>
                     <tbody className="divide-y divide-gray-100 dark:divide-neutral-800">
                         {activeTickets.map(ticket => (
                             <tr key={ticket.id} className="hover:bg-gray-50 dark:hover:bg-neutral-800/50">
                                 <td className="p-3 font-mono text-gray-500">{ticket.ticketNumber}</td>
                                 <td className="p-3"><span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${getPriorityColor(ticket.priority)}`}>{ticket.priority}</span></td>
                                 <td className="p-3 font-medium text-gray-800 dark:text-gray-200">{ticket.item}</td>
                                 <td className="p-3 text-gray-600 dark:text-gray-400">{ticket.assignee}</td>
                                 <td className="p-3">
                                     <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${getStatusColor(ticket.status)}`}>
                                         {ticket.status}
                                     </span>
                                 </td>
                                 <td className="p-3 text-right">
                                     <button className="text-indigo-600 hover:underline text-xs font-bold">Edit</button>
                                 </td>
                             </tr>
                         ))}
                     </tbody>
                 </table>
             )}
         </div>
      </div>

    </div>
  );
};

export default ServiceDeskView;
