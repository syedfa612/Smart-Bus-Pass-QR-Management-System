import React from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import {
  LayoutDashboard,
  AlertTriangle,
  MessageSquare,
  Activity,
  Users,
  Ticket,
  Search,
  MapPin,
  Bell,
  ShieldCheck,
  LogOut,
  Bus,
} from 'lucide-react'

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const navItems = [
    { to: '/admin', label: 'Command Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/incidents', label: 'Incidents & Dispatch', icon: AlertTriangle },
    { to: '/admin/feedback', label: 'Commuter Feedback', icon: MessageSquare },
    { to: '/admin/route-health', label: 'Route Reliability', icon: Activity },
    { to: '/admin/users', label: 'User Governance', icon: Users },
    { to: '/admin/passes', label: 'Passes Ledger', icon: Ticket },
    { to: '/admin/lost-found', label: 'Lost & Found', icon: Search },
    { to: '/admin/routes', label: 'Corridor Networks', icon: MapPin },
    { to: '/admin/alerts', label: 'Transit Broadcasts', icon: Bell },
    { to: '/admin/audit-log', label: 'Security Audit Log', icon: ShieldCheck },
  ]

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="flex h-screen bg-slate-50 text-slate-800 font-sans antialiased overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 bg-slate-900 text-slate-300 flex flex-col border-r border-slate-800">
        {/* Brand Header */}
        <div className="h-16 flex items-center px-6 gap-3 border-b border-slate-800 bg-slate-950">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md">
            <Bus className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white tracking-wide">SMARTBUS CTRL</h1>
            <p className="text-[10px] text-blue-400 font-semibold uppercase tracking-wider">Transit Authority</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`
                }
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        {/* User Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="h-8 w-8 rounded-full bg-blue-600/30 border border-blue-500/40 text-blue-400 font-bold flex items-center justify-center text-xs">
              {user?.name?.charAt(0) || 'A'}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
              <span className="inline-block px-1.5 py-0.2 text-[9px] font-bold bg-blue-900/50 text-blue-300 rounded border border-blue-700/50">
                ADMIN
              </span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Sign out"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between z-10 shadow-xs">
          <div>
            <h2 className="text-base font-bold text-slate-800">Bangalore Transit Operations Center</h2>
            <p className="text-xs text-slate-500">Live system status: Connected · 20k Concurrent Capacity Active</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Server Healthy
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-8 bg-slate-50">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
