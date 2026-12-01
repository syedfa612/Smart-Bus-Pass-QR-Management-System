import React, { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../api/client'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import Badge from '../../components/ui/Badge'
import {
  Search,
  Plus,
  Package,
  Bus,
  Clock,
  Phone,
  CheckCircle2,
  Send,
  HelpCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function LostFoundPage() {
  const queryClient = useQueryClient()
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')

  // Form states
  const [routeId, setRouteId] = useState('')
  const [itemName, setItemName] = useState('')
  const [itemType, setItemType] = useState('Bag / Backpack')
  const [description, setDescription] = useState('')
  const [contactInfo, setContactInfo] = useState('')

  const { data: routes = [] } = useQuery({
    queryKey: ['routes'],
    queryFn: async () => {
      const res = await api.get('/routes')
      return res.data?.data || []
    },
  })

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['lostFound'],
    queryFn: async () => {
      const res = await api.get('/lostfound')
      return res.data?.data || []
    },
  })

  const lostMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/lostfound', payload)
      return res.data
    },
    onSuccess: () => {
      toast.success('Lost property report broadcasted to all depot desks!')
      setItemName('')
      setDescription('')
      setContactInfo('')
      queryClient.invalidateQueries({ queryKey: ['lostFound'] })
    },
    onError: (err) => toast.error(err.message),
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!itemName.trim()) {
      toast.error('Item name required.')
      return
    }
    lostMutation.mutate({
      routeId: routeId || (routes[0]?.id ?? 1),
      itemName,
      itemType,
      description,
      dateLost: new Date().toISOString().split('T')[0],
      contactInfo: contactInfo || 'Passenger Contact on File',
    })
  }

  // Filtered items
  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      const matchesSearch =
        (it.itemName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (it.routeName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (it.description || '').toLowerCase().includes(searchTerm.toLowerCase())
      const matchesCategory =
        categoryFilter === 'ALL' || (it.itemType || '').toUpperCase().includes(categoryFilter)
      return matchesSearch && matchesCategory
    })
  }, [items, searchTerm, categoryFilter])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Search className="h-6 w-6 text-purple-600" />
          Bus Network Lost & Found Board
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Check belongings found by conductors onboard or report your misplaced items for depot custody retrieval
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Custody Items Browser (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search item name, corridor, or keyword..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-purple-500 focus:bg-white transition"
                />
              </div>

              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-[11px] overflow-x-auto">
                {['ALL', 'BAG', 'ELECTRONICS', 'DOCUMENT'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-lg font-bold transition whitespace-nowrap ${
                      categoryFilter === cat
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat === 'ALL' ? 'All Items' : cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Cards of Found Items */}
          {isLoading ? (
            <p className="text-xs text-slate-400 text-center py-8">Loading depot inventory...</p>
          ) : filteredItems.length > 0 ? (
            <div className="space-y-3">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-purple-400 transition"
                >
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Package className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs">{item.itemName}</span>
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.2 rounded font-semibold">
                          {item.itemType}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                        <Bus className="h-3 w-3 text-blue-500" />
                        {item.routeName} · Reported on {item.dateLost}
                      </p>
                      {item.description && (
                        <p className="text-xs text-slate-600 mt-1 italic">
                          "{item.description}"
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="sm:text-right flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                    <Badge variant={item.status === 'FOUND' ? 'warning' : 'success'}>
                      {item.status === 'FOUND' ? 'In Depot Locker' : item.status}
                    </Badge>
                    <span className="text-[11px] text-slate-500 mt-1 font-mono">
                      Claim: {item.contactInfo || 'Central Counter'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center">
              <Package className="h-10 w-10 text-slate-300 mx-auto mb-2" />
              <p className="text-xs text-slate-500 font-semibold">No items match your search filter.</p>
            </div>
          )}
        </div>

        {/* Right Side: Report Misplaced Property (5 cols) */}
        <div className="lg:col-span-5">
          <Card>
            <div className="flex items-center gap-2 mb-3">
              <Plus className="h-4 w-4 text-purple-600" />
              <h3 className="text-sm font-bold text-slate-800">
                Report Misplaced Property
              </h3>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Left your wallet, laptop, or bag on a bus? Log it immediately so conductor crew can check during end-of-shift sweep.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Which Corridor Bus Were You On?
                </label>
                <select
                  value={routeId}
                  onChange={(e) => setRouteId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none focus:border-purple-500 focus:bg-white"
                >
                  {routes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Item Name & Brand
                </label>
                <input
                  type="text"
                  required
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="e.g. Navy Blue Wildcraft Backpack"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none focus:border-purple-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Category
                </label>
                <select
                  value={itemType}
                  onChange={(e) => setItemType(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none focus:border-purple-500 focus:bg-white"
                >
                  <option value="Bag / Backpack">Bag / Backpack</option>
                  <option value="Electronics / Laptop / Phone">Electronics / Laptop / Phone</option>
                  <option value="Wallet / Cards">Wallet / ID Cards</option>
                  <option value="Books / Documents">College Books / Files</option>
                  <option value="Umbrella / Apparel">Umbrella / Jacket</option>
                  <option value="Other Belongings">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Identifying Details / Where You Sat
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Left on seat 3A near driver compartment, contains college ID"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none focus:border-purple-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Your Phone / Contact Info for Retrieval
                </label>
                <input
                  type="text"
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  placeholder="e.g. +91 98765 43210"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none focus:border-purple-500 focus:bg-white"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                disabled={lostMutation.isPending}
                className="w-full py-2.5 text-xs font-bold shadow-sm flex items-center justify-center gap-1.5"
              >
                <Send className="h-3.5 w-3.5" />
                {lostMutation.isPending ? 'Broadcasting...' : 'Broadcast Lost Report'}
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  )
}
