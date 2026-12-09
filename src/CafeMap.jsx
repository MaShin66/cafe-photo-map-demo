import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { LocateFixed, Minus, Plus, X } from 'lucide-react'
import L from 'leaflet'
import 'leaflet.markercluster'
import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import { artworkUrl } from './data'

const seoul = L.latLngBounds([37.484, 126.891], [37.597, 127.076])
const mapFrame = [[37.40, 126.76], [37.71, 127.20]]
const pinIcon = L.divIcon({
  className: 'cafe-pin',
  iconSize: [31, 37],
  iconAnchor: [15, 36],
  html: '<svg viewBox="0 0 32 38" aria-hidden="true"><path d="M16 1C8 1 2 7 2 15c0 10 14 21 14 21s14-11 14-21C30 7 24 1 16 1Z" fill="#523a6d" stroke="white" stroke-width="2"/><path d="M10 12h10v4a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4zm10 1h2a2 2 0 0 1 0 4h-2m-10 5h11" fill="none" stroke="white" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
})

function fitSeoul(map) {
  map.fitBounds(seoul, { padding: [20, 35], maxZoom: 12, animate: false })
}

export function CafeMap({ cafes, focus, location, onLocate, label = '카페 지도', detailLink = true }) {
  const container = useRef(null)
  const map = useRef(null)
  const markers = useRef(null)
  const [selected, setSelected] = useState(null)
  const [tiles, setTiles] = useState('loading')
  const selectedCafe = cafes.find((cafe) => cafe.id === selected)

  useEffect(() => {
    const instance = L.map(container.current, {
      zoomControl: false, scrollWheelZoom: false, minZoom: 9, maxZoom: 18,
      attributionControl: false, zoomSnap: 1,
    })
    map.current = instance
    L.control.attribution({ prefix: false }).addTo(instance)
    instance.createPane('sketch').style.zIndex = '190'
    L.imageOverlay(`${import.meta.env.BASE_URL}map-sketch.svg`, mapFrame, { interactive: false, pane: 'sketch' }).addTo(instance)
    const tileLayer = L.tileLayer(import.meta.env.VITE_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> 기여자',
    })
    let tileLoaded = false
    tileLayer.on('loading', () => { tileLoaded = false })
    tileLayer.on('tileload', () => { tileLoaded = true })
    tileLayer.on('load', () => setTiles(tileLoaded ? 'ready' : 'fallback'))
    tileLayer.addTo(instance)
    L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(instance)
    instance.on('click', () => setSelected(null))
    markers.current = L.markerClusterGroup({
      maxClusterRadius: 44,
      showCoverageOnHover: false,
      removeOutsideVisibleBounds: true,
      iconCreateFunction: (cluster) => {
        const count = cluster.getChildCount()
        const size = count >= 10 ? 50 : 43
        return L.divIcon({
          className: 'cluster-pin',
          html: `<span aria-hidden="true">${count}</span>`,
          iconSize: [size, size],
        })
      },
    }).addTo(instance)
    markers.current.on('layeradd', ({ layer }) => {
      if (typeof layer.getChildCount !== 'function') return
      const element = layer.getElement()
      if (!element) return
      element.setAttribute('role', 'button')
      element.setAttribute('aria-label', `카페 ${layer.getChildCount()}곳 확대`)
    })
    fitSeoul(instance)

    let lastWidth = container.current.clientWidth
    const observer = new ResizeObserver(() => {
      const width = container.current.clientWidth
      instance.invalidateSize({ pan: false })
      if ((width < 560) !== (lastWidth < 560) && instance.getZoom() <= 12) fitSeoul(instance)
      lastWidth = width
    })
    observer.observe(container.current)
    return () => {
      observer.disconnect()
      instance.remove()
      map.current = null
    }
  }, [])

  useEffect(() => {
    markers.current.clearLayers()
    const layers = cafes.map((cafe) => L.marker([cafe.lat, cafe.lng], {
      icon: pinIcon, title: cafe.name, alt: cafe.name, keyboard: true,
    }).on('click', () => setSelected(cafe.id)))
    markers.current.addLayers(layers)
  }, [cafes])

  useEffect(() => {
    if (!focus) return
    setSelected(focus.cafeId || null)
    if (!focus.center) fitSeoul(map.current)
    else map.current.setView(focus.center, focus.zoom, { animate: false })
  }, [focus])

  useEffect(() => {
    if (!location) return undefined
    const dot = L.circleMarker(location, {
      color: '#fff', weight: 3, fillColor: '#3476c6', fillOpacity: 1, radius: 8,
    }).addTo(map.current)
    const instance = map.current
    return () => instance.removeLayer(dot)
  }, [location])

  function locate() {
    const noLocation = () => onLocate([37.4981, 127.0276], true)
    if (!navigator.geolocation) {
      noLocation()
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => onLocate([coords.latitude, coords.longitude], false),
      noLocation,
      { timeout: 7000, maximumAge: 30000 },
    )
  }

  return (
    <div className="map-shell">
      <div ref={container} className="map-canvas" aria-label={label} tabIndex={0} />
      <div className="map-count"><span />카페 {cafes.length}곳{tiles === 'fallback' && <small>개략 지도</small>}</div>
      <div className="map-tools">
        <div className="map-zoom">
          <button type="button" aria-label="지도 확대" onClick={() => map.current.zoomIn()}><Plus size={19} /></button>
          <button type="button" aria-label="지도 축소" onClick={() => map.current.zoomOut()}><Minus size={19} /></button>
        </div>
        {onLocate && <button type="button" className="locate" aria-label="내 위치" title="내 위치" onClick={locate}><LocateFixed size={20} /></button>}
      </div>
      {selectedCafe && <div className="map-selection">
        <img src={artworkUrl(selectedCafe.art)} alt="" />
        <div>
          <small>{selectedCafe.area} · {selectedCafe.tag}</small>
          {detailLink ? <Link to={`/cafe/${selectedCafe.id}`}>{selectedCafe.name}</Link> : <strong>{selectedCafe.name}</strong>}
        </div>
        <button type="button" className="icon-button" aria-label="선택 닫기" onClick={() => setSelected(null)}><X size={17} /></button>
      </div>}
    </div>
  )
}
