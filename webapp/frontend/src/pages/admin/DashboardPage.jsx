import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../../api/client'
import StatsCard from '../../components/ui/StatsCard'
import Card from '../../components/ui/Card'
import Table from '../../components/ui/Table'
import Badge from '../../components/ui/Badge'
import CityTransit3D from '../../components/3d/CityTransit3D'
import BusTerminal3D from '../../components/3d/BusTerminal3D'
import {
  Users,
  Ticket,
  IndianRupee,
  QrCode,
  AlertTriangle,
  Star,
  Activity,
  ArrowUpRight,
  Bus,
  Layers,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'

export default function DashboardPage() {
  const [view3D, setView3D] = useState('corridor') // 'corridor' | 'depot'

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboardStats'],
    queryFn: async () => {
      const res = await api.get('/analytics/dashboard/stats')
      return res.data?.data || {}
    },
  })

  const { data: routeHealth = [], isLoading: healthLoading } = useQuery({
    queryKey: ['routeHealth'],
    queryFn: async () => {
      const res = await api.get('/analytics/route-health')
      return res.data?.data || []
    },
  })

  const { data: recentIssues = [] } = useQuery({
    queryKey: ['recentIssues'],
    queryFn: async () => {
      const res = await api.get('/issues')
      return (res.data?.data || []).slice(0, 5)
    },
  })

  const issuesColumns = [
    {
      key: 'id',
      header: 'ID',
      render: (val) => <span className="font-mono text-xs font-bold text-slate-500">#{val}</span>,
    },
    { key: 'routeName', header: 'Corridor Route' },
    { key: 'issueType', header: 'Type' },
    {
      key: 'severity',
      header: 'Severity',
      render: (val) => (
        <Badge variant={val === 'CRITICAL' ? 'danger' : val === 'HIGH' ? 'warning' : 'info'}>
          {val}
        </Badge>
      ),
    },
    { key: 'stopLocation', header: 'Stop / Landmark' },
    {
      key: 'status',
      header: 'Status',
      render: (val) => (
        <Badge variant={val === 'RESOLVED' ? 'success' : val === 'INVESTIGATING' ? 'warning' : 'danger'}>
          {val}
        </Badge>
      ),
    },
  ]

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Transit Operations Command Overview
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Real-time metrics, commuter pass revenue, and network health monitoring
        </p>
      </div>

      {/* 6 Key Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatsCard
          title="Total Users"
          value={statsData?.users ?? '--'}
          icon={Users}
          color="blue"
          subtitle="Registered commuters"
        />
        <StatsCard
          title="Active Passes"
          value={statsData?.activePasses ?? '--'}
          icon={Ticket}
          color="green"
          subtitle="Valid digital tickets"
        />
        <StatsCard
          title="Total Revenue"
          value={statsData?.revenue != null ? `Rs. ${Math.round(statsData.revenue)}` : '--'}
          icon={IndianRupee}
          color="amber"
          subtitle="Net fare collections"
        />
        <StatsCard
          title="QR Scans"
          value={statsData?.scans ?? '--'}
          icon={QrCode}
          color="purple"
          subtitle="Crew verifications"
        />
        <StatsCard
          title="Open Incidents"
          value={statsData?.openIssues ?? '--'}
          icon={AlertTriangle}
          color={statsData?.openIssues > 0 ? 'red' : 'green'}
          subtitle="Active route alerts"
        />
        <StatsCard
          title="Avg Rating"
          value={statsData?.avgRating != null ? `${statsData.avgRating.toFixed(1)} ★` : '--'}
          icon={Star}
          color="amber"
          subtitle="Commuter feedback"
        />
      </div>

      {/* 3D Real-Time Operations Digital Twin (Corridors & Central Depot) */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Activity className="h-4 w-4 text-blue-600" />
              Live 3D Transit Digital Twin (WebGL Operations Hub)
            </h3>
            <p className="text-xs text-slate-500">
              {view3D === 'corridor'
                ? '3D spatial visualization of Bangalore bus routes, live vehicles, and beacon waypoints'
                : '3D Central Bus Depot inspection: Terminal bays, EV rapid charging docks & live bus diagnostics'}
            </p>
          </div>

          {/* 3D View Selector */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setView3D('corridor')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                view3D === 'corridor'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Bus className="h-3.5 w-3.5" />
              Corridor Network 3D
            </button>
            <button
              onClick={() => setView3D('depot')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                view3D === 'depot'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Central Depot & Fleet 3D
            </button>
          </div>
        </div>

        {view3D === 'corridor' ? (
          <CityTransit3D height="480px" />
        ) : (
          <BusTerminal3D height="480px" />
        )}
      </div>

      {/* Corridor Health Chart */}
      <Card>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Activity className="h-4 w-4 text-blue-600" />
              Corridor Reliability Health Index (0 - 100%)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Composite score calculated from on-time punctuality, commuter ratings, and open incidents
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-400">Target: ≥85%</span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={routeHealth.slice(0, 8)}
              margin={{ top: 10, right: 10, left: -20, bottom: 25 }}
            >
              <XAxis
                dataKey="routeName"
                tick={{ fontSize: 10, fill: '#64748b' }}
                interval={0}
                angle={-15}
                textAnchor="end"
              />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b' }} />
              <Tooltip
                formatter={(val) => [`${val}%`, 'Health Index']}
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderRadius: '12px',
                  color: '#fff',
                  border: 'none',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="healthScore" radius={[6, 6, 0, 0]}>
                {routeHealth.slice(0, 8).map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={
                      entry.healthScore >= 80
                        ? '#10b981'
                        : entry.healthScore >= 50
                        ? '#f59e0b'
                        : '#ef4444'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Live Dispatched Incidents */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-600" />
            Live Route Incidents & Operational Dispatch
          </h3>
          <span className="text-xs text-slate-400">Latest 5 events</span>
        </div>

        <Table
          columns={issuesColumns}
          data={recentIssues}
          emptyMessage="No route incidents reported currently."
        />
      </Card>
    </div>
  )
}
