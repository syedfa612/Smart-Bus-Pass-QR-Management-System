import React, { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../api/client'
import Card from '../../components/ui/Card'
import Table from '../../components/ui/Table'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import {
  Users,
  UserPlus,
  KeyRound,
  Search,
  ShieldCheck,
  UserCheck,
  UserX,
  Lock,
  Unlock,
  GraduationCap,
  Bus,
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function UsersPage() {
  const queryClient = useQueryClient()
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')

  const [showAddConductor, setShowAddConductor] = useState(false)
  const [condName, setCondName] = useState('')
  const [condEmail, setCondEmail] = useState('')
  const [condPass, setCondPass] = useState('')

  const [resetTargetUser, setResetTargetUser] = useState(null)
  const [newPassword, setNewPassword] = useState('')

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['adminUsers'],
    queryFn: async () => {
      const res = await api.get('/users')
      return res.data?.data || []
    },
  })

  // Toggle user active status
  const toggleMutation = useMutation({
    mutationFn: async (userId) => {
      const res = await api.put(`/users/${userId}/toggle`)
      return res.data
    },
    onSuccess: () => {
      toast.success('User access status updated!')
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] })
    },
    onError: (err) => toast.error(err.message),
  })

  // Add conductor
  const addCondMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/users/conductor', payload)
      return res.data
    },
    onSuccess: () => {
      toast.success('New conductor onboarded!')
      setShowAddConductor(false)
      setCondName('')
      setCondEmail('')
      setCondPass('')
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] })
    },
    onError: (err) => toast.error(err.message),
  })

  // Reset password
  const resetPassMutation = useMutation({
    mutationFn: async ({ id, password }) => {
      const res = await api.put(`/users/${id}/reset-password`, { password })
      return res.data
    },
    onSuccess: () => {
      toast.success('Password updated successfully!')
      setResetTargetUser(null)
      setNewPassword('')
    },
    onError: (err) => toast.error(err.message),
  })

  const handleCreateConductor = (e) => {
    e.preventDefault()
    if (!condName || !condEmail || !condPass) {
      toast.error('All fields required.')
      return
    }
    addCondMutation.mutate({ name: condName, email: condEmail, password: condPass })
  }

  const handleResetPassword = (e) => {
    e.preventDefault()
    if (!newPassword || newPassword.length < 6) {
      toast.error('Password must be at least 6 characters.')
      return
    }
    resetPassMutation.mutate({ id: resetTargetUser.id, password: newPassword })
  }

  // Filtered users
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesSearch =
        (u.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (u.email || '').toLowerCase().includes(searchTerm.toLowerCase())
      const matchesRole =
        roleFilter === 'ALL' || (u.role || '').toUpperCase() === roleFilter
      return matchesSearch && matchesRole
    })
  }, [users, searchTerm, roleFilter])

  // Summary Metrics
  const totalUsers = users.length
  const totalCommuters = users.filter((u) => u.role === 'COMMUTER').length
  const totalConductors = users.filter((u) => u.role === 'CONDUCTOR').length
  const totalAdmins = users.filter((u) => u.role === 'ADMIN').length

  const columns = [
    {
      key: 'id',
      header: 'User ID',
      render: (val) => (
        <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
          U-{val}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Full Name',
      render: (val, r) => (
        <div className="flex items-center gap-2.5">
          <div className="h-7 w-7 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs flex-shrink-0">
            {val?.charAt(0) || 'U'}
          </div>
          <div>
            <p className="font-bold text-slate-900 text-xs">{val}</p>
            <p className="text-[11px] text-slate-400">{r.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'System Role',
      render: (val) => {
        const isAdm = val === 'ADMIN'
        const isCond = val === 'CONDUCTOR'
        return (
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
              isAdm
                ? 'bg-purple-100 text-purple-700'
                : isCond
                ? 'bg-amber-100 text-amber-700'
                : 'bg-blue-100 text-blue-700'
            }`}
          >
            {isAdm ? (
              <ShieldCheck className="h-3 w-3" />
            ) : isCond ? (
              <Bus className="h-3 w-3" />
            ) : (
              <GraduationCap className="h-3 w-3" />
            )}
            {val}
          </span>
        )
      },
    },
    {
      key: 'status',
      header: 'Account State',
      render: (val) => (
        <Badge variant={val === 'ACTIVE' ? 'success' : 'danger'}>
          {val || 'ACTIVE'}
        </Badge>
      ),
    },
    { key: 'createdAt', header: 'Registered On' },
    {
      key: 'actions',
      header: 'Administrative Actions',
      render: (_, u) => (
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setResetTargetUser(u)}
            className="text-xs py-1 px-2.5 flex items-center gap-1"
          >
            <KeyRound className="h-3 w-3" />
            Password
          </Button>

          {u.role !== 'ADMIN' && (
            <Button
              variant="ghost"
              onClick={() => toggleMutation.mutate(u.id)}
              className={`text-xs py-1 px-2.5 flex items-center gap-1 ${
                u.status === 'ACTIVE'
                  ? 'text-rose-600 hover:bg-rose-50'
                  : 'text-emerald-600 hover:bg-emerald-50'
              }`}
            >
              {u.status === 'ACTIVE' ? (
                <>
                  <Lock className="h-3 w-3" />
                  Suspend
                </>
              ) : (
                <>
                  <Unlock className="h-3 w-3" />
                  Activate
                </>
              )}
            </Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="h-6 w-6 text-blue-600" />
            User Governance & Role-Based Access Control
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage authenticated commuter student accounts, onboard field conductors, and administer security
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => setShowAddConductor(true)}
          className="text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto shadow-sm"
        >
          <UserPlus className="h-4 w-4" />
          Onboard Conductor
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Users</span>
            <Users className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{totalUsers}</p>
          <span className="text-[11px] text-slate-500">All registered profiles</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Commuters / Students</span>
            <GraduationCap className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-black text-indigo-600">{totalCommuters}</p>
          <span className="text-[11px] text-slate-500">Digital pass holders</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Conductor Crew</span>
            <Bus className="h-4 w-4 text-amber-600" />
          </div>
          <p className="text-2xl font-black text-amber-600">{totalConductors}</p>
          <span className="text-[11px] text-slate-500">Active bus validators</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Transit Controllers</span>
            <ShieldCheck className="h-4 w-4 text-purple-600" />
          </div>
          <p className="text-2xl font-black text-purple-600">{totalAdmins}</p>
          <span className="text-[11px] text-slate-500">Central authority admins</span>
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
              placeholder="Search by name or email address..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            {['ALL', 'COMMUTER', 'CONDUCTOR', 'ADMIN'].map((rl) => (
              <button
                key={rl}
                onClick={() => setRoleFilter(rl)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  roleFilter === rl
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {rl}
              </button>
            ))}
          </div>
        </div>

        <Table
          columns={columns}
          data={filteredUsers}
          loading={isLoading}
          emptyMessage="No user profiles match your filter."
        />
      </Card>

      {/* Onboard Conductor Modal */}
      {showAddConductor && (
        <Modal
          isOpen={true}
          onClose={() => setShowAddConductor(false)}
          title="Onboard Field Conductor Account"
        >
          <form onSubmit={handleCreateConductor} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Conductor Full Name
              </label>
              <input
                type="text"
                required
                value={condName}
                onChange={(e) => setCondName(e.target.value)}
                placeholder="e.g. Ramesh Gowda"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Official Email Address
              </label>
              <input
                type="email"
                required
                value={condEmail}
                onChange={(e) => setCondEmail(e.target.value)}
                placeholder="e.g. ramesh.conductor@bmtc.gov.in"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Temporary Password
              </label>
              <input
                type="password"
                required
                value={condPass}
                onChange={(e) => setCondPass(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setShowAddConductor(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Create Conductor Account
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Reset Password Modal */}
      {resetTargetUser && (
        <Modal
          isOpen={true}
          onClose={() => setResetTargetUser(null)}
          title={`Reset Security Password — ${resetTargetUser.name}`}
        >
          <form onSubmit={handleResetPassword} className="space-y-4">
            <p className="text-xs text-slate-500">
              Enter a new secure password for {resetTargetUser.name} ({resetTargetUser.email}).
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                New Password
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setResetTargetUser(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Confirm Reset
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
