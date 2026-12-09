import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { Camera, ChevronDown, Coffee, Images, LogIn, LogOut, Map, MapPin, RotateCcw, Settings2 } from 'lucide-react'
import { Admin } from './Admin'
import { CafeDetail, Feed, MyMap } from './Community'
import { Explore } from './Explore'
import { Upload } from './Upload'
import { accounts } from './data'
import { AppProvider, useApp } from './store'
import { Avatar, Dialog, Empty, Logo } from './ui'
import './styles.css'

function Login() {
  const { closeLogin, signIn } = useApp()
  return <Dialog title="잔상에 로그인" onClose={closeLogin}>
    <p className="dialog-copy">가상 소셜 계정으로 서비스를 체험해 보세요. 외부 소셜 서비스에는 연결되지 않아요.</p>
    <div className="login-options">{accounts.slice(0, 2).map((account) => <button type="button" key={account.id} onClick={() => signIn(account)}>
      <Avatar account={account} /><span><strong>{account.provider}으로 계속하기</strong><small>{account.name} · 데모 계정</small></span><LogIn size={18} />
    </button>)}</div>
  </Dialog>
}

function Header() {
  const { user, requireUser, signOut } = useApp()
  const menu = useRef(null)
  const location = useLocation()
  useEffect(() => { if (menu.current) menu.current.open = false }, [location.pathname])
  return <header className="site-header"><div className="header-content">
    <Logo />
    <nav className="main-nav" aria-label="주 메뉴">
      <NavLink to="/" end><Map size={18} /> 지도 탐색</NavLink>
      <NavLink to="/feed"><Images size={18} /> 사진 피드</NavLink>
      <NavLink to="/my-map"><MapPin size={18} /> 나만의 지도</NavLink>
      <NavLink to="/admin"><Settings2 size={18} /> 관리자</NavLink>
    </nav>
    <div className="header-actions">
      <Link className="button button-primary header-upload" to="/upload"><Camera size={18} /> 사진 올리기</Link>
      {user ? <details className="profile" ref={menu}><summary className="button button-secondary" aria-label="계정 메뉴"><Avatar account={user} small /><span>{user.name}</span><ChevronDown size={14} /></summary><div className="profile-menu"><button type="button" onClick={() => { menu.current.open = false; signOut() }}><LogOut size={17} /> 로그아웃</button></div></details> :
        <button type="button" className="button button-secondary header-login" onClick={() => requireUser()}><LogIn size={17} /> 로그인</button>}
    </div>
  </div></header>
}

function Footer() {
  const { reset } = useApp()
  const [confirmReset, setConfirmReset] = useState(false)
  return <footer className="site-footer"><div className="footer-content">
    <div><span className="footer-mark"><Coffee size={17} strokeWidth={1.8} /> 잔상</span><span className="demo-label">제안용 데모 · 가상 데이터</span></div>
    <div><Link to="/admin"><Settings2 size={16} /> 관리자</Link><button type="button" onClick={() => setConfirmReset(true)}><RotateCcw size={16} /> 데이터 초기화</button></div>
  </div>
  {confirmReset && <Dialog title="데모 데이터를 초기화할까요?" onClose={() => setConfirmReset(false)}>
    <p className="dialog-copy">이 브라우저에 추가한 사진, 댓글, 좋아요와 관리자 변경 내역을 지우고 처음 상태로 돌아가요.</p>
    <div className="dialog-actions"><button type="button" className="button button-secondary" onClick={() => setConfirmReset(false)}>취소</button><button type="button" className="button button-primary" onClick={() => { if (reset()) setConfirmReset(false) }}>초기화</button></div>
  </Dialog>}
  </footer>
}

function App() {
  const { loginOpen, notice } = useApp()
  const { pathname, search } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname, search])
  return <>
    <Header />
    <Routes>
      <Route path="/" element={<Explore />} />
      <Route path="/cafe/:cafeId" element={<CafeDetail />} />
      <Route path="/feed" element={<Feed />} />
      <Route path="/my-map" element={<MyMap />} />
      <Route path="/upload" element={<Upload key={search} />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="*" element={<main className="page-shell inner-page"><Empty title="이 페이지를 찾을 수 없어요" action={<Link className="button button-primary" to="/">지도 탐색</Link>} /></main>} />
    </Routes>
    <Footer />
    <div className={notice ? 'toast toast-visible' : 'toast'} role="status">{notice}</div>
    {loginOpen && <Login />}
  </>
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter basename={import.meta.env.BASE_URL}>
    <AppProvider><App /></AppProvider>
  </BrowserRouter>,
)
