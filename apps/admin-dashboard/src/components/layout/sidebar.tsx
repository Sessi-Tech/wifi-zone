import React, { useState } from 'react';
import { Link, useRouter } from '@tanstack/react-router';
import { authClient } from '../../lib/auth-client';
import { 
  LayoutDashboard, 
  Ticket, 
  Wifi, 
  Settings, 
  Users, 
  ChevronLeft, 
  ChevronRight,
  HelpCircle,
  LogOut,
  Plus
} from 'lucide-react';

interface SidebarItemProps {
  to: string;
  icon: React.ElementType;
  label: string;
  isCollapsed: boolean;
}

const SidebarItem = ({ to, icon: Icon, label, isCollapsed }: SidebarItemProps) => (
  <Link
    to={to}
    className="flex items-center gap-3 p-3 rounded-2xl transition-all hover:bg-slate-100 text-slate-600 [&.active]:bg-primary/10 [&.active]:text-primary mb-1 group relative"
  >
    <Icon size={22} strokeWidth={2} />
    {!isCollapsed && <span className="font-medium">{label}</span>}
    {isCollapsed && (
      <div className="absolute left-full ml-2 px-2 py-1 bg-slate-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none z-50 whitespace-nowrap">
        {label}
      </div>
    )}
  </Link>
);

export function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const router = useRouter();

  const handleLogout = async () => {
    await authClient.signOut();
    window.location.href = '/login';
  };

  return (
    <aside 
      className={`h-screen bg-white border-r border-slate-200 transition-all duration-300 flex flex-col p-4 ${isCollapsed ? 'w-[80px]' : 'w-[260px]'}`}
    >
      {/* Logo Area */}
      <div className="flex items-center justify-between mb-10 px-2">
        {!isCollapsed && (
          <div className="flex flex-col">
            <span className="text-xl font-bold text-slate-900 tracking-tight">Cafe Admin</span>
            <span className="text-[10px] text-slate-400 font-medium uppercase tracking-widest mt-0.5">Network Control</span>
          </div>
        )}
        <button 
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
        >
          {isCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1">
        <SidebarItem to="/" icon={LayoutDashboard} label="Dashboard" isCollapsed={isCollapsed} />
        <SidebarItem to="/plans" icon={Wifi} label="Forfaits" isCollapsed={isCollapsed} />
        <SidebarItem to="/vouchers" icon={Ticket} label="Vouchers" isCollapsed={isCollapsed} />
        <SidebarItem to="/sessions" icon={Users} label="Sessions" isCollapsed={isCollapsed} />
        <SidebarItem to="/settings" icon={Settings} label="Paramètres" isCollapsed={isCollapsed} />
      </nav>

      {/* Action Button */}
      <div className="mt-6 mb-8">
        <button className={`bg-primary text-white rounded-2xl flex items-center justify-center transition-all hover:bg-primary/90 shadow-lg shadow-primary/20 p-3 w-full ${isCollapsed ? 'p-3' : 'gap-2'}`}>
          <Plus size={22} />
          {!isCollapsed && <span className="font-semibold">Nouveau Voucher</span>}
        </button>
      </div>

      {/* Footer Utility */}
      <div className="border-t border-slate-100 pt-6 space-y-1">
        <button className="flex items-center gap-3 p-3 w-full text-slate-500 hover:text-slate-900 transition-colors">
          <HelpCircle size={22} />
          {!isCollapsed && <span className="font-medium">Support</span>}
        </button>
        <button 
          onClick={handleLogout}
          className="flex items-center gap-3 p-3 w-full text-rose-500 hover:text-rose-600 transition-colors"
        >
          <LogOut size={22} />
          {!isCollapsed && <span className="font-medium">Déconnexion</span>}
        </button>
      </div>
    </aside>
  );
}
