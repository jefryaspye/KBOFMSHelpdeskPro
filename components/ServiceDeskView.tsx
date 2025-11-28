
import React, { useState, useMemo, useEffect } from 'react';
import { ReportData, MainTicket, CollabTicket, PendingTicket, UpcomingProject } from '../types';
import TableSection from './TableSection';
import { 
  Plus, Search, FileText, Printer, Download, MessageSquare, 
  Sparkles, Loader2, ChevronDown, Save, Calendar, RefreshCw,
  Filter, X, Check
} from 'lucide-react';
import { parseWhatsAppMessage, suggestTicketAssignment } from '../services/geminiService';
import TicketLookupModal from './TicketLookupModal';
import MaintenanceModal from './MaintenanceModal';
import GoogleIntegrationModal from './GoogleIntegrationModal';

interface ServiceDeskViewProps {
  reports: Record<string, ReportData>;
  currentDate: string;
  onUpdateReport: (date: string, data: ReportData) => void;
}

const generateId = () => Math.random().toString(36).substring(2, 9);

const ServiceDeskView: React.FC<ServiceDeskViewProps> = ({ reports, currentDate: initialDate, onUpdateReport }) => {
  const [selectedDate, setSelectedDate] = useState(initialDate);
  
  // --- Local State for Form ---
  const [ticketType, setTicketType] = useState<'main' | 'collab' | 'pending' | 'project'>('main');
  const [item, setItem] = useState('');
  const [ticketNumber, setTicketNumber] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [assignee, setAssignee] = useState('');
  const [team, setTeam] = useState('Helpdesk');
  const [remarks, setRemarks] = useState('');
  
  // --- Filter State for Pending Tickets ---
  const [pendingFilters, setPendingFilters] = useState({
      status: '',
      priority: '',
      assignee: ''
  });
  
  // --- UI State ---
  const [isAssigneeDropdownOpen, setIsAssigneeDropdownOpen] = useState(false);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [suggestionReason, setSuggestionReason] = useState<string | null>(null);
  const [whatsAppInput, setWhatsAppInput] = useState('');
  const [isParsingWA, setIsParsingWA] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  // --- Modals ---
  const [lookupTicket, setLookupTicket] = useState<string | null>(null);
  const [isMaintenanceModalOpen, setIsMaintenanceModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // --- Derived Data ---
  const currentReport = useMemo(() => {
    if (reports[selectedDate]) return reports[selectedDate];
    // Return empty template if not exists
    return {
        date: new Date(selectedDate).toLocaleDateString('en-GB'), // DD/MM/YYYY
        mainTickets: [],
        collabTickets: [],
        pendingTickets: [],
        techTeamMetrics: [],
        upcomingProjects: []
    } as ReportData;
  }, [reports, selectedDate]);

  const technicians = useMemo(() => {
    const techSet = new Set<string>();
    // Seed with common names
    ['Jefry', 'Ariff Nordin', 'Syawal', 'Syahmi', 'Faiz', 'Izzat', 'Azri'].forEach(n => techSet.add(n));
    
    Object.values(reports).forEach(r => {
        r.techTeamMetrics.forEach(t => {
            if (t.name && t.name !== '-') techSet.add(t.name.trim());
        });
        [...r.mainTickets, ...r.collabTickets, ...r.pendingTickets].forEach(t => {
            if (t.assignee && t.assignee !== 'Unassigned') techSet.add(t.assignee.trim());
        });
    });
    return Array.from(techSet).sort();
  }, [reports]);

  // --- Filtered Pending Tickets ---
  const filteredPendingTickets = useMemo(() => {
      return currentReport.pendingTickets.filter(t => {
          const s = pendingFilters.status.toLowerCase();
          const p = pendingFilters.priority.toLowerCase();
          const a = pendingFilters.assignee.toLowerCase();
          
          const matchStatus = !s || (t.status || '').toLowerCase().includes(s);
          const matchPriority = !p || (t.priority || '').toLowerCase() === p;
          const matchAssignee = !a || (t.assignee || '').toLowerCase().includes(a);
          
          return matchStatus && matchPriority && matchAssignee;
      });
  }, [currentReport.pendingTickets, pendingFilters]);

  // --- Handlers ---

  const handleUpdateSection = (section: keyof ReportData, newData: any[]) => {
      onUpdateReport(selectedDate, {
          ...currentReport,
          [section]: newData
      });
  };

  // Special handler to merge filtered updates back to main list
  const handlePendingUpdate = (updatedSubset: PendingTicket[]) => {
      const updates = new Map(updatedSubset.map(t => [t.id, t]));
      // Map over the ORIGINAL full list, replacing items that were edited in the filtered view
      const merged = currentReport.pendingTickets.map(t => updates.get(t.id) || t);
      handleUpdateSection('pendingTickets', merged);
  };

  const handleManualSave = () => {
      setSaveStatus('saving');
      // Trigger a state update to ensure persistence mechanism runs (even if data hasn't changed, this gives visual feedback)
      // In this architecture, data is auto-saved on change via AppContext useEffect. This button is for user reassurance.
      setTimeout(() => {
          setSaveStatus('saved');
          setTimeout(() => setSaveStatus('idle'), 2000);
      }, 800);
  };

  const handleAddTicket = () => {
      const newId = generateId();
      const reportDateDisplay = currentReport.date;
      
      const commonFields = {
          id: newId,
          item,
          ticketNumber: ticketNumber || 'N/A',
          createdBy: 'System', // Could be dynamic based on logged in user
          duration: '0',
          assignee: assignee || 'Unassigned',
          status: 'Open',
          priority,
          team,
          ticketAgeHours: '0',
          escalation: 'No',
          remarks
      };

      let updatedReport = { ...currentReport };

      if (ticketType === 'main') {
          updatedReport.mainTickets = [...updatedReport.mainTickets, {
              ...commonFields,
              no: (updatedReport.mainTickets.length + 1).toString()
          }];
      } else if (ticketType === 'collab') {
          updatedReport.collabTickets = [...updatedReport.collabTickets, {
              ...commonFields,
              no: (updatedReport.collabTickets.length + 1).toString(),
              collab: 'External Partner' 
          }];
      } else if (ticketType === 'pending') {
          updatedReport.pendingTickets = [...updatedReport.pendingTickets, {
              ...commonFields,
              createdOn: reportDateDisplay
          }];
      } else if (ticketType === 'project') {
          updatedReport.upcomingProjects = [...updatedReport.upcomingProjects, {
              ...commonFields,
              date: reportDateDisplay,
              deadline: '',
              dueDate: ''
          }];
      }

      onUpdateReport(selectedDate, updatedReport);
      
      // Reset Form
      setItem('');
      setTicketNumber('');
      setAssignee('');
      setRemarks('');
      setSuggestionReason(null);
  };

  const handleAutoAssign = async () => {
      if (!item) {
          alert("Please enter a ticket subject/item first.");
          return;
      }
      setIsSuggesting(true);
      setSuggestionReason(null);
      
      // Calculate current load for technicians for context
      const techLoad = technicians.map(name => {
          let count = 0;
          [...currentReport.mainTickets, ...currentReport.pendingTickets].forEach(t => {
              if (t.assignee === name && !t.status.toLowerCase().includes('closed')) count++;
          });
          return { name, load: count };
      });

      const result = await suggestTicketAssignment(
          { item, category: team, priority, description: remarks || item },
          techLoad
      );

      if (result) {
          setAssignee(result.assignee);
          setSuggestionReason(result.reasoning);
      } else {
          setSuggestionReason("AI could not determine the best assignee.");
      }
      setIsSuggesting(false);
  };

  const handleWhatsAppParse = async () => {
      if (!whatsAppInput) return;
      setIsParsingWA(true);
      const result = await parseWhatsAppMessage(whatsAppInput, technicians);
      if (result) {
          setItem(result.item);
          if (result.priority) setPriority(result.priority);
          if (result.category) setTeam(result.category);
          if (result.assignee) setAssignee(result.assignee);
          if (result.description) setRemarks(result.description);
          setWhatsAppInput(''); // Clear input on success
      } else {
          alert("Could not parse message.");
      }
      setIsParsingWA(false);
  };

  const handleDeleteRow = (section: keyof ReportData, id: string) => {
      if (!confirm("Are you sure you want to delete this ticket?")) return;
      const list = currentReport[section] as any[];
      handleUpdateSection(section, list.filter(t => t.id !== id));
  };

  // --- Render ---

  return (
    <div className="max-w-[1400px] mx-auto p-4 md:p-8 space-y-8 bg-gray-50 dark:bg-black/20 min-h-screen">
        
        {/* Header Control Bar */}
        <div className="bg-white dark:bg-neutral-900 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-4">
                <div className="bg-blue-600 p-2 rounded-lg text-white">
                    <FileText size={24} />
                </div>
                <div>
                    <h2 className="text-xl font-bold text-gray-800 dark:text-white">Daily Service Desk</h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Manage tickets, collaborations, and projects.</p>
                </div>
            </div>
            
            <div className="flex items-center gap-3">
                <div className="flex items-center bg-gray-100 dark:bg-neutral-800 rounded-lg p-1 border border-gray-200 dark:border-neutral-700">
                    <Calendar size={16} className="ml-2 text-gray-500" />
                    <input 
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="bg-transparent border-none text-sm font-bold text-gray-700 dark:text-gray-200 focus:ring-0"
                    />
                </div>

                {/* Save Button */}
                <button 
                    onClick={handleManualSave}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all shadow-sm ${
                        saveStatus === 'saved' 
                        ? 'bg-green-100 text-green-700 border border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800' 
                        : 'bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 hover:bg-gray-50 dark:hover:bg-neutral-700 text-gray-700 dark:text-gray-200'
                    }`}
                    disabled={saveStatus !== 'idle'}
                    title="Save Report to Local Storage"
                >
                    {saveStatus === 'saving' ? (
                        <Loader2 size={16} className="animate-spin" />
                    ) : saveStatus === 'saved' ? (
                        <Check size={16} /> 
                    ) : (
                        <Save size={16} />
                    )}
                    {saveStatus === 'saved' ? 'Saved' : 'Save Report'}
                </button>

                <button 
                    onClick={() => setIsMaintenanceModalOpen(true)}
                    className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-bold text-sm transition-colors shadow-sm"
                >
                    <Plus size={16} /> New Request
                </button>
                <button 
                    onClick={() => setIsExportModalOpen(true)}
                    className="flex items-center gap-2 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 hover:bg-gray-50 dark:hover:bg-neutral-700 text-gray-700 dark:text-gray-200 px-4 py-2 rounded-lg font-bold text-sm transition-colors shadow-sm"
                >
                    <Download size={16} /> Report
                </button>
                <button 
                    onClick={() => window.print()}
                    className="p-2 text-gray-500 hover:text-gray-700 dark:hover:text-white transition-colors"
                    title="Print View"
                >
                    <Printer size={20} />
                </button>
            </div>
        </div>

        {/* Quick Add / WhatsApp Parser */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Quick Add Form */}
            <div className="lg:col-span-2 bg-white dark:bg-neutral-900 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-neutral-800">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-gray-700 dark:text-gray-200 flex items-center gap-2">
                        <Plus size={18} className="text-blue-500" /> Quick Ticket Entry
                    </h3>
                    <div className="flex bg-gray-100 dark:bg-neutral-800 rounded-lg p-1">
                        {(['main', 'collab', 'pending', 'project'] as const).map(t => (
                            <button
                                key={t}
                                onClick={() => setTicketType(t)}
                                className={`px-3 py-1 text-xs font-bold uppercase rounded-md transition-all ${ticketType === t ? 'bg-white dark:bg-neutral-700 shadow text-blue-600 dark:text-blue-300' : 'text-gray-500 dark:text-gray-400'}`}
                            >
                                {t}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                        <div className="md:col-span-2">
                             <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1.5">Ticket No</label>
                             <input 
                                type="text" 
                                value={ticketNumber}
                                onChange={e => setTicketNumber(e.target.value)}
                                placeholder="INC-..." 
                                className="w-full p-2.5 bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                             />
                        </div>
                        <div className="md:col-span-7">
                             <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1.5">Subject / Item</label>
                             <input 
                                type="text" 
                                value={item}
                                onChange={e => setItem(e.target.value)}
                                placeholder="Describe the issue..." 
                                className="w-full p-2.5 bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                             />
                        </div>
                        <div className="md:col-span-3">
                             <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1.5">Category / Team</label>
                             <select 
                                value={team}
                                onChange={e => setTeam(e.target.value)}
                                className="w-full p-2.5 bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white"
                             >
                                 {['Helpdesk', 'Facilities', 'Networking', 'Vendor', 'Management'].map(t => (
                                     <option key={t} value={t}>{t}</option>
                                 ))}
                             </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1.5">Priority</label>
                            <select 
                                value={priority}
                                onChange={(e) => setPriority(e.target.value)}
                                className="w-full p-2.5 bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white transition-colors"
                            >
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                                <option value="Critical">Critical</option>
                            </select>
                        </div>
                        <div className="relative">
                            <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1.5">Assign To</label>
                            <div className="flex gap-2">
                                <div className="relative flex-1">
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
                                        className="w-full p-2.5 bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white pr-8 transition-colors"
                                    />
                                    <div className="absolute right-2 top-2.5 text-gray-400 pointer-events-none">
                                        <ChevronDown size={16} />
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
                                <button
                                    type="button"
                                    onClick={handleAutoAssign}
                                    disabled={isSuggesting}
                                    className="bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 px-3 rounded-lg hover:bg-indigo-200 dark:hover:bg-indigo-900/50 transition-colors flex items-center justify-center disabled:opacity-50"
                                    title="Auto-assign based on workload and context"
                                >
                                    {isSuggesting ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                                </button>
                            </div>
                            
                            {/* Suggestion Reason Display */}
                            {suggestionReason && (
                                <div className="mt-2 text-[10px] text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20 p-2 rounded border border-purple-100 dark:border-purple-900/30 animate-in fade-in slide-in-from-top-1 flex items-start gap-1.5">
                                    <Sparkles size={12} className="mt-0.5 shrink-0" />
                                    <span><strong>AI Suggestion:</strong> {suggestionReason}</span>
                                </div>
                            )}
                        </div>
                    </div>
                    
                    <button 
                        onClick={handleAddTicket}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-bold shadow-md transition-all active:scale-[0.99] flex items-center justify-center gap-2"
                    >
                        <Plus size={20} /> Add to Report
                    </button>
                </div>
            </div>

            {/* AI Assistant (WhatsApp Parser) */}
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/10 dark:to-emerald-900/10 p-6 rounded-xl shadow-sm border border-green-100 dark:border-green-900/30 flex flex-col">
                <div className="flex items-center gap-2 mb-4">
                     <MessageSquare className="text-green-600 dark:text-green-400" />
                     <h3 className="font-bold text-green-900 dark:text-green-300">WhatsApp Parser</h3>
                </div>
                <p className="text-xs text-green-700 dark:text-green-400 mb-4 flex-1">
                    Paste a raw message from WhatsApp (e.g., "Aircond leaking room 202 urgency high"). AI will extract ticket details automatically.
                </p>
                <textarea 
                    value={whatsAppInput}
                    onChange={e => setWhatsAppInput(e.target.value)}
                    className="w-full p-3 text-sm rounded-lg border border-green-200 dark:border-green-900/30 focus:ring-2 focus:ring-green-500 outline-none mb-3 bg-white dark:bg-black/20 dark:text-white resize-none h-24"
                    placeholder="Paste message here..."
                />
                <button 
                    onClick={handleWhatsAppParse}
                    disabled={!whatsAppInput || isParsingWA}
                    className="w-full bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg font-bold shadow-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                    {isParsingWA ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
                    Parse & Fill Form
                </button>
            </div>
        </div>

        {/* Tables Section */}
        <div className="space-y-8 bg-white dark:bg-neutral-900 p-6 rounded-xl border border-gray-200 dark:border-neutral-800 shadow-sm">
            
            {/* Main Tickets */}
            <TableSection
                title="Main Tickets"
                data={currentReport.mainTickets}
                columns={[
                    { key: 'no', header: 'No', width: 'w-10' },
                    { key: 'item', header: 'Item / Description', align: 'left', width: 'w-64' },
                    { key: 'ticketNumber', header: 'Ticket No', width: 'w-24' },
                    { key: 'createdBy', header: 'Created By', width: 'w-24' },
                    { key: 'duration', header: 'Duration', width: 'w-20' },
                    { key: 'assignee', header: 'Assigned To', width: 'w-32', options: technicians },
                    { key: 'status', header: 'Status', isStatus: true, width: 'w-28' },
                    { key: 'priority', header: 'Priority', isStatus: true, width: 'w-24' },
                    { key: 'team', header: 'Team', width: 'w-24' },
                    { key: 'ticketAgeHours', header: 'Age (Hr)', width: 'w-16' },
                    { key: 'escalation', header: 'Escalation', width: 'w-20' },
                    { key: 'remarks', header: 'Remarks', align: 'left' }
                ]}
                onUpdate={(d) => handleUpdateSection('mainTickets', d)}
                onAdd={() => {
                    setTicketType('main');
                    // Scroll to top or focus input? 
                    document.documentElement.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onDelete={(id) => handleDeleteRow('mainTickets', id)}
                onTicketClick={(tn) => setLookupTicket(tn)}
            />

            {/* Collab Tickets */}
            <TableSection
                title="Collab Tickets"
                data={currentReport.collabTickets}
                columns={[
                    { key: 'no', header: 'No', width: 'w-10' },
                    { key: 'item', header: 'Item / Description', align: 'left', width: 'w-64' },
                    { key: 'ticketNumber', header: 'Ticket No', width: 'w-24' },
                    { key: 'collab', header: 'Collaborator', width: 'w-32' },
                    { key: 'assignee', header: 'Lead', width: 'w-32', options: technicians },
                    { key: 'status', header: 'Status', isStatus: true, width: 'w-28' },
                    { key: 'priority', header: 'Priority', isStatus: true, width: 'w-24' },
                    { key: 'duration', header: 'Duration', width: 'w-20' },
                    { key: 'remarks', header: 'Remarks', align: 'left' }
                ]}
                onUpdate={(d) => handleUpdateSection('collabTickets', d)}
                onAdd={() => { setTicketType('collab'); document.documentElement.scrollTo({ top: 0, behavior: 'smooth' }); }}
                onDelete={(id) => handleDeleteRow('collabTickets', id)}
                onTicketClick={(tn) => setLookupTicket(tn)}
            />

            {/* Pending Tickets */}
            <div className="relative">
                {/* Advanced Filter Toolbar for Pending Tickets */}
                <div className="bg-gray-50 dark:bg-neutral-800/50 p-3 rounded-lg border border-gray-200 dark:border-neutral-800 mb-6 flex flex-wrap gap-4 items-end">
                    <div className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase mr-2 pb-2.5">
                        <Filter size={14} /> Filter View
                    </div>
                    
                    <div>
                        <label className="block text-[10px] uppercase font-bold text-gray-400 mb-1">Status</label>
                        <select 
                            value={pendingFilters.status} 
                            onChange={e => setPendingFilters({...pendingFilters, status: e.target.value})}
                            className="bg-white dark:bg-neutral-900 border border-gray-300 dark:border-neutral-700 text-gray-700 dark:text-gray-200 text-xs rounded px-2 py-1.5 w-32 focus:ring-2 focus:ring-indigo-500 outline-none"
                        >
                            <option value="">All Status</option>
                            <option value="Open">Open</option>
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Scheduled">Scheduled</option>
                            <option value="On Hold">On Hold</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-[10px] uppercase font-bold text-gray-400 mb-1">Priority</label>
                        <select 
                            value={pendingFilters.priority} 
                            onChange={e => setPendingFilters({...pendingFilters, priority: e.target.value})}
                            className="bg-white dark:bg-neutral-900 border border-gray-300 dark:border-neutral-700 text-gray-700 dark:text-gray-200 text-xs rounded px-2 py-1.5 w-32 focus:ring-2 focus:ring-indigo-500 outline-none"
                        >
                            <option value="">All Priorities</option>
                            <option value="Low">Low</option>
                            <option value="Medium">Medium</option>
                            <option value="High">High</option>
                            <option value="Critical">Critical</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-[10px] uppercase font-bold text-gray-400 mb-1">Assignee</label>
                        <select 
                            value={pendingFilters.assignee} 
                            onChange={e => setPendingFilters({...pendingFilters, assignee: e.target.value})}
                            className="bg-white dark:bg-neutral-900 border border-gray-300 dark:border-neutral-700 text-gray-700 dark:text-gray-200 text-xs rounded px-2 py-1.5 w-32 focus:ring-2 focus:ring-indigo-500 outline-none"
                        >
                            <option value="">All Technicians</option>
                            {technicians.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                    </div>

                    {(pendingFilters.status || pendingFilters.priority || pendingFilters.assignee) && (
                        <button 
                            onClick={() => setPendingFilters({status:'', priority:'', assignee:''})}
                            className="flex items-center gap-1 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 px-2 py-1.5 rounded transition-colors pb-2"
                        >
                            <X size={12} /> Clear Filters
                        </button>
                    )}
                    
                    <div className="ml-auto pb-2 text-[10px] text-gray-400 font-medium">
                        Showing {filteredPendingTickets.length} of {currentReport.pendingTickets.length} records
                    </div>
                </div>

                <TableSection
                    title="Pending Tickets"
                    data={filteredPendingTickets}
                    columns={[
                        { key: 'createdOn', header: 'Date', width: 'w-24' },
                        { key: 'item', header: 'Item / Description', align: 'left', width: 'w-64' },
                        { key: 'ticketNumber', header: 'Ticket No', width: 'w-24' },
                        { key: 'assignee', header: 'Assigned To', width: 'w-32', options: technicians },
                        { key: 'status', header: 'Status', isStatus: true, width: 'w-28' },
                        { key: 'priority', header: 'Priority', isStatus: true, width: 'w-24' },
                        { key: 'ticketAgeHours', header: 'Age (Hr)', width: 'w-16' },
                        { key: 'remarks', header: 'Remarks', align: 'left' }
                    ]}
                    onUpdate={(d) => handlePendingUpdate(d as PendingTicket[])}
                    onAdd={() => { setTicketType('pending'); document.documentElement.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    onDelete={(id) => handleDeleteRow('pendingTickets', id)}
                    onTicketClick={(tn) => setLookupTicket(tn)}
                />
            </div>

            {/* Upcoming Projects */}
            <TableSection
                title="Upcoming Projects"
                data={currentReport.upcomingProjects}
                columns={[
                    { key: 'date', header: 'Date', width: 'w-24' },
                    { key: 'item', header: 'Project Name', align: 'left', width: 'w-64' },
                    { key: 'ticketNumber', header: 'Ref No', width: 'w-24' },
                    { key: 'assignee', header: 'Lead', width: 'w-32', options: technicians },
                    { key: 'status', header: 'Status', isStatus: true, width: 'w-28' },
                    { key: 'deadline', header: 'Deadline', width: 'w-24' },
                    { key: 'remarks', header: 'Remarks', align: 'left' }
                ]}
                onUpdate={(d) => handleUpdateSection('upcomingProjects', d)}
                onAdd={() => { setTicketType('project'); document.documentElement.scrollTo({ top: 0, behavior: 'smooth' }); }}
                onDelete={(id) => handleDeleteRow('upcomingProjects', id)}
            />
        </div>

        {/* --- Modals --- */}
        
        {/* Ticket Lookup */}
        {lookupTicket && (
            <TicketLookupModal 
                ticketNumber={lookupTicket} 
                date={selectedDate}
                data={{
                    main: currentReport.mainTickets,
                    collab: currentReport.collabTickets,
                    pending: currentReport.pendingTickets,
                    projects: currentReport.upcomingProjects
                }}
                onClose={() => setLookupTicket(null)}
            />
        )}

        {/* Maintenance Request Modal */}
        <MaintenanceModal 
            isOpen={isMaintenanceModalOpen}
            onClose={() => setIsMaintenanceModalOpen(false)}
            onSubmit={(data) => {
                 // Add directly to main tickets
                 const newId = generateId();
                 const newTicket = {
                     id: newId,
                     no: (currentReport.mainTickets.length + 1).toString(),
                     item: data.item,
                     ticketNumber: 'MNT-' + Math.floor(Math.random() * 1000),
                     createdBy: 'Maintenance Portal',
                     duration: '0',
                     assignee: data.assignee,
                     status: data.status,
                     priority: data.priority,
                     team: data.team,
                     ticketAgeHours: '0',
                     escalation: 'No',
                     remarks: data.remarks
                 } as MainTicket;
                 
                 handleUpdateSection('mainTickets', [...currentReport.mainTickets, newTicket]);
            }}
            technicians={technicians}
        />

        {/* Export / Google Integration Modal */}
        <GoogleIntegrationModal 
            isOpen={isExportModalOpen}
            onClose={() => setIsExportModalOpen(false)}
            onPrint={() => window.print()}
            currentReport={currentReport}
        />

    </div>
  );
};

export default ServiceDeskView;
