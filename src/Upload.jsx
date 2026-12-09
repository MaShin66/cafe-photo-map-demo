import { useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Camera, Check, ImagePlus, ShieldCheck, X } from 'lucide-react'
import { activeCafes, useApp } from './store'
import { preparePhoto } from './photo'
import { BackLink, Empty } from './ui'

export function Upload() {
  const { state, user, requireUser, notify, update } = useApp()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [cafeId, setCafeId] = useState(params.get('cafe') || '')
  const [caption, setCaption] = useState('')
  const [prepared, setPrepared] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const selection = useRef(0)
  const cafes = activeCafes(state)
  const selectedCafe = cafes.find((cafe) => cafe.id === cafeId)

  async function chooseFile(file) {
    if (!file) return
    const id = ++selection.current
    setPrepared(null)
    setError('')
    setBusy(true)
    try {
      const photo = await preparePhoto(file)
      if (selection.current === id) setPrepared(photo)
    } catch (exception) {
      if (selection.current === id) setError(exception.message || '사진을 처리할 수 없어요.')
    } finally {
      if (selection.current === id) setBusy(false)
    }
  }

  function submit(event) {
    event.preventDefault()
    if (!user || !selectedCafe || !prepared || busy) return
    const entry = {
      id: crypto.randomUUID(), cafeId, authorId: user.id, src: prepared.src, caption: caption.trim(),
      width: prepared.width, height: prepared.height, likeCount: 0, likedBy: [], comments: [],
      date: new Date().toISOString(), hidden: false,
    }
    let cafeIsPublic = false
    const saved = update((current) => {
      cafeIsPublic = current.cafes.some((cafe) => cafe.id === cafeId && !cafe.hidden)
      return cafeIsPublic ? { ...current, photos: [entry, ...current.photos] } : current
    })
    if (!cafeIsPublic) {
      setError('공개 중인 카페를 다시 선택해 주세요.')
      return
    }
    if (!saved) return
    navigate(`/cafe/${cafeId}`)
    notify('사진을 저장했어요. 카페 상세와 나만의 지도에서 볼 수 있어요.')
  }

  return (
    <main className="page-shell inner-page upload-page">
      <BackLink to={selectedCafe ? `/cafe/${cafeId}` : '/'}>{selectedCafe ? selectedCafe.name : '지도 탐색'}</BackLink>
      <header className="page-intro"><span className="page-icon"><Camera size={25} /></span><h1>사진 올리기</h1><p>다녀온 카페에 기억하고 싶은 순간을 남겨 보세요.</p></header>
      {!user ? <Empty title="로그인하고 사진을 남겨보세요" description="데모 계정을 고르면 바로 기록을 시작할 수 있어요." action={<button type="button" className="button button-primary" onClick={() => requireUser()}>데모 로그인</button>} icon={Camera} /> :
        !cafes.length ? <Empty title="사진을 남길 카페가 없어요" action={<Link className="button button-secondary" to="/">지도 탐색</Link>} /> :
        <form className="upload-card" onSubmit={submit}>
          <div className="upload-grid">
            <div>
              <label className="field-label" htmlFor="photo-file">카페 사진</label>
              <div onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); chooseFile(event.dataTransfer.files[0]) }}>
                {prepared ? <div className="upload-preview">
                  <img src={prepared.src} alt="새로 만든 JPEG 미리보기" />
                  <button type="button" className="icon-button" aria-label="선택한 사진 삭제" onClick={() => { setPrepared(null); setError('') }}><X size={20} /></button>
                </div> : <label className="upload-drop" htmlFor="photo-file">
                  <span><ImagePlus size={26} /></span><strong>{busy ? '사진을 변환하는 중…' : '사진 선택'}</strong><small>파일을 끌어오거나 눌러 선택하세요. 최대 32MB</small>
                </label>}
                <input className="sr-only" type="file" id="photo-file" accept="image/*" tabIndex={prepared ? -1 : 0} onChange={(event) => { chooseFile(event.target.files[0]); event.target.value = '' }} />
              </div>
              {prepared && <p className="upload-result"><Check size={17} /> GPS 정보 제거 완료 · {prepared.width} × {prepared.height} · {Math.ceil(prepared.size / 1024)}KB</p>}
              {error && <p className="form-error" role="alert">{error}</p>}
            </div>
            <div className="upload-fields">
              <label className="field"><span>방문한 카페</span><select required value={selectedCafe?.id || ''} onChange={(event) => setCafeId(event.target.value)}><option value="" disabled>카페를 선택해 주세요</option>{cafes.map((cafe) => <option key={cafe.id} value={cafe.id}>{cafe.area} · {cafe.name}</option>)}</select></label>
              <label className="field"><span>사진 이야기 <small>선택</small></span><textarea rows={5} value={caption} maxLength={240} onChange={(event) => setCaption(event.target.value)} placeholder="이 순간을 떠올릴 짧은 문장을 적어 보세요." /><small className="field-count">{caption.length}/240</small></label>
              <aside className="privacy-note"><ShieldCheck size={22} /><div><strong>사진 속 촬영 위치를 지워요</strong><p>브라우저에서 최대 1,280px로 줄여 새 JPEG로 저장해요. 원본의 GPS와 촬영 정보는 저장되지 않아요.</p></div></aside>
            </div>
          </div>
          <div className="upload-actions"><Link className="button button-secondary" to={selectedCafe ? `/cafe/${cafeId}` : '/'}>취소</Link><button type="submit" className="button button-primary" disabled={!prepared || !selectedCafe || busy}><Camera size={17} /> 사진 저장</button></div>
        </form>}
    </main>
  )
}
