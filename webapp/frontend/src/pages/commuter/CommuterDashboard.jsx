import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import api from '../../api/client'
import {
  Ticket,
  PlusCircle,
  AlertTriangle,
  Star,
  Search,
  ShieldAlert,
  Calendar,
  CheckCircle2,
  Clock,
  ArrowRight,
  Bus,
  Layers,
} from 'lucide-react'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Spinner from '../../components/ui/Spinner'
import HoloBusPass3D from '../../components/3d/HoloBusPass3D'
import CityTransit3D from '../../components/3d/CityTransit3D'
import BusInterior3D from '../../components/3d/BusInterior3D'

export default function CommuterDashboard() {
  const { user } = useAuth()
  const [view3D, setView3D] = useState('interior')

  // Active Pass
  const { data: activePass, isLoading: passLoading } = useQuery({
    queryKey: ['activePass'],
    queryFn: async () => {
      const res = await api.get('/passes/active')
      return res.data?.data || null
    },
  })

  // Active Broadcast Alerts
  const { data: alerts = [] } = useQuery({
    queryKey: ['activeAlerts'],
    queryFn: async () => {
      const res = await api.get('/alerts')
      return res.data?.data || []
    },
  })

  // My issues
  const { data: myIssues = [] } = useQuery({
    queryKey: ['myIssues'],
    queryFn: async () => {
      const res = await api.get('/issues')
      return res.data?.data || []
    },
  })

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Namaskara, {user?.name}! 👋
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Student Commuter Pass & Transit Safety Dashboard
          </p>
        </div>
        <Link to="/commuter/get-pass">
          <Button variant="primary" className="flex items-center gap-2 shadow-md">
            <PlusCircle className="h-4 w-4" />
            Apply For Pass
          </Button>
        </Link>
      </div>

      {/* Broadcast Advisory Banner if any */}
      {alerts.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-900">
          <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="font-bold text-xs uppercase tracking-wider text-amber-700">Transit Advisory</span>
              <span className="text-[10px] bg-amber-200/60 px-2 py-0.2 rounded font-semibold text-amber-800">
                {alerts[0].severity}
              </span>
            </div>
            <p className="text-sm font-bold mt-0.5">{alerts[0].title}</p>
            <p className="text-xs text-amber-800 mt-0.5">{alerts[0].message}</p>
          </div>
        </div>
      )}

      {/* Digital Pass Showcase */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
            <Ticket className="h-4 w-4 text-blue-600" />
            Active 3D Holographic Pass (Gyro-Tilt Active)
          </h2>
          <span className="text-xs text-blue-600 font-semibold">Hover / Tilt card in 3D</span>
        </div>

        {passLoading ? (
          <div className="h-48 rounded-2xl bg-white border border-slate-200 flex items-center justify-center">
            <Spinner size="md" />
          </div>
        ) : activePass ? (
          <div className="py-2">
            <HoloBusPass3D pass={activePass} />
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-8 text-center">
            <Ticket className="h-12 w-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">No Active Pass</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              You do not have an active bus pass for Bangalore transit routes. Apply below to generate a digital pass instantly.
            </p>
            <Link to="/commuter/get-pass" className="inline-block mt-4">
              <Button variant="primary">Get Student Pass Now</Button>
            </Link>
          </div>
        )}
      </div>

      {/* 3D Live Transit & Vehicle Cabin Hub */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <Bus className="h-4 w-4 text-blue-600" />
              Live 3D Transit & Vehicle Cabin Explorer
            </h2>
            <p className="text-xs text-slate-500">
              {view3D === 'interior'
                ? 'Inspect 3D passenger cabin, priority seats, and test on-board contactless validator'
                : 'Interactive 3D route network with animated detailed buses, flyovers, and live stop waypoints'}
            </p>
          </div>

          {/* 3D View Selector */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setView3D('interior')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                view3D === 'interior'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Bus className="h-3.5 w-3.5" />
              3D Bus Cabin & Seats
            </button>
            <button
              onClick={() => setView3D('corridor')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                view3D === 'corridor'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              3D Corridor Network
            </button>
          </div>
        </div>

        {view3D === 'interior' ? (
          <BusInterior3D height="460px" />
        ) : (
          <CityTransit3D height="420px" />
        )}
      </div>

      {/* Quick Action Hub */}
      <div>
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">
          Transit Services Hub
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <Link
            to="/commuter/get-pass"
            className="flex flex-col items-center text-center p-4 rounded-2xl bg-white border border-slate-200 hover:border-blue-500 hover:shadow-md transition group"
          >
            <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2.5 group-hover:scale-110 transition">
              <PlusCircle className="h-5 w-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 group-hover:text-blue-600">Book Pass</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Instant Digital</span>
          </Link>

          <Link
            to="/commuter/my-passes"
            className="flex flex-col items-center text-center p-4 rounded-2xl bg-white border border-slate-200 hover:border-indigo-500 hover:shadow-md transition group"
          >
            <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-2.5 group-hover:scale-110 transition">
              <Ticket className="h-5 w-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 group-hover:text-indigo-600">My Passes</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Pass Ledger</span>
          </Link>

          <Link
            to="/commuter/report-issue"
            className="flex flex-col items-center text-center p-4 rounded-2xl bg-white border border-slate-200 hover:border-amber-500 hover:shadow-md transition group"
          >
            <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-2.5 group-hover:scale-110 transition">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 group-hover:text-amber-600">Report Issue</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Traffic / Delay</span>
          </Link>

          <Link
            to="/commuter/feedback"
            className="flex flex-col items-center text-center p-4 rounded-2xl bg-white border border-slate-200 hover:border-emerald-500 hover:shadow-md transition group"
          >
            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2.5 group-hover:scale-110 transition">
              <Star className="h-5 w-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 group-hover:text-emerald-600">Rate Ride</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Feedback</span>
          </Link>

          <Link
            to="/commuter/lost-found"
            className="flex flex-col items-center text-center p-4 rounded-2xl bg-white border border-slate-200 hover:border-purple-500 hover:shadow-md transition group"
          >
            <div className="h-10 w-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-2.5 group-hover:scale-110 transition">
              <Search className="h-5 w-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 group-hover:text-purple-600">Lost & Found</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Depot Custody</span>
          </Link>

          <Link
            to="/commuter/sos"
            className="flex flex-col items-center text-center p-4 rounded-2xl bg-rose-50 border border-rose-200 hover:border-rose-500 hover:shadow-md transition group"
          >
            <div className="h-10 w-10 rounded-xl bg-rose-600 text-white flex items-center justify-center mb-2.5 group-hover:scale-110 transition shadow-sm animate-pulse">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <span className="text-xs font-bold text-rose-700">Emergency SOS</span>
            <span className="text-[10px] text-rose-500 mt-0.5">Instant Alert</span>
          </Link>
        </div>
      </div>

      {/* Recent Reported Issues */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-slate-900">My Route Issue Reports</h3>
          <Link to="/commuter/report-issue" className="text-xs font-semibold text-blue-600 hover:underline">
            + Report New
          </Link>
        </div>

        {myIssues.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {myIssues.slice(0, 4).map((issue) => (
              <div key={issue.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-800">{issue.issueType.replace('_', ' ')}</span>
                  <p className="text-slate-500 mt-0.5">
                    {issue.routeName} · {issue.stopLocation || 'Corridor stop'}
                  </p>
                </div>
                <div className="text-right">
                  <Badge
                    variant={
                      issue.status === 'RESOLVED'
                        ? 'success'
                        : issue.status === 'INVESTIGATING'
                        ? 'warning'
                        : 'info'
                    }
                  >
                    {issue.status}
                  </Badge>
                  <p className="text-[10px] text-slate-400 mt-0.5">{issue.createdAt}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 text-center py-6">
            You haven't reported any route delays or transit issues yet.
          </p>
        )}
      </Card>
    </div>
  )
}
