import { useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { dueIds } from '../lib/progress'
import { updateSettings, useStore } from '../lib/store'
import Icon from './Icon'

const NAV = [
  { to: '/', label: '首頁', icon: 'home', match: (p) => p === '/' },
  { to: '/exam', label: '練習', icon: 'practice', match: (p) => /^\/(exam|practice|quiz|result)/.test(p) },
  { to: '/challenge', label: '挑戰', icon: 'challenge', match: (p) => p.startsWith('/challenge') },
  { to: '/review', label: '複習', icon: 'review', match: (p) => /^\/(review|wrong)/.test(p), badge: true },
  { to: '/progress', label: '進度', icon: 'progress', match: (p) => p === '/progress' },
]

const isImmersive = (p) => /^\/(quiz\/|challenge\/(430|260)$|wrong\/quiz|review\/session)/.test(p)

function useTheme() {
  const theme = useStore((s) => s.settings.theme)
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => document.documentElement.classList.toggle('dark', theme === 'dark' || (theme === 'system' && media.matches))
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])
}

function ThemeButton() {
  const toggle = () => updateSettings({ theme: document.documentElement.classList.contains('dark') ? 'light' : 'dark' })
  return (
    <button type="button" onClick={toggle} aria-label="切換深淺色" className="muted flex h-11 w-11 items-center justify-center rounded-full hover:bg-stone-100 dark:hover:bg-stone-800">
      <Icon name="moon" className="h-5 w-5 dark:hidden" />
      <Icon name="sun" className="hidden h-5 w-5 dark:block" />
    </button>
  )
}

function Badge({ n }) {
  if (!n) return null
  return (
    <span className="min-w-[1.25rem] rounded-full bg-red-700 px-1.5 text-center text-[11px] font-semibold leading-5 text-white">
      {n > 99 ? '99+' : n}
      <span className="sr-only"> 題待複習</span>
    </span>
  )
}

export default function Layout() {
  const { pathname } = useLocation()
  const due = useStore((s) => dueIds(s.reviewSchedule, Date.now()).length)
  const immersive = isImmersive(pathname)
  useTheme()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className={`flex min-h-screen flex-col ${immersive ? '' : 'pb-[calc(var(--bottom-tab-height)+env(safe-area-inset-bottom))] md:pb-0'}`}>
      <a href="#main" className="btn-primary sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50">
        跳到主要內容
      </a>
      <header className={`sticky top-0 z-30 border-b border-stone-200 bg-white/90 backdrop-blur dark:border-stone-800 dark:bg-stone-950/90 ${immersive ? 'hidden md:block' : ''}`}>
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6 md:h-16">
          <Link to="/" className="flex items-center gap-2 rounded-lg font-bold text-primary-800 dark:text-primary-300">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-7 w-7" />
            澳門統考練習
          </Link>
          <div className="flex items-center gap-1">
            <nav className="hidden items-center gap-1 md:flex" aria-label="主選單">
              {NAV.map((n) => {
                const active = n.match(pathname)
                return (
                  <Link
                    key={n.to}
                    to={n.to}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      active ? 'bg-primary-50 text-primary-800 dark:bg-primary-900/50 dark:text-primary-200' : 'muted hover:bg-stone-100 dark:hover:bg-stone-800'
                    }`}
                  >
                    {n.label}
                    {n.badge && <Badge n={due} />}
                  </Link>
                )
              })}
            </nav>
            <ThemeButton />
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:px-6 sm:py-8">
        <Outlet />
      </main>

      {!immersive && (
        <>
          <footer className="muted border-t border-stone-200 px-4 py-6 text-center text-xs leading-6 dark:border-stone-800 sm:text-sm">
            <p className="flex justify-center gap-4">
              <a href="/about" className="link">
                關於本站
              </a>
              <a href="/430-vs-260" className="link">
                430 與 260 比較
              </a>
            </p>
            <p>澳門政府 430 / 260 統考題目練習 · 非官方網站，僅供學習使用，正式資訊請以公職局為準</p>
            <p>
              本站由{' '}
              <a href="https://thesoustudio.com/" rel="noopener noreferrer" className="link">
                Sou Studio
              </a>{' '}
              製作 · 與{' '}
              <a href="https://mauroad.com/" rel="noopener noreferrer" className="link">
                mauroad
              </a>
              （澳門路況）互連
            </p>
          </footer>
          <nav aria-label="主要分頁" className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-stone-800 dark:bg-stone-950/95 md:hidden">
            <div className="flex h-[var(--bottom-tab-height)]">
              {NAV.map((n) => {
                const active = n.match(pathname)
                return (
                  <Link
                    key={n.to}
                    to={n.to}
                    aria-current={active ? 'page' : undefined}
                    className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium ${
                      active ? 'text-primary-700 dark:text-primary-300' : 'text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    <Icon name={n.icon} className="h-6 w-6" />
                    {n.label}
                    {n.badge && due > 0 && (
                      <span className="absolute left-1/2 top-1 ml-1.5">
                        <Badge n={due} />
                      </span>
                    )}
                  </Link>
                )
              })}
            </div>
          </nav>
        </>
      )}
    </div>
  )
}
