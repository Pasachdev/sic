import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  PlusCircle,
  CheckSquare,
  Users,
  Building2,
  Tags,
  BarChart3,
  FileSpreadsheet,
  HelpCircle,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import clsx from 'clsx';

export const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const role = user?.role?.toLowerCase() || 'citizen';

  const citizenNav = [
    { name: 'Dashboard', path: '/citizen/dashboard', icon: LayoutDashboard },
    { name: 'My Complaints', path: '/citizen/complaints', icon: FileText },
    { name: 'Submit Complaint', path: '/citizen/submit', icon: PlusCircle },
  ];

  const officerNav = [
    { name: 'Dashboard', path: '/officer/dashboard', icon: LayoutDashboard },
    { name: 'Assigned Complaints', path: '/officer/complaints', icon: CheckSquare },
  ];

  const adminNav = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'All Complaints', path: '/admin/complaints', icon: FileText },
    { name: 'Manage Users', path: '/admin/users', icon: Users },
    { name: 'Departments', path: '/admin/departments', icon: Building2 },
    { name: 'Categories', path: '/admin/categories', icon: Tags },
    { name: 'Analytics', path: '/admin/analytics', icon: BarChart3 },
    { name: 'Export & Reports', path: '/admin/reports', icon: FileSpreadsheet },
  ];

  let navItems = citizenNav;
  if (role === 'admin') navItems = adminNav;
  else if (role === 'officer') navItems = officerNav;

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar container */}
      <aside
        className={clsx(
          'fixed top-16 bottom-0 left-0 z-40 w-64 bg-white border-r border-gray-200/80 transform transition-transform duration-200 ease-in-out lg:translate-x-0 flex flex-col justify-between py-6 px-4',
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        )}
      >
        <div className="space-y-6">
          <div className="px-3">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              {role === 'admin' ? 'Administration' : role === 'officer' ? 'Officer Portal' : 'Citizen Menu'}
            </p>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    clsx(
                      'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-blue-50 text-blue-700 font-semibold'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    )
                  }
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Help/Support box */}
        <div className="pt-4 border-t border-gray-100">
          <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
            <div className="flex items-center gap-2 text-slate-700 text-xs font-semibold mb-1">
              <ShieldAlert className="w-4 h-4 text-blue-600" />
              <span>SFIC 2026 Initiative</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-normal">
              Transparent, automated grievance redressal with AI intelligence.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
