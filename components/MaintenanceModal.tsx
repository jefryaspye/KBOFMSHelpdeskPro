
import React, { useState, useEffect } from 'react';
import { 
  Wrench, 
  Network, 
  LifeBuoy, 
  HardHat, 
  X, 
  Calendar, 
  User, 
  CheckCircle2, 
  AlertTriangle,
  AlignLeft,
  ChevronDown
} from 'lucide-react';

interface MaintenanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
  technicians: string[];
}

const TEAMS = [
  { id: 'Technician', label: 'Technician', icon: Wrench, color: 'bg-blue-100 text-blue-600', border: 'border-blue-200' },
  { id: 'Support', label: 'Support', icon: LifeBuoy, color: 'bg-purple-100 text-purple-600', border: 'border-purple-200' },
  { id: 'Facilities', label: 'Facility', icon: HardHat, color: 'bg-orange-100 text-orange-600', border: 'border-orange-200' },
  { id: 'Networking', label: 'Network', icon: Network, color: 'bg-emerald-100 text-emerald-600', border: 'border-emerald-200' },
];

const MaintenanceModal: React.FC<MaintenanceModalProps> = ({ isOpen, onClose, onSubmit, technicians }) => {
  const [selectedTeam, setSelectedTeam] = useState('Technician');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [assignee, setAssignee] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [dueDate, setDueDate] = useState('');
  
  // Dropdown state
  const [isAssigneeOpen, setIsAssigneeOpen] = useState(false);

  // Reset form when opened
  useEffect(() => {
    if (isOpen) {
      setSubject('');
      setDescription('');
      setAssignee('');
      setPriority('Medium');
      setDueDate(new Date().toISOString().split('T')[0]);
      setSelectedTeam('Technician');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      item: subject,
      team: selectedTeam,
      assignee: assignee || 'Unassigned',
      priority,
      remarks: description,
      dueDate,
      status: 'Scheduled'
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4 animate-in fade-in duration-200">
      
      {/* Modal Container */}
      <div className="bg-white dark:bg-neutral-900 w-full h-[95vh] md:h-auto md:max-h-[90vh] md:max-w-lg rounded-t-2xl md:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-full md:slide-in-from-bottom-10 duration-300">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 dark:border-neutral-800 flex justify-between items-center bg-gray-50 dark:bg-neutral-950">
          <div>
            <h2 className="text-lg font-bold text-gray-800 dark:text-white">Maintenance Request</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">Log a new task or work order</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 bg-white dark:bg-neutral-800 rounded-full shadow-sm border border-gray-200 dark:border-neutral-700 text-gray-500 hover:text-gray-800 dark:hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Team Selector */}
          <div>
            <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-3">Select Maintenance Team</label>
            <div className="grid grid-cols-2 gap-3">
              {TEAMS.map((team) => {
                const Icon = team.icon;
                const isSelected = selectedTeam === team.id;
                return (
                  <button
                    key={team.id}
                    type="button"
                    onClick={() => setSelectedTeam(team.id)}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all duration-200 ${
                      isSelected 
                        ? `${team.color} ${team.border} ring-2 ring-offset-2 ring-blue-100 dark:ring-offset-neutral-900` 
                        : 'bg-gray-50 dark:bg-neutral-800 border-transparent text-gray-500 hover:bg-gray-100 dark:hover:bg-neutral-700'
                    }`}
                  >
                    <Icon size={24} className="mb-2" />
                    <span className="text-xs font-bold">{team.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Form Fields */}
          <form id="maintenance-form" onSubmit={handleSubmit} className="space-y-5">
            
            {/* Subject */}
            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1.5">Task Subject</label>
              <input 
                type="text" 
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. AC Maintenance Room 101"
                className="w-full p-3 bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:text-white transition-all"
              />
            </div>

            {/* Assignee & Priority Grid */}
            <div className="grid grid-cols-2 gap-4">
              
              {/* Assignee Searchable */}
              <div className="relative">
                <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1.5">Assign Technician</label>
                <div className="relative">
                  <User className="absolute left-3 top-3 text-gray-400" size={16} />
                  <input 
                    type="text" 
                    value={assignee}
                    onChange={(e) => { setAssignee(e.target.value); setIsAssigneeOpen(true); }}
                    onFocus={() => setIsAssigneeOpen(true)}
                    onBlur={() => setTimeout(() => setIsAssigneeOpen(false), 200)}
                    placeholder="Select..."
                    className="w-full p-2.5 pl-9 bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:text-white"
                  />
                  <ChevronDown className="absolute right-3 top-3 text-gray-400" size={16} />
                </div>
                {isAssigneeOpen && (
                  <div className="absolute z-20 w-full mt-1 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg shadow-xl max-h-40 overflow-y-auto">
                    {technicians
                      .filter(t => t.toLowerCase().includes(assignee.toLowerCase()))
                      .map(t => (
                        <div 
                          key={t}
                          className="px-3 py-2 hover:bg-blue-50 dark:hover:bg-blue-900/30 cursor-pointer text-sm text-gray-700 dark:text-gray-200"
                          onClick={() => { setAssignee(t); setIsAssigneeOpen(false); }}
                        >
                          {t}
                        </div>
                      ))
                    }
                  </div>
                )}
              </div>

              {/* Priority */}
              <div>
                <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1.5">Priority</label>
                <div className="relative">
                  <AlertTriangle className="absolute left-3 top-3 text-gray-400" size={16} />
                  <select 
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full p-2.5 pl-9 bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:text-white appearance-none"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-3 text-gray-400 pointer-events-none" size={16} />
                </div>
              </div>
            </div>

            {/* Date */}
            <div>
               <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1.5">Scheduled Date</label>
               <div className="relative">
                  <Calendar className="absolute left-3 top-3 text-gray-400" size={16} />
                  <input 
                    type="date" 
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full p-2.5 pl-9 bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:text-white"
                  />
               </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-1.5">Details / Instructions</label>
              <div className="relative">
                <AlignLeft className="absolute left-3 top-3 text-gray-400" size={16} />
                <textarea 
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 pl-9 bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:text-white resize-none"
                  placeholder="Enter maintenance procedures..."
                />
              </div>
            </div>

          </form>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-gray-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 md:rounded-b-2xl pb-8 md:pb-4">
          <button 
            type="submit" 
            form="maintenance-form"
            className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-600/20 transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <CheckCircle2 size={20} /> Schedule Maintenance
          </button>
        </div>

      </div>
    </div>
  );
};

export default MaintenanceModal;
