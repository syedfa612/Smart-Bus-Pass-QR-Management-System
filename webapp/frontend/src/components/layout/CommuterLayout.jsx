import React from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import {
  Bus,
  Ticket,
  PlusCircle,
  AlertTriangle,
  Star,
  Search,
  ShieldAlert,
  LogOut,
  User,
} from 'lucide-react'

export default function CommuterLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const navItems = [
    { to: '/commuter', label: 'Transit Hub', icon: Bus, end: true },
    { to: '/commuter/get-pass', label: 'Book Pass', icon: PlusCircle },
    { to: '/commuter/my-passes', label: 'My Passes', icon: Ticket },
    { to: '/commuter/report-issue', label: 'Report Issue', icon: AlertTriangle },
    { to: '/commuter/feedback', label: 'Rate Ride', icon: Star },
    { to: '/commuter/lost-found', label: 'Lost & Found', icon: Search },
    { to: '/commuter/sos', label: 'Emergency SOS', icon: ShieldAlert, isSos: true },
  ]

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md">
                <Bus className="h-5 w-5" />
              </div>
              <div>
                <span className="font-extrabold text-slate-900 tracking-tight text-base">SmartBus Pass</span>
                <span className="hidden sm:inline-block ml-2 px-2 py-0.5 text-[10px] font-bold bg-blue-50 text-blue-700 rounded-full border border-blue-200">
                  Bangalore Metro Corridor
                </span>
              </div>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon
                if (item.isSos) {
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className="ml-2 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition shadow-sm animate-pulse"
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </NavLink>
                  )
                }
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                        isActive
                          ? 'bg-blue-50 text-blue-700 font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </nav>

            {/* User profile & logout */}
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
                  <User className="h-4 w-4" />
                </div>
                <div className="text-left text-xs">
                  <p className="font-bold text-slate-800 leading-tight">{user?.name}</p>
                  <p className="text-[10px] text-slate-500">{user?.email}</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Nav strip */}
        <div className="md:hidden flex overflow-x-auto py-2 px-4 gap-2 border-t border-slate-100 bg-slate-50">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex-shrink-0 px-2.5 py-1 text-xs font-semibold rounded-md ${
                  item.isSos
                    ? 'bg-rose-600 text-white'
                    : isActive
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-slate-700 border border-slate-200'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        © 2026 Bangalore Transit Corporation · Smart Public Transport Pass & Route Monitoring
      </footer>
    </div>
  )
}
