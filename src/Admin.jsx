import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, BarChart3, Coffee, Eye, EyeOff, Flag, Heart, Image, MapPin, MessageCircle, Plus, Search, Settings2, Users } from 'lucide-react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { accounts, areas } from './data'
import { activeCafes, findAccount, useApp } from './store'
import { Avatar, CafeThumb, Dialog, Empty, PhotoImage, dateLabel } from './ui'

// 관리자 구성은 Claude판(통계·신고·카페·사진·회원 5탭)을 이 디자인에 맞춰 옮긴 것 (2026-12-10 사용자 결정)
const tabs = [
  { id: 'stats', label: '통계', icon: BarChart3 },
  { id: 'reports', label: '신고', icon: Flag },
  { id: 'cafes', label: '카페', icon: Coffee },
  { id: 'photos', label: '사진', icon: Image },
  { id: 'users', label: '회원', icon: Users },
]
const tags = ['햇살 맛집', '조용한 공간', '디저트', '작업하기 좋은', '핸드드립']
const providers = ['카카오', '네이버', 'Google', 'Apple']
const DAY = 864e5
const likesOf = (photo) => photo.likeCount + photo.likedBy.length
const reportLabel = { pending: '처리 대기', hidden: '숨김 처리됨', dismissed: '문제없음' }

export function Admin() {
  const { state } = useApp()
  const [tab, setTab] = useState('stats')
  const pending = new Set(state.reports.filter((report) => report.status === 'pending').map((report) => report.photoId)).size

  return (
    <main className="page-shell inner-page admin-page">
      <Link className="back-link" to="/"><ArrowLeft size={17} /> 서비스로 돌아가기</Link>
      <header className="page-intro">
        <span className="page-icon"><Settings2 size={24} /></span>
        <h1>관리자</h1>
        <p>카페 데이터, 사진, 신고, 회원을 한곳에서 관리해요.</p>
        <p className="admin-demo-note">데모에서는 상단 메뉴에서 바로 체험할 수 있어요. 실서비스에서는 별도 관리자 주소에서 로그인해요.</p>
      </header>
      <div className="admin-tabs" aria-label="관리 메뉴">
        {tabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={id === tab} onClick={() => setTab(id)}>
          <Icon size={16} />{label}{id === 'reports' && pending > 0 && <span>{pending}</span>}
        </button>)}
      </div>
      {tab === 'stats' && <Dashboard goReports={() => setTab('reports')} />}
      {tab === 'reports' && <Reports />}
      {tab === 'cafes' && <Cafes />}
      {tab === 'photos' && <Photos />}
      {tab === 'users' && <Members />}
    </main>
  )
}

function Dashboard({ goReports }) {
  const { state } = useApp()
  const { cafes, photos, reports } = state
  const now = Date.now()
  const active = activeCafes(state)
  const comments = photos.reduce((total, photo) => total + photo.comments.length, 0)
  const likes = photos.reduce((total, photo) => total + likesOf(photo), 0)
  const week = photos.filter((photo) => now - new Date(photo.date) < 7 * DAY).length
  const pending = new Set(reports.filter((report) => report.status === 'pending').map((report) => report.photoId)).size

  const days = Array.from({ length: 14 }, (_, index) => {
    const start = new Date(); start.setHours(0, 0, 0, 0)
    const from = start.getTime() - (13 - index) * DAY
    const day = new Date(from)
    return { label: `${day.getMonth() + 1}/${day.getDate()}`, count: photos.filter((photo) => { const t = new Date(photo.date).getTime(); return t >= from && t < from + DAY }).length }
  })
  const maxDay = Math.max(1, ...days.map((day) => day.count))
  const byArea = areas.map(({ name }) => {
    const ids = new Set(cafes.filter((cafe) => cafe.area === name).map((cafe) => cafe.id))
    return { name, cafes: ids.size, count: photos.filter((photo) => ids.has(photo.cafeId)).length }
  }).sort((left, right) => right.count - left.count)
  const maxArea = Math.max(1, ...byArea.map((area) => area.count))
  const top = cafes.map((cafe) => {
    const own = photos.filter((photo) => photo.cafeId === cafe.id)
    return { cafe, count: own.filter((photo) => !photo.hidden).length, likes: own.reduce((total, photo) => total + likesOf(photo), 0) }
  }).filter((row) => row.count).sort((left, right) => right.count - left.count || right.likes - left.likes).slice(0, 5)

  const tiles = [
    ['노출 중인 카페', active.length, '곳', Coffee, `숨김 ${cafes.length - active.length}곳`],
    ['회원', accounts.length, '명', Users, '데모 가상 회원'],
    ['사진', photos.length, '장', Image, `최근 7일 +${week}`],
    ['좋아요 · 댓글', `${likes} · ${comments}`, '', Heart, '누적'],
  ]
  return <>
    <div className="stats-grid stats-grid-5">
      {tiles.map(([label, value, unit, Icon, note]) => <section className="stat" key={label}>
        <span className="stat-icon"><Icon size={21} /></span><h2>{label}</h2><p>{value}{unit && <small>{unit}</small>}</p><em className="stat-note">{note}</em>
      </section>)}
      <button type="button" className={`stat stat-link${pending ? ' stat-warn' : ''}`} onClick={goReports}>
        <span className="stat-icon"><Flag size={21} /></span><h2>처리 대기 신고</h2><p>{pending}<small>건</small></p><em className="stat-note">{pending ? '확인 필요 →' : '모두 처리됨'}</em>
      </button>
    </div>
    <div className="admin-cols">
      <section className="admin-panel">
        <div className="section-heading"><div><h2>일별 사진 업로드</h2><p>최근 14일</p></div></div>
        <div className="day-bars">{days.map((day, index) => <div key={day.label} title={`${day.label} · ${day.count}장`}>
          <span className="day-count">{day.count || ''}</span>
          <span className="day-bar" style={{ height: `${(day.count / maxDay) * 100}%` }} />
          <small>{index % 2 ? day.label : ''}</small>
        </div>)}</div>
      </section>
      <section className="admin-panel">
        <div className="section-heading"><div><h2>동네별 사진</h2><p>사진 수 · 카페 수</p></div></div>
        <div className="bar-list bar-list-wide">{byArea.map(({ name, cafes: count, count: shots }) => <div key={name}>
          <span>{name}</span><span className="bar-track"><span style={{ width: `${(shots / maxArea) * 100}%` }} /></span><strong>{shots}장</strong><small className="muted">{count}곳</small>
        </div>)}</div>
      </section>
      <section className="admin-panel">
        <div className="section-heading"><div><h2>사진이 많은 카페</h2><p>공개 사진 기준 상위 5곳</p></div></div>
        {top.length ? <ol className="rank-list">{top.map(({ cafe, count, likes: hearts }) => <li key={cafe.id}>
          <Link to={`/cafe/${cafe.id}`}>{cafe.name}</Link><small className="muted">{cafe.area}</small><span className="grow" /><strong>{count}장</strong><small className="muted"><Heart size={12} /> {hearts}</small>
        </li>)}</ol> : <p className="muted">아직 사진이 없어요.</p>}
      </section>
    </div>
  </>
}

function Reports() {
  const { state, update, notify } = useApp()
  const groups = Object.values(state.reports.reduce((map, report) => {
    (map[report.photoId] ||= { photoId: report.photoId, items: [] }).items.push(report)
    return map
  }, {})).map((group) => ({
    ...group,
    photo: state.photos.find((photo) => photo.id === group.photoId),
    status: group.items.some((item) => item.status === 'pending') ? 'pending' : group.items.at(-1).status,
    latest: Math.max(...group.items.map((item) => new Date(item.date).getTime())),
  })).filter((group) => group.photo)
  const pending = groups.filter((group) => group.status === 'pending').sort((left, right) => right.items.length - left.items.length)
  const done = groups.filter((group) => group.status !== 'pending').sort((left, right) => right.latest - left.latest)

  function decide(group, action) {
    const hide = action === 'hide'
    const ok = update((current) => ({
      ...current,
      photos: current.photos.map((photo) => photo.id === group.photoId ? { ...photo, hidden: action === 'restore' ? false : hide ? true : photo.hidden } : photo),
      reports: current.reports.map((report) => report.photoId === group.photoId
        ? { ...report, status: action === 'restore' ? 'dismissed' : hide ? 'hidden' : 'dismissed' } : report),
    }))
    if (ok) notify(action === 'restore' ? '사진을 다시 노출했어요.' : hide ? '사진을 숨겼어요. 피드와 카페에서 사라져요.' : '문제없음으로 처리했어요.')
  }

  const row = (group) => {
    const cafe = state.cafes.find((item) => item.id === group.photo.cafeId)
    const reasons = Object.entries(group.items.reduce((map, item) => ({ ...map, [item.reason]: (map[item.reason] || 0) + 1 }), {}))
    return <article key={group.photoId} className="report-card">
      <PhotoImage photo={group.photo} className="report-photo" />
      <div className="report-body">
        <h3>{cafe?.name || '카페 정보 없음'}</h3>
        <p className="muted">올린 사람 {findAccount(group.photo.authorId)?.name || '데모 사용자'} · {dateLabel(group.photo.date)}</p>
        {group.photo.caption && <p className="report-caption">“{group.photo.caption}”</p>}
        <div className="pill-row">{reasons.map(([reason, count]) => <span key={reason} className="status status-red">{reason}{count > 1 ? ` ×${count}` : ''}</span>)}<small className="muted">최근 신고 {dateLabel(group.latest)}</small></div>
      </div>
      <div className="report-actions">
        {group.status === 'pending' ? <>
          <button type="button" className="button button-primary" onClick={() => decide(group, 'hide')}><EyeOff size={16} /> 숨김 처리</button>
          <button type="button" className="button button-secondary" onClick={() => decide(group, 'dismiss')}>문제없음</button>
        </> : <>
          <span className={`status ${group.photo.hidden ? 'status-gray' : 'status-green'}`}>{group.photo.hidden ? reportLabel.hidden : reportLabel.dismissed}</span>
          <button type="button" className="button button-secondary" onClick={() => decide(group, group.photo.hidden ? 'restore' : 'hide')}>{group.photo.hidden ? <><Eye size={15} /> 다시 노출</> : <><EyeOff size={15} /> 숨김</>}</button>
        </>}
      </div>
    </article>
  }

  return <section className="admin-panel">
    <div className="section-heading"><div><h2>처리 대기 {pending.length}</h2><p>같은 사진에 들어온 신고는 한 건으로 묶어 보여 줘요.</p></div></div>
    {pending.length ? <div className="report-list">{pending.map(row)}</div> : <Empty title="처리할 신고가 없어요" description="피드에서 사진의 ‘신고’를 눌러 보세요." icon={Flag} />}
    {done.length > 0 && <>
      <div className="section-heading report-done"><div><h2>처리 완료 {done.length}</h2></div></div>
      <div className="report-list">{done.map(row)}</div>
    </>}
  </section>
}

function LocationPicker({ area, value, onPick }) {
  const box = useRef(null)
  const map = useRef(null)
  const pin = useRef(null)
  useEffect(() => {
    const center = areas.find((item) => item.name === area)?.center || areas[0].center
    const instance = L.map(box.current, { zoomControl: true, attributionControl: false }).setView(center, 15)
    L.tileLayer(import.meta.env.VITE_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(instance)
    instance.on('click', ({ latlng }) => onPick(latlng))
    map.current = instance
    // 대화상자가 열리며 크기가 잡히기 전에 지도가 만들어지므로, 크기가 바뀔 때마다 다시 잰다
    const observer = new ResizeObserver(() => instance.invalidateSize({ pan: false }))
    observer.observe(box.current)
    return () => { observer.disconnect(); instance.remove(); map.current = null; pin.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area])
  useEffect(() => {
    if (!map.current) return
    if (pin.current) { map.current.removeLayer(pin.current); pin.current = null }
    if (value) pin.current = L.circleMarker(value, { radius: 9, color: '#fff', weight: 3, fillColor: '#513a6d', fillOpacity: 1 }).addTo(map.current)
  }, [value, area])
  return <div ref={box} className="picker-map" aria-label="지도를 눌러 카페 위치 지정" />
}

function CafeEditor({ cafe, onClose, onSave }) {
  const [draft, setDraft] = useState(cafe || { name: '', description: '', neighborhood: '', area: areas[0].name, tag: tags[0], lat: null, lng: null, art: 'sun', hidden: false, ownerId: null })
  const field = (key, value) => setDraft((current) => ({ ...current, [key]: value }))
  const located = draft.lat != null && draft.lng != null
  const ready = draft.name.trim() && draft.neighborhood.trim() && located
  function save(event) {
    event.preventDefault()
    if (!ready) return
    const description = draft.description.trim() || `${draft.neighborhood.trim()} 골목에 자리 잡은 작은 카페예요.`
    onSave({ ...draft, id: cafe?.id || crypto.randomUUID(), name: draft.name.trim(), neighborhood: draft.neighborhood.trim(), description, lat: Number(draft.lat), lng: Number(draft.lng) })
  }
  return <Dialog title={cafe ? '카페 수정' : '카페 추가'} onClose={onClose} wide>
    <form className="editor-form editor-split" onSubmit={save}>
      <div className="editor-fields">
        <label className="field"><span>카페 이름</span><input required maxLength={40} value={draft.name} onChange={(event) => field('name', event.target.value)} placeholder="가상의 카페 이름" /></label>
        <div className="editor-columns">
          <label className="field"><span>지역</span><select value={draft.area} onChange={(event) => setDraft((current) => ({ ...current, area: event.target.value, ...(cafe ? {} : { lat: null, lng: null }) }))}>{areas.map(({ name }) => <option key={name}>{name}</option>)}</select></label>
          <label className="field"><span>동네</span><input required maxLength={30} value={draft.neighborhood} onChange={(event) => field('neighborhood', event.target.value)} placeholder="예시 성수동2가" /></label>
        </div>
        <label className="field"><span>카페 특징</span><select value={draft.tag} onChange={(event) => field('tag', event.target.value)}>{tags.map((tag) => <option key={tag}>{tag}</option>)}</select></label>
        <label className="field"><span>카페 소개 <small className="muted">(비우면 기본 문구)</small></span><textarea rows={3} maxLength={160} value={draft.description} onChange={(event) => field('description', event.target.value)} /></label>
        <p className={`picker-hint${located ? ' ok' : ''}`}><MapPin size={15} />{located ? `위치 ${Number(draft.lat).toFixed(5)}, ${Number(draft.lng).toFixed(5)}` : '오른쪽 지도를 눌러 위치를 찍어 주세요'}</p>
      </div>
      <LocationPicker area={draft.area} value={located ? [draft.lat, draft.lng] : null} onPick={({ lat, lng }) => setDraft((current) => ({ ...current, lat, lng }))} />
      <div className="dialog-actions editor-actions"><button type="button" className="button button-secondary" onClick={onClose}>취소</button><button type="submit" className="button button-primary" disabled={!ready}>저장</button></div>
    </form>
  </Dialog>
}

function Cafes() {
  const { state, update, notify } = useApp()
  const [query, setQuery] = useState('')
  const [area, setArea] = useState('')
  const [editor, setEditor] = useState(null)
  const list = state.cafes.filter((cafe) => (!area || cafe.area === area) && `${cafe.name} ${cafe.neighborhood}`.includes(query.trim()))
  const hiddenCount = state.cafes.filter((cafe) => cafe.hidden).length

  function save(entry) {
    if (update((current) => ({
      ...current,
      cafes: current.cafes.some((cafe) => cafe.id === entry.id)
        ? current.cafes.map((cafe) => cafe.id === entry.id ? { ...entry, hidden: cafe.hidden, ownerId: cafe.ownerId } : cafe)
        : [entry, ...current.cafes],
    }))) {
      setEditor(null)
      notify(`‘${entry.name}’을(를) 지도에 반영했어요.`)
    }
  }
  function toggle(cafe) {
    if (update((current) => ({ ...current, cafes: current.cafes.map((item) => item.id === cafe.id ? { ...item, hidden: !cafe.hidden } : item) }))) {
      notify(cafe.hidden ? `${cafe.name}을(를) 다시 노출했어요.` : `${cafe.name}을(를) 지도에서 숨겼어요.`)
    }
  }

  return <section className="admin-panel">
    <div className="section-heading admin-heading"><div><h2>카페</h2><p>전체 {state.cafes.length}곳 · 숨김 {hiddenCount}곳</p></div><button type="button" className="button button-primary" onClick={() => setEditor({ cafe: null })}><Plus size={19} /> 카페 추가</button></div>
    <div className="admin-toolbar">
      <div className="search admin-search"><Search size={19} /><input aria-label="관리할 카페 검색" placeholder="카페 이름, 동네 검색" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
      <select className="admin-select" aria-label="동네 필터" value={area} onChange={(event) => setArea(event.target.value)}><option value="">전체 동네</option>{areas.map(({ name }) => <option key={name}>{name}</option>)}</select>
    </div>
    {list.length ? <div className="admin-list">{list.map((cafe) => <article key={cafe.id} className={`admin-row${cafe.hidden ? ' is-dim' : ''}`}>
      <CafeThumb cafe={cafe} />
      <div className="admin-row-name"><h3>{cafe.name}</h3><p>{cafe.area} · {cafe.neighborhood} · 사진 {state.photos.filter((photo) => photo.cafeId === cafe.id).length}장</p></div>
      <span className={`status ${cafe.hidden ? 'status-gray' : 'status-green'}`}>{cafe.hidden ? '숨김' : '노출'}</span>
      <div className="row-actions">
        <button type="button" className="button button-secondary" onClick={() => setEditor({ cafe })}>수정</button>
        <button type="button" className="button button-secondary" onClick={() => toggle(cafe)}>{cafe.hidden ? <Eye size={15} /> : <EyeOff size={15} />}{cafe.hidden ? '노출' : '숨김'}</button>
      </div>
    </article>)}</div> : <Empty title="조건에 맞는 카페가 없어요" icon={Search} />}
    <p className="admin-footnote">실서비스: 공공데이터 ‘소상공인 상가(상권)정보’에서 카페 업종을 가져와 프랜차이즈를 걸러 적재하고, 사용자의 ‘카페 등록 요청’은 여기서 승인합니다.</p>
    {editor && <CafeEditor cafe={editor.cafe} onClose={() => setEditor(null)} onSave={save} />}
  </section>
}

function Photos() {
  const { state, user, update, notify } = useApp()
  const [filter, setFilter] = useState('all')
  const list = state.photos.filter((photo) => filter === 'all' || (filter === 'hidden' ? photo.hidden : photo.authorId === user?.id))
  function toggle(photo) {
    if (update((current) => ({ ...current, photos: current.photos.map((item) => item.id === photo.id ? { ...item, hidden: !photo.hidden } : item) }))) {
      notify(photo.hidden ? '사진을 다시 노출했어요.' : '사진을 숨겼어요.')
    }
  }
  const segments = [['all', `전체 ${state.photos.length}`], ['hidden', `숨김 ${state.photos.filter((photo) => photo.hidden).length}`], ['mine', user ? `${user.name}` : '내 사진']]
  return <section className="admin-panel">
    <div className="section-heading"><div><h2>사진</h2><p>올라온 사진을 바로 숨기거나 다시 노출해요.</p></div></div>
    <div className="segment" role="group" aria-label="사진 필터">{segments.map(([id, label]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}</div>
    {list.length ? <div className="admin-photo-grid">{list.map((photo) => {
      const cafe = state.cafes.find((item) => item.id === photo.cafeId)
      return <article key={photo.id} className={`admin-photo${photo.hidden ? ' is-dim' : ''}`}>
        <PhotoImage photo={photo} />
        <div>
          <strong>{cafe?.name}</strong>
          <small className="muted">{findAccount(photo.authorId)?.name || '데모 사용자'} · {dateLabel(photo.date)}</small>
          <small className="muted"><Heart size={12} /> {likesOf(photo)} · <MessageCircle size={12} /> {photo.comments.length}</small>
          <button type="button" className="button button-secondary" onClick={() => toggle(photo)}>{photo.hidden ? <Eye size={14} /> : <EyeOff size={14} />}{photo.hidden ? '노출' : '숨김'}</button>
        </div>
      </article>
    })}</div> : <Empty title={filter === 'mine' && !user ? '로그인하면 내 사진을 볼 수 있어요' : '해당하는 사진이 없어요'} icon={Image} />}
  </section>
}

function Members() {
  const { state } = useApp()
  const rows = accounts.map((account, index) => {
    const own = state.photos.filter((photo) => photo.authorId === account.id)
    return {
      account,
      via: providers[index % providers.length],
      photos: own.length,
      comments: state.photos.reduce((total, photo) => total + photo.comments.filter((comment) => comment.authorId === account.id).length, 0),
      reported: state.reports.filter((report) => own.some((photo) => photo.id === report.photoId)).length,
    }
  })
  return <section className="admin-panel">
    <div className="section-heading"><div><h2>회원</h2><p>소셜 로그인 가입 경로와 활동량</p></div></div>
    <div className="table-wrap"><table className="admin-table">
      <thead><tr><th>닉네임</th><th>가입 경로</th><th>사진</th><th>댓글</th><th>받은 신고</th></tr></thead>
      <tbody>{rows.map(({ account, via, photos, comments, reported }) => <tr key={account.id}>
        <td><span className="member"><Avatar account={account} small />{account.name}{state.userId === account.id && <span className="status status-green">로그인 중</span>}</span></td>
        <td>{via}</td><td>{photos}</td><td>{comments}</td><td>{reported ? <span className="status status-red">{reported}</span> : 0}</td>
      </tr>)}</tbody>
    </table></div>
  </section>
}
