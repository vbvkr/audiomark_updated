import { useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import StatusBadge from './StatusBadge'

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/audio': 'Audio Library',
  '/audio/upload': 'Upload Audio',
  '/annotations': 'Annotations',
  '/annotations/new': 'New Annotation',
  '/reviews': 'Review Queue',
  '/admin': 'Admin Panel',
  '/admin/users': 'User Management',
  '/profile': 'Profile',
}

export default function Navbar({ onMenuClick }) {
  const { user } = useAuth()
  const location = useLocation()

  const title = Object.entries(pageTitles).find(([path]) =>
    location.pathname === path || location.pathname.startsWith(path + '/')
  )?.[1] || 'AudioMark'

  return (
    <header className="h-16 bg-surface-800 border-b border-surface-600 flex items-center justify-between px-6 flex-shrink-0">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="p-2 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-surface-700 transition-colors lg:hidden"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
          </svg>
        </button>
        <div>
          <h1 className="text-gray-100 font-semibold text-lg">{title}</h1>
          <p className="text-xs text-gray-500 hidden sm:block">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <StatusBadge status={user?.role} />
        <div className="w-8 h-8 rounded-full bg-accent-primary/20 border border-accent-primary/30 flex items-center justify-center text-accent-primary font-semibold text-sm">
          {user?.first_name?.[0] || user?.email?.[0]?.toUpperCase()}
        </div>
      </div>
    </header>
  )
}
