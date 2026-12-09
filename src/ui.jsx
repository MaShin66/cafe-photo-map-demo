import { useEffect, useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Coffee, Image, X } from 'lucide-react'
import { artworkUrl } from './data'
import { findAccount } from './store'

const dateFormatter = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' })
export const dateLabel = (date) => dateFormatter.format(new Date(date))

export function Avatar({ account, small = false }) {
  const person = typeof account === 'string' ? findAccount(account) : account
  return <span className={`avatar ${person?.color || 'lilac'}${small ? ' avatar-small' : ''}`} aria-hidden="true">{person?.initial || '잔'}</span>
}

export function PhotoImage({ photo, className, loading = 'lazy' }) {
  return <img className={className} src={photo.src || artworkUrl(photo.art)} alt={photo.src ? '카페 방문 사진' : '카페 분위기를 담은 데모 일러스트'} loading={loading} />
}

export function Empty({ title, description, action, icon: Icon = Image }) {
  return (
    <div className="empty">
      <span className="empty-icon"><Icon size={25} strokeWidth={1.65} /></span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      {action}
    </div>
  )
}

export function BackLink({ to = '/', children = '지도 탐색' }) {
  return <Link to={to} className="back-link"><ArrowLeft size={17} />{children}</Link>
}

export function CafeThumb({ cafe }) {
  return <img className="cafe-thumb" src={artworkUrl(cafe.art)} alt="" loading="lazy" />
}

export function Dialog({ title, children, onClose, wide = false }) {
  const id = useId()
  const dialog = useRef(null)
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])
  return (
    <dialog
      className={`dialog ${wide ? 'dialog-wide' : ''}`}
      ref={dialog}
      aria-labelledby={id}
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="dialog-inner">
        <header className="dialog-header"><h2 id={id}>{title}</h2><button type="button" className="icon-button" aria-label="닫기" onClick={onClose}><X size={21} /></button></header>
        {children}
      </div>
    </dialog>
  )
}

export function Logo() {
  return <Link className="logo" to="/" aria-label="잔상 홈"><span className="logo-icon"><Coffee size={24} strokeWidth={1.9} /></span><span>잔상</span></Link>
}
