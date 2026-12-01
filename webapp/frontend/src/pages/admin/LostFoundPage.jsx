import React, { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../api/client'
import Card from '../../components/ui/Card'
import Table from '../../components/ui/Table'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import {
  Search,
  Package,
  CheckCircle2,
  Clock,
  Bus,
  Edit2,
  Phone,
  User,
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function LostFoundPage() {
  const queryClient = useQueryClient()
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [selectedItem, setSelectedItem] = useState(null)
  const [status, setStatus] = useState('FOUND')

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['adminLostFound'],
    queryFn: async () => {
      const res = await api.get('/lostfound')
      return res.data?.data || []
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({ id, status }) => {
      const res = await api.put(`/lostfound/${id}/status`, { status })
      return res.data
    },
    onSuccess: () => {
      toast.success('Property custody status updated!')
      setSelectedItem(null)
      queryClient.invalidateQueries({ queryKey: ['adminLostFound'] })
    },
    onError: (err) => toast.error(err.message),
  })

  const openStatusModal = (item) => {
    setSelectedItem(item)
    setStatus(item.status || 'FOUND')
  }

  const handleUpdate = (e) => {
    e.preventDefault()
    if (!selectedItem) return
    updateMutation.mutate({ id: selectedItem.id, status })
  }

  // Filtered
  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      const matchesSearch =
        (it.itemName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (it.itemType || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (it.routeName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (it.reporterName || '').toLowerCase().includes(searchTerm.toLowerCase())
      const matchesStatus =
        statusFilter === 'ALL' || (it.status || '').toUpperCase() === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [items, searchTerm, statusFilter])

  // Summary Metrics
  const totalItems = items.length
  const inCustody = items.filter((i) => i.status === 'FOUND').length
  const claimedCount = items.filter((i) => i.status === 'CLAIMED').length

  const columns = [
    {
      key: 'id',
      header: 'ID',
      render: (val) => (
        <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
          #{val}
        </span>
      ),
    },
    {
      key: 'itemName',
      header: 'Property Name',
      render: (val) => <span className="font-bold text-slate-900 text-xs">{val}</span>,
    },
    {
      key: 'itemType',
      header: 'Category',
      render: (val) => (
        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
          {val}
        </span>
      ),
    },
    {
      key: 'routeName',
      header: 'Corridor',
      render: (val) => (
        <span className="inline-flex items-center gap-1 text-xs text-slate-700">
          <Bus className="h-3 w-3 text-blue-500" />
          {val}
        </span>
      ),
    },
    { key: 'reporterName', header: 'Reported By' },
    { key: 'dateLost', header: 'Date Logged' },
    {
      key: 'status',
      header: 'Custody State',
      render: (val) => (
        <Badge variant={val === 'FOUND' ? 'warning' : val === 'CLAIMED' ? 'success' : 'neutral'}>
          {val === 'FOUND' ? 'IN DEPOT CUSTODY' : val}
        </Badge>
      ),
    },
    {
      key: 'contactInfo',
      header: 'Claim Desk',
      render: (val) => <span className="text-xs text-slate-600 font-mono">{val}</span>,
    },
    {
      key: 'actions',
      header: 'Action',
      render: (_, it) => (
        <Button
          variant="secondary"
          onClick={() => openStatusModal(it)}
          className="text-xs py-1 px-2.5 flex items-center gap-1"
        >
          <Edit2 className="h-3 w-3" />
          Status
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
          <Package className="h-6 w-6 text-purple-600" />
          Bus Network Lost & Found Custody Board
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Depot inventory oversight and passenger property return claims
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center flex-shrink-0">
            <Package className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Items Logged</span>
            <p className="text-2xl font-black text-slate-900">{totalItems}</p>
            <span className="text-[11px] text-slate-500">Historical property registry</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">In Depot Custody</span>
            <p className="text-2xl font-black text-amber-600">{inCustody}</p>
            <span className="text-[11px] text-amber-700 font-semibold">Awaiting passenger claim</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Claimed & Returned</span>
            <p className="text-2xl font-black text-emerald-600">{claimedCount}</p>
            <span className="text-[11px] text-emerald-700 font-semibold">Verified return to owner</span>
          </div>
        </div>
      </div>

      {/* Toolbar & Filter */}
      <Card>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by item name, corridor, or category..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            {['ALL', 'FOUND', 'CLAIMED'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  statusFilter === st
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'FOUND' ? 'In Custody' : st === 'CLAIMED' ? 'Claimed' : 'All Items'}
              </button>
            ))}
          </div>
        </div>

        <Table
          columns={columns}
          data={filteredItems}
          loading={isLoading}
          emptyMessage="No property items match your search criteria."
        />
      </Card>

      {/* Update Custody Modal */}
      {selectedItem && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedItem(null)}
          title={`Update Property Custody — ${selectedItem.itemName}`}
        >
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p className="font-bold text-slate-900">{selectedItem.itemName} ({selectedItem.itemType})</p>
              <p className="text-slate-600">Route: {selectedItem.routeName}</p>
              <p className="text-slate-600">Description: {selectedItem.description || 'No description'}</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Custody Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
              >
                <option value="FOUND">FOUND — In Depot Locker Custody</option>
                <option value="CLAIMED">CLAIMED — Returned to Passenger</option>
                <option value="DISPOSED">ARCHIVED / DISPOSED</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setSelectedItem(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Update Custody
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
