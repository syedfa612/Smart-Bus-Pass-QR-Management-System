import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import api from '../../api/client'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import Badge from '../../components/ui/Badge'
import {
  PackageCheck,
  Save,
  Bus,
  Tag,
  Clock,
  Sparkles,
  CheckCircle2,
  Box,
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function FoundItemLog() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [routeId, setRouteId] = useState('')
  const [itemName, setItemName] = useState('')
  const [itemType, setItemType] = useState('Bag / Backpack')
  const [description, setDescription] = useState('')
  const [contactInfo, setContactInfo] = useState('Depot Custody Locker Bay-1')

  const { data: routes = [] } = useQuery({
    queryKey: ['routes'],
    queryFn: async () => {
      const res = await api.get('/routes')
      return res.data?.data || []
    },
  })

  const logMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/lostfound', payload)
      return res.data
    },
    onSuccess: () => {
      toast.success('Found property logged in depot custody!')
      queryClient.invalidateQueries({ queryKey: ['lostFound'] })
      navigate('/conductor')
    },
    onError: (err) => toast.error(err.message),
  })

  const quickPresets = [
    { name: 'Student College ID Card', type: 'Documents / ID' },
    { name: 'Black Wildcraft Backpack', type: 'Bag / Backpack' },
    { name: 'Android / iPhone Smartphone', type: 'Electronics' },
    { name: 'Water Bottle & Umbrella', type: 'Umbrella / Accessories' },
    { name: 'Spectacles Case / Glasses', type: 'Personal Item' },
    { name: 'College Textbook & Files', type: 'Documents / ID' },
  ]

  const applyPreset = (preset) => {
    setItemName(preset.name)
    setItemType(preset.type)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!itemName.trim()) {
      toast.error('Item name required.')
      return
    }
    logMutation.mutate({
      routeId: routeId || (routes[0]?.id ?? 1),
      itemName,
      itemType,
      description,
      dateLost: new Date().toISOString().split('T')[0],
      contactInfo,
    })
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-black text-white flex items-center gap-2">
          <PackageCheck className="h-6 w-6 text-emerald-400" />
          Onboard Property Custody Log
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Record belongings found inside passenger cabin during shift sweep for custody drop-off at central depot counter
        </p>
      </div>

      <Card className="bg-slate-800 border-slate-700 text-slate-200">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Corridor */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1 flex items-center gap-1.5">
              <Bus className="h-4 w-4 text-blue-400" />
              Assigned Bus Corridor
            </label>
            <select
              value={routeId}
              onChange={(e) => setRouteId(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-blue-500"
            >
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          {/* Quick presets */}
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
              Common Found Belongings (One-click fill):
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {quickPresets.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="p-2 rounded-xl bg-slate-900/90 border border-slate-700 hover:border-emerald-500 text-left text-[11px] text-slate-300 hover:text-white transition group"
                >
                  <p className="font-semibold group-hover:text-emerald-400">{preset.name}</p>
                  <span className="text-[9px] text-slate-500">{preset.type}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Item details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Item Title</label>
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. Blue Dell Laptop Bag"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Item Category</label>
              <select
                value={itemType}
                onChange={(e) => setItemType(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-blue-500"
              >
                <option value="Bag / Backpack">Bag / Backpack</option>
                <option value="Electronics">Electronics / Phone / Headphones</option>
                <option value="Documents / ID">Documents / College ID</option>
                <option value="Umbrella / Accessories">Umbrella / Apparel</option>
                <option value="Personal Item">Personal Belongings</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              Seat / Cabin Location Where Found
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Under seat 3A near front door, contains college ID card"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              Depot Locker Assignment & Custody Desk
            </label>
            <input
              type="text"
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              placeholder="e.g. Depot Counter Custody Locker Bay-1"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-blue-500"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={logMutation.isPending}
            className="w-full py-3 text-xs font-bold shadow-md flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white"
          >
            <Save className="h-4 w-4" />
            {logMutation.isPending ? 'Logging Property...' : 'Save Found Property to Depot Custody'}
          </Button>
        </form>
      </Card>
    </div>
  )
}
