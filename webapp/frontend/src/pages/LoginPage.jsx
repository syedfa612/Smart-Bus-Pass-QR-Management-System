import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import api from '../api/client'
import {
  Bus,
  KeyRound,
  Mail,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  User,
  GraduationCap,
  Building2,
  ShieldCheck,
  Lock,
} from 'lucide-react'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import HeroTransit3D from '../components/3d/HeroTransit3D'
import confetti from 'canvas-confetti'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const [authMode, setAuthMode] = useState('login') // 'login' | 'register'

  // Login fields
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [lockoutError, setLockoutError] = useState(null)

  // Registration fields
  const [regName, setRegName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regCollege, setRegCollege] = useState('')
  const [regRoll, setRegRoll] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [regConfirmPassword, setRegConfirmPassword] = useState('')

  const { login } = useAuth()
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    if (e) e.preventDefault()
    if (!email || !password) {
      toast.error('Enter both email/username and password.')
      return
    }

    setLoading(true)
    setLockoutError(null)

    try {
      const user = await login(email, password)
      toast.success(`Welcome back, ${user.name}!`)
      if (user.role === 'ADMIN') navigate('/admin')
      else if (user.role === 'CONDUCTOR') navigate('/conductor')
      else navigate('/commuter')
    } catch (err) {
      const msg = err.message || 'Login failed'
      if (msg.includes('locked') || msg.includes('LOCKED')) {
        setLockoutError(msg)
      } else {
        toast.error(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e) => {
    if (e) e.preventDefault()
    if (!regName.trim() || !regEmail.trim() || !regPassword) {
      toast.error('Please fill in all required fields.')
      return
    }
    if (regPassword.length < 6) {
      toast.error('Password must be at least 6 characters.')
      return
    }
    if (regPassword !== regConfirmPassword) {
      toast.error('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      const res = await api.post('/auth/register', {
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
      })

      const data = res.data
      if (data.token && data.user) {
        localStorage.setItem('smartbus_token', data.token)
        localStorage.setItem('smartbus_user', JSON.stringify(data.user))

        confetti({
          particleCount: 70,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#3b82f6', '#10b981', '#fbbf24'],
        })

        toast.success(`Account registered! Welcome to SmartBus, ${data.user.name}!`)
        navigate('/commuter')
      } else {
        toast.success('Registration successful! Please sign in.')
        setAuthMode('login')
        setEmail(regEmail)
      }
    } catch (err) {
      toast.error(err.message || 'Registration failed. Email may already be in use.')
    } finally {
      setLoading(false)
    }
  }

  const quickLogin = (userEmail, userPass) => {
    setEmail(userEmail)
    setPassword(userPass)
    setLoading(true)
    login(userEmail, userPass)
      .then((user) => {
        toast.success(`Signed in as ${user.name} (${user.role})`)
        if (user.role === 'ADMIN') navigate('/admin')
        else if (user.role === 'CONDUCTOR') navigate('/conductor')
        else navigate('/commuter')
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false))
  }

  return (
    <div className="min-h-screen flex bg-slate-950 font-sans">
      {/* Left 3D WebGL Showcase (55% width) */}
      <div className="hidden lg:flex lg:w-7/12 bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-10 flex-col justify-between relative overflow-hidden border-r border-slate-800">
        {/* Glow orbs */}
        <div className="absolute top-1/4 -left-20 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

        {/* Brand Header */}
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
              <Bus className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-white tracking-wider">SMARTBUS 3D</h1>
              <p className="text-[10px] text-blue-400 font-bold tracking-widest uppercase">
                Next-Gen Bangalore Transit
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-semibold backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-blue-400" />
            <span>Interactive WebGL 3D Active</span>
          </div>
        </div>

        {/* 3D Bus Hero Canvas */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center my-2">
          <HeroTransit3D />
        </div>

        {/* Feature Highlights Grid */}
        <div className="relative z-10">
          <div className="grid grid-cols-2 gap-3 max-w-xl">
            <div className="p-3.5 rounded-2xl bg-slate-900/60 backdrop-blur-md border border-slate-800">
              <p className="text-xs font-bold text-white flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Holographic 3D Pass
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Real-time gyroscope physics, metallic chip reflections, and QR validation
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-900/60 backdrop-blur-md border border-slate-800">
              <p className="text-xs font-bold text-white flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-blue-400" />
                3D City Digital Twin
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Real-time 3D Bangalore city map with animated bus movements
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Form (45% width) */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 bg-white overflow-y-auto">
        <div className="w-full max-w-md py-6">
          <div className="flex items-center gap-2 lg:hidden mb-6">
            <div className="h-9 w-9 rounded-xl bg-blue-600 flex items-center justify-center text-white">
              <Bus className="h-5 w-5" />
            </div>
            <span className="font-extrabold text-slate-900 text-lg">SmartBus Pass 3D</span>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex p-1 bg-slate-100 rounded-2xl mb-6 border border-slate-200">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                authMode === 'login'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                authMode === 'register'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Register Student Pass
            </button>
          </div>

          {/* Header Title */}
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              {authMode === 'login' ? 'Sign In to Transit Hub' : 'Register Student Account'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {authMode === 'login'
                ? 'Enter your transit credentials or select a demo role below'
                : 'Create your digital pass account with 50% BMTC student concession'}
            </p>
          </div>

          {lockoutError && (
            <div className="mt-5 p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-800 text-xs font-semibold">
              <AlertCircle className="h-5 w-5 text-rose-600 flex-shrink-0" />
              <div>
                <p className="font-bold">Security Lockout Active</p>
                <p className="mt-0.5 font-normal text-rose-700">{lockoutError}</p>
              </div>
            </div>
          )}

          {authMode === 'login' ? (
            /* Sign In Form */
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <Input
                label="Transit Account Email or Username"
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. admin, student, or admin@smartbus.com"
                icon={Mail}
              />

              <Input
                label="Password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                icon={KeyRound}
              />

              <Button
                type="submit"
                variant="primary"
                loading={loading}
                className="w-full py-3 mt-2 font-bold justify-center rounded-xl shadow-md"
              >
                Enter Transit System
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>
          ) : (
            /* Student Registration Form */
            <form onSubmit={handleRegister} className="mt-5 space-y-3.5">
              <Input
                label="Full Student Name"
                type="text"
                required
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="e.g. Harshith Kumar"
                icon={User}
              />

              <Input
                label="College / Student Email"
                type="email"
                required
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="e.g. harshith@college.edu.in"
                icon={Mail}
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="College / Institution"
                  type="text"
                  value={regCollege}
                  onChange={(e) => setRegCollege(e.target.value)}
                  placeholder="e.g. BMSCE / PES"
                  icon={Building2}
                />
                <Input
                  label="Student Roll No"
                  type="text"
                  value={regRoll}
                  onChange={(e) => setRegRoll(e.target.value)}
                  placeholder="e.g. 1BM22CS099"
                  icon={GraduationCap}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Password"
                  type="password"
                  required
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Min 6 chars"
                  icon={Lock}
                />
                <Input
                  label="Confirm"
                  type="password"
                  required
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  placeholder="Repeat pwd"
                  icon={Lock}
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                loading={loading}
                className="w-full py-3 mt-2 font-bold justify-center rounded-xl shadow-md"
              >
                Create Account & Claim Pass
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>
          )}

          {/* Quick Demo Access (for Sign In) */}
          {authMode === 'login' && (
            <div className="mt-8 pt-6 border-t border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  1-Click Demo Portals
                </span>
                <span className="text-[10px] text-blue-600 font-bold bg-blue-50 px-2 py-0.5 rounded-full">
                  Pre-configured
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => quickLogin('admin@smartbus.com', 'admin123')}
                  className="flex flex-col items-center justify-center p-3 rounded-2xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 hover:shadow-sm transition group"
                >
                  <span className="text-xs font-bold text-slate-800 group-hover:text-blue-600">Admin</span>
                  <span className="text-[9px] text-slate-400 mt-0.5">admin123</span>
                </button>

                <button
                  type="button"
                  onClick={() => quickLogin('conductor@smartbus.com', 'conductor123')}
                  className="flex flex-col items-center justify-center p-3 rounded-2xl border border-slate-200 hover:border-amber-500 hover:bg-amber-50/50 hover:shadow-sm transition group"
                >
                  <span className="text-xs font-bold text-slate-800 group-hover:text-amber-600">Conductor</span>
                  <span className="text-[9px] text-slate-400 mt-0.5">conductor123</span>
                </button>

                <button
                  type="button"
                  onClick={() => quickLogin('student@smartbus.com', 'student123')}
                  className="flex flex-col items-center justify-center p-3 rounded-2xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/50 hover:shadow-sm transition group"
                >
                  <span className="text-xs font-bold text-slate-800 group-hover:text-emerald-600">Commuter</span>
                  <span className="text-[9px] text-slate-400 mt-0.5">student123</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
