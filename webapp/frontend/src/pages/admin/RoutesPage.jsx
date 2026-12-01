import React, { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../api/client'
import Card from '../../components/ui/Card'
import Table from '../../components/ui/Table'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import Badge from '../../components/ui/Badge'
import {
  MapPin,
  Plus,
  DollarSign,
  Search,
  Bus,
  Activity,
  Layers,
  Edit2,
  Trash2,
  CheckCircle2,
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function RoutesPage() {
  const queryClient = useQueryClient()
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [newRouteName, setNewRouteName] = useState('')
  const [newRouteFare, setNewRouteFare] = useState('500')

  const [editRoute, setEditRoute] = useState(null)
  const [editFare, setEditFare] = useState('')

  const { data: routes = [], isLoading } = useQuery({
    queryKey: ['adminRoutes'],
    queryFn: async () => {
      const res = await api.get('/routes')
      return res.data?.data || []
    },
  })

  // Add route mutation
  const addRouteMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/routes', payload)
      return res.data
    },
    onSuccess: () => {
      toast.success('New corridor route registered!')
      setShowAddModal(false)
      setNewRouteName('')
      setNewRouteFare('500')
      queryClient.invalidateQueries({ queryKey: ['adminRoutes'] })
    },
    onError: (err) => toast.error(err.message),
  })

  // Edit fare mutation
  const editFareMutation = useMutation({
    mutationFn: async ({ id, fare }) => {
      const res = await api.put(`/routes/${id}`, { fare })
      return res.data
    },
    onSuccess: () => {
      toast.success('Route fare updated successfully!')
      setEditRoute(null)
      queryClient.invalidateQueries({ queryKey: ['adminRoutes'] })
    },
    onError: (err) => toast.error(err.message),
  })

  // Deactivate route
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const res = await api.delete(`/routes/${id}`)
      return res.data
    },
    onSuccess: () => {
      toast.success('Route deactivated.')
      queryClient.invalidateQueries({ queryKey: ['adminRoutes'] })
    },
    onError: (err) => toast.error(err.message),
  })

  const handleAdd = (e) => {
    e.preventDefault()
    if (!newRouteName.trim()) {
      toast.error('Route corridor name required.')
      return
    }
    addRouteMutation.mutate({ name: newRouteName, fare: parseFloat(newRouteFare) })
  }

  const handleEditFare = (e) => {
    e.preventDefault()
    if (!editRoute) return
    editFareMutation.mutate({ id: editRoute.id, fare: parseFloat(editFare) })
  }

  // Filtered routes
  const filteredRoutes = useMemo(() => {
    return routes.filter((r) =>
      (r.name || '').toLowerCase().includes(searchTerm.toLowerCase())
    )
  }, [routes, searchTerm])

  // Summary Metrics
  const totalRoutes = routes.length
  const avgFare =
    totalRoutes > 0
      ? Math.round(routes.reduce((acc, r) => acc + (r.fare || 0), 0) / totalRoutes)
      : 0

  const columns = [
    {
      key: 'id',
      header: 'Route ID',
      render: (val) => (
        <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
          R-{val}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Corridor Name / Terminals',
      render: (val) => (
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-md bg-blue-100 text-blue-600 flex items-center justify-center flex-shrink-0">
            <Bus className="h-3.5 w-3.5" />
          </div>
          <span className="font-bold text-slate-800 text-xs">{val}</span>
        </div>
      ),
    },
    {
      key: 'fare',
      header: 'Base Pass Fare',
      render: (val) => (
        <span className="font-bold text-slate-900 text-xs">Rs. {val?.toFixed(2)}</span>
      ),
    },
    {
      key: 'active',
      header: 'Status',
      render: (val) => (
        <Badge variant={val === 1 || val === undefined ? 'success' : 'danger'}>
          {val === 1 || val === undefined ? 'OPERATIONAL' : 'OFFLINE'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Management Actions',
      render: (_, r) => (
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setEditRoute(r)
              setEditFare(String(r.fare))
            }}
            className="text-xs py-1 px-2.5 flex items-center gap-1"
          >
            <Edit2 className="h-3 w-3" />
            Fare
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              if (window.confirm(`Deactivate corridor ${r.name}?`)) {
                deleteMutation.mutate(r.id)
              }
            }}
            className="text-xs py-1 px-2 text-rose-600 hover:bg-rose-50"
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <MapPin className="h-6 w-6 text-blue-600" />
            Bangalore Transit Corridor Networks & Tariffs
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure arterial bus routes, base tariffs, and operational corridor limits
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => setShowAddModal(true)}
          className="text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Add Transit Corridor
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
            <Layers className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Corridors</span>
            <p className="text-2xl font-black text-slate-900">{totalRoutes}</p>
            <span className="text-[11px] text-slate-500">Active BMTC lines</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <DollarSign className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Average Base Tariff</span>
            <p className="text-2xl font-black text-emerald-600">Rs. {avgFare}</p>
            <span className="text-[11px] text-slate-500">Standard monthly base</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Network Operational</span>
            <p className="text-2xl font-black text-slate-900">100%</p>
            <span className="text-[11px] text-purple-700 font-semibold">Real-time tracking active</span>
          </div>
        </div>
      </div>

      {/* Route Directory Table */}
      <Card>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search corridor or terminals (e.g. Silk Board, Majestic, Whitefield)..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </div>
          <span className="text-xs text-slate-400 self-center">Showing {filteredRoutes.length} of {routes.length} corridors</span>
        </div>

        <Table
          columns={columns}
          data={filteredRoutes}
          loading={isLoading}
          emptyMessage="No transit routes match your search query."
        />
      </Card>

      {/* Add Route Modal */}
      {showAddModal && (
        <Modal
          isOpen={true}
          onClose={() => setShowAddModal(false)}
          title="Register New Transit Corridor"
        >
          <form onSubmit={handleAdd} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Corridor Name & Route Code
              </label>
              <input
                type="text"
                required
                value={newRouteName}
                onChange={(e) => setNewRouteName(e.target.value)}
                placeholder="e.g. 500-D · Kempegowda Bus Stand ⇄ Silk Board"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Standard Base Pass Fare (Rs.)
              </label>
              <input
                type="number"
                required
                min="50"
                max="5000"
                value={newRouteFare}
                onChange={(e) => setNewRouteFare(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setShowAddModal(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Register Corridor
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Fare Modal */}
      {editRoute && (
        <Modal
          isOpen={true}
          onClose={() => setEditRoute(null)}
          title={`Edit Base Fare — ${editRoute.name}`}
        >
          <form onSubmit={handleEditFare} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Updated Standard Fare (Rs.)
              </label>
              <input
                type="number"
                required
                min="50"
                max="5000"
                value={editFare}
                onChange={(e) => setEditFare(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setEditRoute(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save New Fare
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
