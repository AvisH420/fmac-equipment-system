'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Film, LayoutDashboard, ShieldCheck, LogOut, Megaphone } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import clsx from 'clsx'

interface NavProps {
  role: 'admin' | 'user'
  username: string
}

export function Nav({ role, username }: NavProps) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  async function signOut() {
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  const links = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ...(role === 'admin' ? [{ href: '/admin', label: 'Admin', icon: ShieldCheck }] : []),
  ]

  return (
    <nav className="h-14 border-b border-border flex items-center px-4 gap-4 sticky top-0 z-50 bg-surface-0/90 backdrop-blur-sm">
      {/* Brand */}
      <Link href="/dashboard" className="flex items-center gap-2 mr-2">
        <div className="flex items-center justify-center w-7 h-7 rounded-md bg-accent/10 border border-accent/20">
          <Film className="w-3.5 h-3.5 text-accent" />
        </div>
        <span className="font-semibold text-sm tracking-tight">FMAC</span>
      </Link>

      {/* Links */}
      <div className="flex items-center gap-1">
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={clsx(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-colors',
              pathname.startsWith(href) && href !== '/dashboard'
                ? 'bg-surface-3 text-white'
                : pathname === href
                ? 'bg-surface-3 text-white'
                : 'text-subtle hover:text-white hover:bg-surface-2'
            )}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </Link>
        ))}
      </div>

      {/* Right */}
      <div className="ml-auto flex items-center gap-3">
        <div className="flex items-center gap-2">
          {role === 'admin' && (
            <span className="text-xs bg-accent/10 text-accent border border-accent/20 px-2 py-0.5 rounded-full font-mono">
              admin
            </span>
          )}
          <span className="text-sm text-subtle font-mono">{username}</span>
        </div>
        <button
          onClick={signOut}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-sm text-subtle hover:text-white hover:bg-surface-2 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </nav>
  )
}
