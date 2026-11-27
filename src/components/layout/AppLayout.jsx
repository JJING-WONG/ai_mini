import { useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import PageHeader from './PageHeader.jsx'
import BottomNavigation from './BottomNavigation.jsx'
import BottomActionBar from './BottomActionBar.jsx'

export default function AppLayout({ title, description, backTo, headerAction, bottomNavigation = false, bottomAction, scrollKey, variant = 'default', children }) {
  const { pathname } = useLocation()
  const onboarding = pathname === '/'
  const contentRef = useRef(null)
  useEffect(() => { contentRef.current?.scrollTo(0, 0) }, [pathname, scrollKey])

  return <div className={`app-shell mx-auto flex h-dvh min-h-0 w-full max-w-[375px] flex-col overflow-hidden bg-canvas ${onboarding ? 'onboarding-shell' : ''} layout-${variant}`}>
    <a href="#main-content" className="skip-link sr-only focus:not-sr-only focus:absolute focus:z-10 focus:rounded-input focus:bg-surface focus:p-3">본문으로 건너뛰기</a>
    {title && <PageHeader title={title} description={description} backTo={backTo} action={headerAction} />}
    <main id="main-content" ref={contentRef} tabIndex={-1} className={`app-content min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-5 py-6 ${title ? '' : 'pt-[calc(24px+env(safe-area-inset-top))]'}`}>
      <div className="app-content-inner">{children ?? <Outlet />}</div>
    </main>
    {bottomAction && <BottomActionBar>{bottomAction}</BottomActionBar>}
    {onboarding ? <aside className="onboarding-rail" aria-label="서비스 소개"><div className="desktop-brand"><span aria-hidden="true">집</span><p>자취방 설명서</p></div><p className="rail-eyebrow">나의 첫 주거 관리</p><h2>우리 집을 알아가는<br />작은 시작</h2><p className="rail-description">공간을 고르고, 관리할 항목을 발견하고,<br />내 생활에 맞는 주기를 정해보세요.</p><ol><li>01 <span>우리 집 공간 선택</span></li><li>02 <span>관리할 항목 발견</span></li><li>03 <span>주기와 관리일 설정</span></li></ol><p className="rail-footnote">로그인 없이, 나의 브라우저에 안전하게</p></aside>
      : <BottomNavigation mobileVisible={bottomNavigation && !bottomAction} />}
  </div>
}
