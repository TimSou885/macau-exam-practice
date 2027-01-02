import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { PUBLIC_ROUTES, NOT_FOUND_TITLE, classifyRoute } from '../../worker/seo'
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

const TITLES = [
  [/^\/quiz\//, '作答中'],
  [/^\/result/, '練習結果'],
  [/^\/wrong\/quiz/, '重練題目'],
  [/^\/wrong/, '錯題本'],
  [/^\/review\/session/, '間隔複習中'],
  [/^\/review/, '間隔複習'],
  [/^\/challenge\/result/, '挑戰結果'],
  [/^\/challenge\//, '挑戰進行中'],
  [/^\/progress/, '學習進度'],
]

function titleFor(path) {
  const kind = classifyRoute(path)
  if (kind === 'public') return PUBLIC_ROUTES[path].title
  if (kind === null) return NOT_FOUND_TITLE
  return `${TITLES.find(([re]) => re.test(path))[1]} | 澳門統考練習`
}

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
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  useEffect(() => {
    const root = document.documentElement
    const sync = () => setDark(root.classList.contains('dark'))
    sync()
    const mo = new MutationObserver(sync)
    mo.observe(root, { attributes: true, attributeFilter: ['class'] })
    return () => mo.disconnect()
  }, [])
  return (
    <button type="button" onClick={() => updateSettings({ theme: dark ? 'light' : 'dark' })} aria-label="深色模式" aria-pressed={dark} className="muted flex h-11 w-11 items-center justify-center rounded-full hover:bg-stone-100 dark:hover:bg-stone-800">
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
  const saveFailed = useStore((s) => s.saveFailed)
  useTheme()
  const mainRef = useRef(null)
  const prevPath = useRef(pathname)
  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = titleFor(pathname)
    if (prevPath.current === pathname) return
    const inReview = (p) => p === '/review' || p === '/wrong'
    if (!(inReview(prevPath.current) && inReview(pathname))) mainRef.current.focus({ preventScroll: true })
    prevPath.current = pathname
  }, [pathname])

  return (
    <div className={`flex min-h-screen flex-col ${immersive ? '' : 'pb-[calc(var(--bottom-tab-height)+env(safe-area-inset-bottom))] md:pb-0'}`}>
      <a href="#main" className="btn-primary sr-only focus:not-sr-only focus:fixed focus:px-5 focus:py-2.5 focus:left-2 focus:top-2 focus:z-50">
        跳到主要內容
      </a>
      <header data-app-header className={`sticky top-0 z-30 border-b border-stone-200 bg-white/90 backdrop-blur dark:border-stone-800 dark:bg-stone-950/90 ${immersive ? (pathname.startsWith('/challenge/') ? 'hidden' : 'hidden md:block') : ''}`}>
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
                    className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors ${
                      active ? 'bg-primary-100 font-bold text-primary-800 dark:bg-primary-900 dark:text-primary-100' : 'muted font-medium hover:bg-stone-100 dark:hover:bg-stone-800'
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

      <main id="main" ref={mainRef} tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:px-6 sm:py-8">
        {saveFailed && (
          <p role="alert" className="mb-4 rounded-xl bg-amber-100 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            瀏覽器無法儲存資料，關閉頁面後這次的紀錄會消失。請檢查是否使用私密瀏覽或儲存空間已滿。
          </p>
        )}
        <Outlet />
      </main>

      {!immersive && (
        <>
          <footer className="muted border-t border-stone-200 px-4 py-6 text-center text-xs leading-6 dark:border-stone-800 sm:text-sm">
            <p className="flex flex-wrap justify-center gap-x-4">
              <a href="/430-syllabus" className="link">
                430 考試範圍
              </a>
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
                    className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[min(0.75rem,14px)] ${
                      active ? 'font-bold text-primary-700 dark:text-primary-300' : 'font-medium text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    {active && <span className="absolute inset-x-5 top-0 h-1 rounded-b bg-current" aria-hidden="true" />}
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
