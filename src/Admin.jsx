import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, BarChart3, Coffee, Eye, EyeOff, Flag, Image, Plus, Search, Settings2 } from 'lucide-react'
import { areas } from './data'
import { activeCafes, activePhotos, findAccount, useApp } from './store'
import { CafeThumb, Dialog, Empty, PhotoImage, dateLabel } from './ui'

const tabs = [{ id: 'stats', label: '개요' }, { id: 'cafes', label: '카페 관리' }, { id: 'reports', label: '신고 관리' }]
const tags = ['햇살 맛집', '조용한 공간', '디저트', '작업하기 좋은', '핸드드립']
const defaultCafe = {
  name: '', description: '', neighborhood: '', area: areas[0].name, tag: tags[0],
  lat: areas[0].center[0], lng: areas[0].center[1], art: 'sun', hidden: false, ownerId: null,
}

function CafeEditor({ cafe, onClose, onSave }) {
  const [draft, setDraft] = useState(cafe || defaultCafe)
  function field(key, value) {
    setDraft((current) => ({ ...current, [key]: value }))
  }
  function changeArea(value) {
    const area = areas.find((item) => item.name === value)
    setDraft((current) => ({ ...current, area: value, lat: area.center[0], lng: area.center[1] }))
  }
  function save(event) {
    event.preventDefault()
    const name = draft.name.trim()
    const neighborhood = draft.neighborhood.trim()
    const description = draft.description.trim()
    if (!name || !neighborhood || !description) return
    onSave({ ...draft, id: cafe?.id || crypto.randomUUID(), name, neighborhood, description, lat: Number(draft.lat), lng: Number(draft.lng) })
  }

  return <Dialog title={cafe ? '카페 수정' : '카페 추가'} onClose={onClose} wide>
    <form className="editor-form" onSubmit={save}>
      <label className="field"><span>카페 이름</span><input required maxLength={40} value={draft.name} onChange={(event) => field('name', event.target.value)} placeholder="가상의 카페 이름" /></label>
      <div className="editor-columns">
        <label className="field"><span>지역</span><select value={draft.area} onChange={(event) => changeArea(event.target.value)}>{areas.map(({ name }) => <option key={name}>{name}</option>)}</select></label>
        <label className="field"><span>동네</span><input required maxLength={30} value={draft.neighborhood} onChange={(event) => field('neighborhood', event.target.value)} placeholder="예시 성수동2가" /></label>
      </div>
      <label className="field"><span>카페 특징</span><select value={draft.tag} onChange={(event) => field('tag', event.target.value)}>{tags.map((tag) => <option key={tag}>{tag}</option>)}</select></label>
      <div className="editor-columns">
        <label className="field"><span>위도</span><input type="number" required min="37.40" max="37.71" step="any" value={draft.lat} onChange={(event) => field('lat', event.target.value)} /></label>
        <label className="field"><span>경도</span><input type="number" required min="126.76" max="127.20" step="any" value={draft.lng} onChange={(event) => field('lng', event.target.value)} /></label>
      </div>
      <label className="field"><span>카페 소개</span><textarea required rows={3} maxLength={160} value={draft.description} onChange={(event) => field('description', event.target.value)} /></label>
      <div className="dialog-actions"><button type="button" className="button button-secondary" onClick={onClose}>취소</button><button type="submit" className="button button-primary" disabled={![draft.name, draft.neighborhood, draft.description].every((value) => value.trim())}>저장</button></div>
    </form>
  </Dialog>
}

export function Admin() {
  const { state, update, notify } = useApp()
  const [tab, setTab] = useState('stats')
  const [query, setQuery] = useState('')
  const [editor, setEditor] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const active = activeCafes(state)
  const photos = activePhotos(state)
  const pending = state.reports.filter((report) => report.status === 'pending').length
  const areaCounts = areas.map(({ name }) => ({ name, count: active.filter((cafe) => cafe.area === name).length }))
  const maxAreaCount = Math.max(1, ...areaCounts.map(({ count }) => count))
  const cafeList = state.cafes.filter((cafe) => `${cafe.name} ${cafe.area} ${cafe.neighborhood}`.includes(query.trim()))

  function saveCafe(entry) {
    if (update((current) => ({
      ...current,
      cafes: current.cafes.some((cafe) => cafe.id === entry.id)
        ? current.cafes.map((cafe) => cafe.id === entry.id ? { ...entry, hidden: cafe.hidden, ownerId: cafe.ownerId } : cafe)
        : [entry, ...current.cafes],
    }))) {
      setEditor(null)
      notify('카페 정보를 저장했어요.')
    }
  }

  function changeVisibility(cafe) {
    if (update((current) => ({ ...current, cafes: current.cafes.map((item) => item.id === cafe.id ? { ...item, hidden: !cafe.hidden } : item) }))) {
      setConfirm(null)
      notify(cafe.hidden ? '카페를 다시 공개했어요.' : '카페를 숨겼어요.')
    }
  }

  function resolveReport(report, hide) {
    if (update((current) => ({
      ...current,
      photos: hide ? current.photos.map((photo) => photo.id === report.photoId ? { ...photo, hidden: true } : photo) : current.photos,
      reports: current.reports.map((item) => item.status === 'pending' && (hide ? item.photoId === report.photoId : item.id === report.id)
        ? { ...item, status: hide ? 'hidden' : 'dismissed' } : item),
    }))) {
      setConfirm(null)
      notify(hide ? '신고된 사진을 숨겼어요.' : '사진을 공개한 채로 신고를 종결했어요.')
    }
  }

  return (
    <main className="page-shell inner-page admin-page">
      <Link className="back-link" to="/"><ArrowLeft size={17} /> 서비스로 돌아가기</Link>
      <header className="page-intro">
        <span className="page-icon"><Settings2 size={24} /></span>
        <h1>관리자</h1>
        <p>데모의 카페와 사진 신고를 관리해 보세요.</p>
        <p className="admin-demo-note">데모에서는 상단 메뉴에서 바로 체험할 수 있어요. 실서비스에서는 별도 관리자 주소에서 로그인해요.</p>
      </header>
      <div className="admin-tabs" aria-label="관리 메뉴">
        {tabs.map((item) => <button key={item.id} type="button" aria-pressed={item.id === tab} onClick={() => setTab(item.id)}>{item.label}{item.id === 'reports' && pending > 0 && <span>{pending}</span>}</button>)}
      </div>

      {tab === 'stats' && <>
        <div className="stats-grid">
          {[
            ['공개 카페', active.length, '곳', Coffee, 'cafes'],
            ['공개 사진', photos.length, '장', Image],
            ['공개 댓글', photos.reduce((total, photo) => total + photo.comments.length, 0), '개', BarChart3],
            ['대기 중인 신고', pending, '건', Flag, 'reports'],
          ].map(([label, value, unit, Icon, target]) => <section className="stat" key={label}>
            <span className="stat-icon"><Icon size={23} /></span><h2>{label}</h2><p>{value}<small>{unit}</small></p>
            {target && <button type="button" className="text-button" onClick={() => setTab(target)}>{target === 'cafes' ? '카페 관리' : '신고 관리'}</button>}
          </section>)}
        </div>
        <section className="admin-panel area-breakdown">
          <div className="section-heading"><div><h2>지역별 공개 카페</h2><p>지도에 표시되는 카페를 집계해요.</p></div></div>
          <div className="bar-list">{areaCounts.map(({ name, count }) => (
            <div key={name}><span>{name}</span><span className="bar-track"><span style={{ width: `${100 * count / maxAreaCount}%` }} /></span><strong>{count}곳</strong></div>
          ))}</div>
        </section>
      </>}

      {tab === 'cafes' && <section className="admin-panel">
        <div className="section-heading admin-heading"><div><h2>카페 관리</h2><p>전체 {state.cafes.length}곳 · 숨김 {state.cafes.length - active.length}곳</p></div><button type="button" className="button button-primary" onClick={() => setEditor({ cafe: null })}><Plus size={19} /> 카페 추가</button></div>
        <div className="search admin-search"><Search size={19} /><input aria-label="관리할 카페 검색" placeholder="카페 이름, 동네 검색" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
        {cafeList.length ? <div className="admin-list">{cafeList.map((cafe) => <article key={cafe.id} className="admin-row">
          <CafeThumb cafe={cafe} />
          <div className="admin-row-name"><h3>{cafe.name}</h3><p>{cafe.area} · {cafe.neighborhood}</p></div>
          <span className={`status ${cafe.hidden ? 'status-gray' : 'status-green'}`}>{cafe.hidden ? '숨김' : '공개'}</span>
          <div className="row-actions"><button type="button" className="button button-secondary" onClick={() => setEditor({ cafe })} aria-label={`${cafe.name} 수정`}>수정</button>
            <button type="button" className="button button-secondary" onClick={() => cafe.hidden ? changeVisibility(cafe) : setConfirm({ type: 'cafe', cafe })} aria-label={`${cafe.name} ${cafe.hidden ? '공개' : '숨기기'}`}>{cafe.hidden ? <Eye size={15} /> : <EyeOff size={15} />}{cafe.hidden ? '공개' : '숨기기'}</button></div>
        </article>)}</div> : <Empty title="검색 결과가 없어요" icon={Search} />}
      </section>}

      {tab === 'reports' && <section className="admin-panel">
        <div className="section-heading"><div><h2>신고 관리</h2><p>처리 대기 {pending}건 · 전체 {state.reports.length}건</p></div></div>
        {state.reports.length ? <div className="admin-list">{[...state.reports].sort((left, right) => Number(right.status === 'pending') - Number(left.status === 'pending')).map((report) => {
          const photo = state.photos.find((item) => item.id === report.photoId)
          const cafe = state.cafes.find((item) => item.id === photo?.cafeId)
          return <article key={report.id} className="admin-row report-row">
            {photo && <PhotoImage photo={photo} className="cafe-thumb" />}
            <div className="admin-row-name"><h3>{report.reason}</h3><p>{cafe?.name || '카페 정보 없음'} · {findAccount(report.authorId)?.name} · {dateLabel(report.date)}</p></div>
            <span className={`status ${report.status === 'pending' ? 'status-amber' : 'status-gray'}`}>{({ pending: '처리 대기', hidden: '사진 숨김', dismissed: '신고 종결' })[report.status]}</span>
            {report.status === 'pending' && <div className="row-actions"><button type="button" className="button button-secondary" onClick={() => resolveReport(report, false)}>종결</button><button type="button" className="button button-primary" onClick={() => setConfirm({ type: 'report', report })}><EyeOff size={16} /> 사진 숨기기</button></div>}
          </article>
        })}</div> : <Empty title="접수된 신고가 없어요" icon={Flag} />}
      </section>}

      {editor && <CafeEditor cafe={editor.cafe} onClose={() => setEditor(null)} onSave={saveCafe} />}
      {confirm && <Dialog title={confirm.type === 'cafe' ? '카페를 숨길까요?' : '신고된 사진을 숨길까요?'} onClose={() => setConfirm(null)}>
        <p className="dialog-copy">{confirm.type === 'cafe' ? `${confirm.cafe.name}과 등록된 사진이 지도와 피드에서 숨겨져요. 카페 관리에서 다시 공개할 수 있어요.` : '이 사진이 카페 상세, 피드, 나만의 지도에서 숨겨져요. 이 사진에 접수된 신고도 함께 처리돼요.'}</p>
        <div className="dialog-actions"><button type="button" className="button button-secondary" onClick={() => setConfirm(null)}>취소</button>
          <button type="button" className="button button-primary" onClick={() => confirm.type === 'cafe' ? changeVisibility(confirm.cafe) : resolveReport(confirm.report, true)}>숨기기</button></div>
      </Dialog>}
    </main>
  )
}
