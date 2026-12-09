import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Camera, Coffee, Crosshair, Images, MapPin, Search, X } from 'lucide-react'
import { CafeMap } from './CafeMap'
import { areas, artworkUrl } from './data'
import { activeCafes, activePhotos, useApp } from './store'
import { CafeThumb, Empty } from './ui'

function distanceSquared(cafe, point) {
  return (cafe.lat - point[0]) ** 2 + ((cafe.lng - point[1]) * Math.cos(point[0] * Math.PI / 180)) ** 2
}

export function Explore() {
  const { state, notify } = useApp()
  const [area, setArea] = useState('')
  const [query, setQuery] = useState('')
  const [focus, setFocus] = useState(null)
  const [location, setLocation] = useState(null)
  const [nearby, setNearby] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const visibleCafes = useMemo(() => activeCafes(state), [state.cafes])
  const photos = useMemo(() => activePhotos(state), [state.cafes, state.photos])
  const counts = useMemo(() => {
    const result = new Map()
    for (const photo of photos) result.set(photo.cafeId, (result.get(photo.cafeId) || 0) + 1)
    return result
  }, [photos])

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase()
    const matches = visibleCafes.filter((cafe) =>
      (!area || cafe.area === area) && `${cafe.name} ${cafe.area} ${cafe.neighborhood} ${cafe.tag}`.toLowerCase().includes(text))
    if (nearby && location) return matches.sort((left, right) => distanceSquared(left, location) - distanceSquared(right, location))
    return matches.sort((left, right) => (counts.get(right.id) || 0) - (counts.get(left.id) || 0))
  }, [area, counts, location, nearby, query, visibleCafes])

  function changeArea(nextArea) {
    setArea(nextArea?.name || '')
    setNearby(false)
    setExpanded(false)
    setFocus(nextArea ? { center: nextArea.center, zoom: 14 } : {})
  }

  function changeQuery(value) {
    setQuery(value)
    setExpanded(false)
  }

  function search(event) {
    event.preventDefault()
    if (filtered.length === 1) showOnMap(filtered[0])
    else if (filtered.length > 1 && query.trim()) {
      const centers = new Set(filtered.map((cafe) => cafe.area))
      const region = centers.size === 1 && areas.find((item) => item.name === filtered[0].area)
      setFocus(region ? { center: region.center, zoom: 14 } : {})
    }
  }

  function showOnMap(cafe) {
    setFocus({ center: [cafe.lat, cafe.lng], zoom: 16, cafeId: cafe.id })
  }

  function locate(position, fallback) {
    setArea('')
    setQuery('')
    setExpanded(false)
    setNearby(true)
    setLocation(position)
    setFocus({ center: position, zoom: 14 })
    notify(fallback ? '위치를 확인할 수 없어 강남역 주변을 보여드려요.' : '내 위치와 가까운 순서로 카페를 보여드려요.')
  }

  const listCount = expanded ? filtered.length : 4

  return (
    <main className="page-shell explore-page">
      <section className="hero">
        <div className="hero-image" style={{ backgroundImage: `url(${artworkUrl('hero')})` }} />
        <div className="hero-content">
          <span className="hero-kicker"><Coffee size={16} /> 서울 카페 사진 지도</span>
          <h1>좋았던 한 잔을,<br />지도에 남겨요.</h1>
          <p>서울의 작은 카페를 찾고, 한 잔의 순간을 사진으로 기록해요.</p>
        </div>
      </section>

      <section className="explorer" aria-labelledby="explore-title">
        <div className="section-heading explore-heading">
          <div><h2 id="explore-title">서울 카페 지도</h2><p>동네를 고르거나 지도에서 새로운 카페를 찾아보세요.</p></div>
          <form className="search" role="search" onSubmit={search}>
            <button type="submit" aria-label="카페 검색"><Search size={19} /></button>
            <input aria-label="카페 이름, 동네 검색" placeholder="카페 이름, 동네 검색" value={query} onChange={(event) => changeQuery(event.target.value)} />
            {query && <button type="button" aria-label="검색어 지우기" onClick={() => changeQuery('')}><X size={17} /></button>}
          </form>
        </div>
        <div className="area-filters" aria-label="동네 선택">
          <button type="button" aria-pressed={!area && !nearby} onClick={() => changeArea(null)}><MapPin size={15} /> 서울 전체</button>
          {areas.map((region) => <button type="button" key={region.name} aria-pressed={area === region.name} onClick={() => changeArea(region)}>{region.name}</button>)}
        </div>
        <div className="explore-grid">
          <CafeMap cafes={filtered} focus={focus} location={location} onLocate={locate} />
          <aside className="map-sidebar" aria-label="카페 목록">
            <header className="sidebar-heading">
              <div>
                <h3>{query.trim() ? '검색 결과' : nearby ? '가까운 카페' : area ? `${area}의 카페` : '카페 둘러보기'}</h3>
                <p>{query.trim() || area || nearby ? `카페 ${filtered.length}곳` : '사진이 쌓인 카페를 먼저 보여드려요.'}</p>
              </div>
              <span className="sidebar-icon"><Coffee size={21} strokeWidth={1.7} /></span>
            </header>
            {filtered.length ? <>
              <div className={`sidebar-list${expanded ? ' sidebar-expanded' : ''}`}>
                {filtered.slice(0, listCount).map((cafe) => <article key={cafe.id} className="sidebar-card">
                  <Link className="sidebar-card-link" to={`/cafe/${cafe.id}`}>
                    <CafeThumb cafe={cafe} />
                    <div className="sidebar-card-text">
                      <h4>{cafe.name}</h4>
                      <p>{cafe.area} · {cafe.tag}</p>
                      <span><Images size={13} /> {counts.get(cafe.id) || 0}</span>
                    </div>
                  </Link>
                  <button type="button" className="icon-button sidebar-focus" onClick={() => showOnMap(cafe)} aria-label={`${cafe.name} 지도에서 보기`} title="지도에서 보기"><Crosshair size={18} /></button>
                </article>)}
              </div>
              {filtered.length > 4 && <button type="button" className="button button-secondary sidebar-more" onClick={() => setExpanded(!expanded)}>{expanded ? '목록 접기' : `카페 ${filtered.length}곳 모두 보기`}</button>}
            </> : <Empty title="찾는 카페가 없어요" description="검색어를 바꾸거나 다른 동네를 살펴보세요." icon={Search} />}
          </aside>
        </div>
      </section>

      <section className="recent" aria-labelledby="recent-title">
        <div className="section-heading">
          <div><h2 id="recent-title">최근에 담긴 순간</h2><p>다른 사람이 남긴 서울의 카페 풍경을 만나보세요.</p></div>
          <Link className="button button-secondary" to="/feed"><Camera size={17} /> 사진 피드</Link>
        </div>
        {photos.length ? <div className="recent-grid">
          {photos.slice(0, 3).map((photo) => {
            const cafe = visibleCafes.find((item) => item.id === photo.cafeId)
            return <Link key={photo.id} className="recent-card" to={`/feed?photo=${photo.id}`}>
              <img src={photo.src || artworkUrl(photo.art)} alt={photo.src ? '카페 방문 사진' : '카페 데모 일러스트'} loading="lazy" />
              <div><span><MapPin size={14} /> {cafe.area}</span><h3>{cafe.name}</h3></div>
            </Link>
          })}
        </div> : <Empty title="공개된 사진이 없어요" />}
      </section>
    </main>
  )
}
