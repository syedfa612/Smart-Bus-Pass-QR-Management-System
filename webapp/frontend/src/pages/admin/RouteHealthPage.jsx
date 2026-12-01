import React, { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../../api/client'
import Card from '../../components/ui/Card'
import Table from '../../components/ui/Table'
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  Star,
  Search,
  ShieldCheck,
  TrendingUp,
  Bus,
} from 'lucide-react'

export default function RouteHealthPage() {
  const [searchTerm, setSearchTerm] = useState('')

  const { data: healthData = [], isLoading } = useQuery({
    queryKey: ['routeHealthIndex'],
    queryFn: async () => {
      const res = await api.get('/analytics/route-health')
      return res.data?.data || []
    },
  })

  // Filtered
  const filteredData = useMemo(() => {
    return healthData.filter((r) =>
      (r.routeName || '').toLowerCase().includes(searchTerm.toLowerCase())
    )
  }, [healthData, searchTerm])

  // Summary Metrics
  const totalCorridors = healthData.length
  const avgHealth =
    totalCorridors > 0
      ? Math.round(
          healthData.reduce((acc, r) => acc + (r.healthScore || 0), 0) / totalCorridors
        )
      : 0
  const optimalCount = healthData.filter((r) => (r.healthScore || 0) >= 80).length
  const criticalCount = healthData.filter((r) => (r.healthScore || 0) < 50).length

  const columns = [
    {
      key: 'routeId',
      header: 'Route ID',
      render: (val) => (
        <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
          R-{val}
        </span>
      ),
    },
    {
      key: 'routeName',
      header: 'Corridor Name',
      render: (val) => (
        <div className="flex items-center gap-2">
          <Bus className="h-3.5 w-3.5 text-blue-500" />
          <span className="font-bold text-slate-900 text-xs">{val}</span>
        </div>
      ),
    },
    {
      key: 'avgRating',
      header: 'Commuter Rating',
      render: (val) => (
        <span className="font-bold text-amber-500 inline-flex items-center gap-1 text-xs">
          {val > 0 ? `${val.toFixed(1)} ★` : 'No reviews'}
        </span>
      ),
    },
    {
      key: 'feedbackCount',
      header: 'Total Feedback',
      render: (val) => <span className="text-xs text-slate-600">{val}</span>,
    },
    {
      key: 'openIssues',
      header: 'Active Incidents',
      render: (val) => (
        <span
          className={`font-bold text-xs px-2 py-0.5 rounded ${
            val > 0 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
          }`}
        >
          {val} {val > 0 ? 'Active' : 'Clear'}
        </span>
      ),
    },
    {
      key: 'totalIssues',
      header: 'Historical Logs',
      render: (val) => <span className="text-xs text-slate-500">{val} logs</span>,
    },
    {
      key: 'healthScore',
      header: 'Reliability Index (0-100%)',
      render: (val) => {
        const color =
          val >= 80 ? 'bg-emerald-500' : val >= 50 ? 'bg-amber-500' : 'bg-rose-500'
        return (
          <div className="flex items-center gap-3">
            <div className="w-28 bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200">
              <div className={`h-full rounded-full ${color}`} style={{ width: `${val}%` }} />
            </div>
            <span
              className={`text-xs font-black ${
                val >= 80 ? 'text-emerald-700' : val >= 50 ? 'text-amber-700' : 'text-rose-700'
              }`}
            >
              {val}%
            </span>
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
          <Activity className="h-6 w-6 text-emerald-600" />
          Smart Corridor Reliability Health Index (0 - 100%)
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Automated algorithmic scoring calculated from on-time punctuality, commuter ratings, and open road incident logs
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Network Health</span>
            <Activity className="h-4 w-4 text-blue-600" />
          </div>
          <div className="flex items-baseline gap-1">
            <p className="text-2xl font-black text-slate-900">{avgHealth}%</p>
          </div>
          <span className="text-[11px] text-slate-500">Systemwide average</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Optimal Corridors</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-600">{optimalCount}</p>
          <span className="text-[11px] text-emerald-700 font-semibold">≥80% Reliability Score</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Corridors at Risk</span>
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          </div>
          <p className="text-2xl font-black text-rose-600">{criticalCount}</p>
          <span className="text-[11px] text-rose-700 font-semibold">&lt;50% Score (Delays)</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Monitored</span>
            <Bus className="h-4 w-4 text-purple-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{totalCorridors}</p>
          <span className="text-[11px] text-slate-500">Active arterial lines</span>
        </div>
      </div>

      {/* Corridor Table */}
      <Card>
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search corridor or terminals..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </div>
        </div>

        <Table
          columns={columns}
          data={filteredData}
          loading={isLoading}
          emptyMessage="No route health data found."
        />
      </Card>
    </div>
  )
}
