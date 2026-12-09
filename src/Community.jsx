import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Camera, Coffee, Flag, Heart, Images, MapPin, MessageCircle, Send } from 'lucide-react'
import { CafeMap } from './CafeMap'
import { artworkUrl } from './data'
import { activeCafes, activePhotos, findAccount, useApp } from './store'
import { Avatar, BackLink, CafeThumb, Dialog, Empty, PhotoImage, dateLabel } from './ui'

export function CafeDetail() {
  const { cafeId } = useParams()
  const { state } = useApp()
  const cafe = state.cafes.find((item) => item.id === cafeId && !item.hidden)
  const cafes = useMemo(() => cafe ? [cafe] : [], [cafe])
  const focus = useMemo(() => cafe ? { center: [cafe.lat, cafe.lng], zoom: 15 } : null, [cafe])
  if (!cafe) return <main className="page-shell inner-page"><Empty title="카페를 찾을 수 없어요" description="공개 중인 카페를 지도에서 찾아보세요." action={<Link className="button button-primary" to="/">지도 탐색</Link>} icon={Coffee} /></main>
  const photos = activePhotos(state).filter((photo) => photo.cafeId === cafe.id)

  return (
    <main className="page-shell inner-page">
      <BackLink />
      <div className="detail-hero">
        <img src={artworkUrl(cafe.art)} alt="" />
        <div className="detail-intro">
          <span className="pill"><MapPin size={15} /> 서울 · {cafe.area} · {cafe.neighborhood}</span>
          <h1>{cafe.name}</h1>
          <p>{cafe.description}</p>
          <div className="detail-meta"><span><Coffee size={17} /> {cafe.tag}</span><span><Images size={17} /> 사진 {photos.length}장</span></div>
          <Link to={`/upload?cafe=${cafe.id}`} className="button button-primary"><Camera size={18} /> 이 카페에 사진 남기기</Link>
        </div>
      </div>

      <div className="detail-content">
        <section aria-labelledby="gallery-title">
          <div className="section-heading"><div><h2 id="gallery-title">이곳에 남긴 사진</h2><p>이 카페를 방문한 사람들이 남긴 기록이에요.</p></div></div>
          {photos.length ? <div className="gallery">
            {photos.map((photo) => <Link className="gallery-photo" key={photo.id} to={`/feed?photo=${photo.id}`} aria-label={`${findAccount(photo.authorId)?.name}의 사진 보기`}>
              <PhotoImage photo={photo} />
              <span><Heart size={15} /> {photo.likeCount + photo.likedBy.length}</span>
            </Link>)}
          </div> : <Empty title="아직 사진이 없어요" action={<Link className="button button-secondary" to={`/upload?cafe=${cafe.id}`}>첫 사진 남기기</Link>} />}
        </section>
        <section className="detail-map" aria-label="카페 위치">
          <div className="section-heading"><div><h2>카페 위치</h2><p>{cafe.area} · {cafe.neighborhood}</p></div></div>
          <CafeMap cafes={cafes} focus={focus} detailLink={false} label={`${cafe.name} 지도`} />
        </section>
      </div>
    </main>
  )
}

export function MyMap() {
  const { state, user, requireUser } = useApp()
  const [focus, setFocus] = useState(null)
  const records = useMemo(() => {
    const own = activePhotos(state).filter((photo) => photo.authorId === user?.id)
    return activeCafes(state).map((cafe) => ({ cafe, photos: own.filter((photo) => photo.cafeId === cafe.id) }))
      .filter((record) => record.photos.length)
  }, [state, user?.id])
  const cafes = useMemo(() => records.map((record) => record.cafe), [records])

  return (
    <main className="page-shell inner-page">
      <header className="page-intro">
        <span className="page-icon"><MapPin size={25} /></span>
        <h1>나만의 지도</h1>
        <p>내가 사진을 남긴 카페가 지도에 하나씩 쌓여요.</p>
      </header>
      {!user ? <Empty title="내 카페 기록을 모아보세요" description="데모 계정으로 로그인하면 방문 기록을 볼 수 있어요." action={<button type="button" className="button button-primary" onClick={() => requireUser()}>데모 로그인</button>} icon={MapPin} /> :
        !records.length ? <Empty title="아직 기록한 카페가 없어요" description="카페에 사진을 올려 지도의 첫 번째 장소를 남겨 보세요." action={<Link to="/upload" className="button button-primary"><Camera size={17} /> 사진 올리기</Link>} icon={MapPin} /> :
        <div className="explore-grid my-map-grid">
          <CafeMap cafes={cafes} focus={focus || (cafes.length === 1 ? { center: [cafes[0].lat, cafes[0].lng], zoom: 14 } : null)} label="나만의 카페 지도" />
          <aside className="map-sidebar">
            <header className="sidebar-heading"><div><h3>{user.name}님의 기록</h3><p>카페 {records.length}곳 · 사진 {records.reduce((total, record) => total + record.photos.length, 0)}장</p></div></header>
            <div className="sidebar-list sidebar-expanded">{records.map(({ cafe, photos }) => <article key={cafe.id} className="sidebar-card">
              <Link className="sidebar-card-link" to={`/cafe/${cafe.id}`}><CafeThumb cafe={cafe} /><div className="sidebar-card-text"><h4>{cafe.name}</h4><p>{cafe.area} · {cafe.tag}</p><span><Images size={14} /> {photos.length}</span></div></Link>
              <button type="button" className="icon-button" onClick={() => setFocus({ center: [cafe.lat, cafe.lng], zoom: 15, cafeId: cafe.id })} aria-label={`${cafe.name} 지도에서 보기`}><MapPin size={18} /></button>
            </article>)}</div>
          </aside>
        </div>}
    </main>
  )
}

const reasons = ['장소 정보가 달라요', '부적절한 사진이에요', '개인정보가 보여요', '기타']

function FeedPost({ photo, cafe, highlighted = false }) {
  const { state, user, requireUser, update, notify } = useApp()
  const author = findAccount(photo.authorId)
  const [commentsOpen, setCommentsOpen] = useState(highlighted)
  const [draft, setDraft] = useState('')
  const [reportOpen, setReportOpen] = useState(false)
  const [reason, setReason] = useState(reasons[0])
  const liked = photo.likedBy.includes(user?.id)
  const reported = state.reports.some((report) => report.photoId === photo.id && report.authorId === user?.id)

  function changePhoto(transform) {
    return update((current) => ({ ...current, photos: current.photos.map((item) => item.id === photo.id ? transform(item) : item) }))
  }

  function like() {
    requireUser((account) => changePhoto((item) => ({
      ...item,
      likedBy: item.likedBy.includes(account.id) ? item.likedBy.filter((id) => id !== account.id) : [...item.likedBy, account.id],
    })))
  }

  function comment(event) {
    event.preventDefault()
    const text = draft.trim()
    if (!text) return
    requireUser((account) => {
      const entry = { id: crypto.randomUUID(), authorId: account.id, text, date: new Date().toISOString() }
      if (changePhoto((item) => ({ ...item, comments: [...item.comments, entry] }))) setDraft('')
    })
  }

  function report(event) {
    event.preventDefault()
    let duplicate = false
    const success = update((current) => {
      duplicate = current.reports.some((item) => item.photoId === photo.id && item.authorId === user.id)
      const entry = { id: crypto.randomUUID(), photoId: photo.id, authorId: user.id, reason, date: new Date().toISOString(), status: 'pending' }
      return duplicate ? current : { ...current, reports: [entry, ...current.reports] }
    })
    if (success) {
      setReportOpen(false)
      notify(duplicate ? '이미 신고한 사진이에요.' : '신고를 접수했어요. 관리자 화면에서 처리할 수 있어요.')
    }
  }

  return (
    <article className="post">
      <header className="post-header">
        <Avatar account={author} />
        <div><strong>{author.name}</strong><span>{dateLabel(photo.date)}</span></div>
        <button type="button" className="icon-button report-button" onClick={() => requireUser(() => setReportOpen(true))} disabled={reported} aria-label={reported ? '신고 접수됨' : '사진 신고'} title={reported ? '신고 접수됨' : '사진 신고'}><Flag size={18} /></button>
      </header>
      <PhotoImage photo={photo} className="post-image" loading={highlighted ? 'eager' : 'lazy'} />
      <div className="post-body">
        <Link to={`/cafe/${cafe.id}`} className="post-place"><MapPin size={16} /> {cafe.area} · {cafe.name}</Link>
        {photo.caption && <p>{photo.caption}</p>}
        <div className="post-actions">
          <button type="button" className={liked ? 'liked' : ''} aria-label={`좋아요 ${photo.likeCount + photo.likedBy.length}개`} aria-pressed={liked} onClick={like}><Heart size={21} fill={liked ? 'currentColor' : 'none'} /> {photo.likeCount + photo.likedBy.length}</button>
          <button type="button" aria-expanded={commentsOpen} onClick={() => setCommentsOpen(!commentsOpen)}><MessageCircle size={20} /> 댓글 {photo.comments.length}</button>
        </div>
      </div>
      {commentsOpen && <section className="comments" aria-label="댓글 목록">
        {photo.comments.length ? photo.comments.map((entry) => <div className="comment" key={entry.id}><Avatar account={entry.authorId} small /><div><strong>{findAccount(entry.authorId)?.name}</strong><small>{dateLabel(entry.date)}</small><p>{entry.text}</p></div></div>) : <p className="muted">아직 댓글이 없어요.</p>}
        <form onSubmit={comment}><input value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={200} aria-label="댓글 내용" placeholder="댓글을 남겨 보세요" required /><button className="button button-primary" type="submit" aria-label="댓글 등록" disabled={!draft.trim()}><Send size={17} /></button></form>
      </section>}
      {reportOpen && user && <Dialog title="사진 신고" onClose={() => setReportOpen(false)}>
        <p className="dialog-copy">신고 이유를 선택해 주세요. 관리자가 사진을 확인할 수 있어요.</p>
        <form onSubmit={report}>
          <fieldset className="radio-list"><legend className="sr-only">신고 이유</legend>{reasons.map((item) => <label key={item}><input type="radio" name="reason" value={item} checked={item === reason} onChange={() => setReason(item)} />{item}</label>)}</fieldset>
          <div className="dialog-actions"><button type="button" className="button button-secondary" onClick={() => setReportOpen(false)}>취소</button><button type="submit" className="button button-primary">신고하기</button></div>
        </form>
      </Dialog>}
    </article>
  )
}

export function Feed() {
  const { state } = useApp()
  const [params] = useSearchParams()
  const photos = activePhotos(state)
  const cafes = activeCafes(state)
  const photoId = params.get('photo')
  const featured = photos.find((photo) => photo.id === photoId)
  const orderedPhotos = featured ? [featured, ...photos.filter((photo) => photo.id !== photoId)] : photos

  return (
    <main className="page-shell inner-page feed-page">
      <header className="page-intro">
        <span className="page-icon"><Images size={25} /></span>
        <h1>사진 피드</h1>
        <p>서울의 카페에서 사람들이 남긴 순간을 둘러보세요.</p>
      </header>
      {photoId && !featured && <p className="feed-notice">선택한 사진은 현재 공개되어 있지 않아요.</p>}
      {photos.length ? <div className="feed-grid">
        {orderedPhotos.map((photo) => <FeedPost key={`${photo.id}-${photo.id === photoId}`} photo={photo} cafe={cafes.find((cafe) => cafe.id === photo.cafeId)} highlighted={photo.id === photoId} />)}
      </div> : <Empty title="공개된 사진이 없어요" action={<Link className="button button-primary" to="/upload">사진 올리기</Link>} />}
    </main>
  )
}
