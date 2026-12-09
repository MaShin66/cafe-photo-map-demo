import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { accounts, freshState } from './data'

const storageKey = 'jansang.cafe-map.v1'
const AppContext = createContext(null)

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    if (saved && Array.isArray(saved.cafes) && Array.isArray(saved.photos) && Array.isArray(saved.reports)) return saved
  } catch {
    // 잘린 데이터나 사용할 수 없는 저장소에서는 초기 데모를 표시합니다.
  }
  return freshState()
}

export const findAccount = (id) => accounts.find((account) => account.id === id)
export const activeCafes = (state) => state.cafes.filter((cafe) => !cafe.hidden)
export const activePhotos = (state) => {
  const cafeIds = new Set(activeCafes(state).map((cafe) => cafe.id))
  return state.photos.filter((photo) => !photo.hidden && cafeIds.has(photo.cafeId))
}

export function AppProvider({ children }) {
  const [state, setState] = useState(readState)
  const [notice, setNotice] = useState('')
  const [loginOpen, setLoginOpen] = useState(false)
  const pendingAction = useRef(null)
  const timer = useRef(null)
  const user = findAccount(state.userId)

  const notify = useCallback((message) => {
    clearTimeout(timer.current)
    setNotice(message)
    timer.current = setTimeout(() => setNotice(''), 4500)
  }, [])

  useEffect(() => {
    function sync(event) {
      if (event.key === storageKey || event.key === null) setState(readState())
    }
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('storage', sync)
      clearTimeout(timer.current)
    }
  }, [])

  function update(transform) {
    const nextState = transform(readState())
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextState))
      setState(nextState)
      return true
    } catch (error) {
      notify(error.name === 'QuotaExceededError'
        ? '브라우저 저장 공간이 가득 찼어요. 사진을 추가하려면 공간을 비워 주세요.'
        : '브라우저에 저장할 수 없어요. 저장소 설정을 확인해 주세요.')
      return false
    }
  }

  function requireUser(action) {
    if (user) return action?.(user)
    pendingAction.current = action || null
    setLoginOpen(true)
  }

  function closeLogin() {
    pendingAction.current = null
    setLoginOpen(false)
  }

  function signIn(account) {
    if (!update((current) => ({ ...current, userId: account.id }))) return
    const action = pendingAction.current
    closeLogin()
    notify(`${account.name}님으로 로그인했어요.`)
    action?.(account)
  }

  function signOut() {
    if (update((current) => ({ ...current, userId: null }))) notify('로그아웃했어요.')
  }

  function reset() {
    try {
      localStorage.removeItem(storageKey)
      setState(freshState())
      closeLogin()
      notify('데모 데이터를 처음 상태로 되돌렸어요.')
      return true
    } catch {
      notify('브라우저에서 데모 데이터를 초기화하지 못했어요.')
      return false
    }
  }

  return (
    <AppContext.Provider value={{ state, user, update, notify, notice, requireUser, loginOpen, closeLogin, signIn, signOut, reset }}>
      {children}
    </AppContext.Provider>
  )
}

export const useApp = () => useContext(AppContext)
