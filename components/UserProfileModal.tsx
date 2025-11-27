
import React, { useState, useEffect } from 'react';
import { User, Shield, Briefcase, Building, Save, X, CheckCircle2, Crown, Users, Lock, BadgeCheck, ChevronRight, Info } from 'lucide-react';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: string;
  onUpdate: (data: { name: string; role: string; group: string; department: string }) => void;
  initialRole?: string;
  initialGroup?: string;
  initialDept?: string;
}

const ROLE_GROUPS = {
  'User Group': {
    icon: Users,
    color: 'text-blue-600 bg-blue-100 dark:text-blue-400 dark:bg-blue-900/20',
    roles: ['Customer Service (CS)', 'Help Desk Technician'],
    desc: 'Read/Write Access. No Database/Settings Access.'
  },
  'Administrator Group': {
    icon: Lock,
    color: 'text-purple-600 bg-purple-100 dark:text-purple-400 dark:bg-purple-900/20',
    roles: ['System Administrator', 'Database Manager'],
    desc: 'Full System Access (Read/Write/DB/Settings).'
  },
  'C-Suite Group': {
    icon: Crown,
    color: 'text-amber-600 bg-amber-100 dark:text-amber-400 dark:bg-amber-900/20',
    roles: ['Human Resources (HR)', 'Area Manager (AM)', 'Manager (MGR)', 'Project Director (PD)', 'Chief Executive Officer (CEO)'],
    desc: 'Read-Only Access. Strategic View.'
  }
};

const DEPARTMENTS = [
  'IT Support',
  'Facilities Management',
  'Human Resources',
  'Operations',
  'Executive Office',
  'Vendor Management'
];

const UserProfileModal: React.FC<UserProfileModalProps> = ({ 
    isOpen, 
    onClose, 
    currentUser, 
    onUpdate,
    initialRole = 'Help Desk Technician',
    initialGroup = 'User Group',
    initialDept = 'IT Support'
}) => {
  const [name, setName] = useState(currentUser);
  const [email, setEmail] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>(initialGroup);
  const [selectedRole, setSelectedRole] = useState<string>(initialRole);
  const [department, setDepartment] = useState(initialDept);
  const [isSaved, setIsSaved] = useState(false);

  // Sync state when props change or modal opens
  useEffect(() => {
    if (isOpen) {
      setName(currentUser);
      // Simulate email generation
      setEmail(currentUser.toLowerCase().replace(/\s+/g, '.') + '@helpdeskpro.com');
      
      // Only update if props provided valid values
      if (initialGroup) setSelectedGroup(initialGroup);
      if (initialRole) setSelectedRole(initialRole);
      if (initialDept) setDepartment(initialDept);
      
      setIsSaved(false);
    }
  }, [isOpen, currentUser, initialRole, initialGroup, initialDept]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Persist to localStorage for cross-session consistency
    localStorage.setItem('kbofms_auth_session', name);
    localStorage.setItem('kbofms_auth_role', selectedRole);
    localStorage.setItem('kbofms_auth_group', selectedGroup);
    localStorage.setItem('kbofms_auth_dept', department);

    onUpdate({
        name,
        role: selectedRole,
        group: selectedGroup,
        department
    });

    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 1500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-neutral-900 w-full max-w-2xl rounded-2xl shadow-2xl border border-gray-200 dark:border-neutral-800 flex flex-col overflow-hidden max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 dark:border-neutral-800 flex justify-between items-center bg-gradient-to-r from-gray-50 to-gray-100 dark:from-neutral-900 dark:to-neutral-800">
          <div className="flex items-center gap-3">
            <div className="p-2bg-white dark:bg-neutral-700 rounded-full shadow-sm">
                <BadgeCheck className="text-blue-600 dark:text-blue-400" size={24} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-800 dark:text-white">User Profile & Permissions</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">Manage enterprise roles & access levels</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-full hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          <form onSubmit={handleSave} className="space-y-8">
            
            {/* Section 1: Personal Info */}
            <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase text-gray-400 dark:text-gray-500 tracking-wider flex items-center gap-2">
                    <User size={14} /> Personal Details
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Full Name</label>
                        <input 
                            type="text" 
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full p-2.5 bg-gray-50 dark:bg-neutral-800 border border-gray-300 dark:border-neutral-700 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none dark:text-white transition-all"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Enterprise Email</label>
                        <input 
                            type="email" 
                            value={email}
                            readOnly
                            className="w-full p-2.5 bg-gray-100 dark:bg-neutral-900/50 border border-gray-300 dark:border-neutral-700 rounded-lg text-gray-500 cursor-not-allowed outline-none"
                        />
                    </div>
                </div>
            </div>

            {/* Section 2: Department */}
            <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase text-gray-400 dark:text-gray-500 tracking-wider flex items-center gap-2">
                    <Building size={14} /> Department Assignment
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {DEPARTMENTS.map(dept => (
                        <button
                            key={dept}
                            type="button"
                            onClick={() => setDepartment(dept)}
                            className={`p-2.5 text-sm rounded-lg border text-left transition-all flex items-center justify-between group ${
                                department === dept 
                                ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 font-bold' 
                                : 'bg-white dark:bg-neutral-800 border-gray-200 dark:border-neutral-700 text-gray-600 dark:text-gray-400 hover:border-blue-300'
                            }`}
                        >
                            {dept}
                            {department === dept && <CheckCircle2 size={14} className="text-blue-600 dark:text-blue-400" />}
                        </button>
                    ))}
                </div>
            </div>

            {/* Section 3: Enterprise Roles */}
            <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase text-gray-400 dark:text-gray-500 tracking-wider flex items-center gap-2">
                    <Shield size={14} /> Enterprise Role Selection
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Group Selection */}
                    <div className="space-y-2">
                        <label className="text-xs font-semibold text-gray-500 mb-2 block">Select Group</label>
                        {Object.entries(ROLE_GROUPS).map(([groupName, groupData]) => {
                            const Icon = groupData.icon;
                            const isSelected = selectedGroup === groupName;
                            return (
                                <button
                                    key={groupName}
                                    type="button"
                                    onClick={() => { setSelectedGroup(groupName); setSelectedRole(groupData.roles[0]); }}
                                    className={`w-full p-3 rounded-xl border flex items-center gap-3 transition-all ${
                                        isSelected 
                                        ? 'border-gray-400 dark:border-gray-500 bg-gray-50 dark:bg-neutral-800 shadow-sm ring-1 ring-gray-400' 
                                        : 'border-transparent hover:bg-gray-50 dark:hover:bg-neutral-800 text-gray-500'
                                    }`}
                                >
                                    <div className={`p-2 rounded-lg ${groupData.color}`}>
                                        <Icon size={18} />
                                    </div>
                                    <div className="text-left">
                                        <div className={`text-sm font-bold ${isSelected ? 'text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-400'}`}>{groupName}</div>
                                    </div>
                                    {isSelected && <ChevronRight size={16} className="ml-auto text-gray-400" />}
                                </button>
                            );
                        })}
                    </div>

                    {/* Role Selection */}
                    <div className="md:col-span-2 bg-gray-50 dark:bg-neutral-800 rounded-xl p-4 border border-gray-200 dark:border-neutral-700 flex flex-col h-full">
                        <label className="text-xs font-semibold text-gray-500 mb-3 block">Available Roles in {selectedGroup}</label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
                            {ROLE_GROUPS[selectedGroup as keyof typeof ROLE_GROUPS].roles.map(role => (
                                <button
                                    key={role}
                                    type="button"
                                    onClick={() => setSelectedRole(role)}
                                    className={`p-3 rounded-lg text-sm text-left border transition-all flex items-center justify-between ${
                                        selectedRole === role 
                                        ? 'bg-white dark:bg-neutral-700 border-indigo-500 text-indigo-700 dark:text-indigo-300 shadow-md font-bold ring-1 ring-indigo-500' 
                                        : 'bg-white dark:bg-neutral-900 border-gray-200 dark:border-neutral-700 text-gray-600 dark:text-gray-400 hover:border-indigo-300'
                                    }`}
                                >
                                    {role}
                                    {selectedRole === role && <Briefcase size={14} />}
                                </button>
                            ))}
                        </div>
                        <div className="mt-auto p-3 bg-blue-50/50 dark:bg-blue-900/10 rounded-lg border border-blue-100 dark:border-blue-900/30 text-xs text-blue-800 dark:text-blue-300">
                            <div className="font-bold mb-1 flex items-center gap-1"><Info size={12} /> Permission Scope:</div>
                            <div>{ROLE_GROUPS[selectedGroup as keyof typeof ROLE_GROUPS].desc}</div>
                        </div>
                    </div>
                </div>
            </div>

          </form>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 dark:border-neutral-800 bg-gray-50 dark:bg-neutral-900 flex justify-end gap-3">
            <button 
                onClick={onClose}
                className="px-5 py-2.5 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors"
            >
                Cancel
            </button>
            <button 
                onClick={handleSave}
                className={`px-6 py-2.5 rounded-lg text-sm font-bold text-white shadow-lg transition-all flex items-center gap-2 ${isSaved ? 'bg-green-600' : 'bg-gray-900 dark:bg-blue-600 hover:bg-black dark:hover:bg-blue-700'}`}
            >
                {isSaved ? <CheckCircle2 size={18} /> : <Save size={18} />}
                {isSaved ? 'Profile Updated' : 'Save Changes'}
            </button>
        </div>

      </div>
    </div>
  );
};

export default UserProfileModal;
