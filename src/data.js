export const areas = [
  { name: '성수', center: [37.5439, 127.0555] },
  { name: '연남', center: [37.5633, 126.9228] },
  { name: '한남', center: [37.5346, 127.0001] },
  { name: '서촌', center: [37.5807, 126.9706] },
  { name: '망원', center: [37.5565, 126.9036] },
  { name: '을지로', center: [37.5664, 126.9954] },
  { name: '강남', center: [37.4982, 127.0277] },
  { name: '혜화', center: [37.5832, 127.0017] },
]

const collections = [
  [
    ['오후의 결', '햇살 맛집', '성수동2가', '커다란 창으로 오후 빛이 길게 들어오는 로스터리. 묵직한 라테와 구운 디저트를 천천히 즐기기 좋아요.', 'sun'],
    ['고요와 컵', '조용한 공간', '성수동1가', '나지막한 음악과 부드러운 필터 커피가 있는 작은 공간이에요.', 'green'],
    ['모서리 아틀리에', '디저트', '성수동2가', '매일 조금씩 달라지는 구움과자를 내놓는 작업실 같은 카페예요.', 'pastry'],
    ['빛의 선반', '작업하기 좋은', '성수동2가'], ['푸른 잉크', '조용한 공간', '성수동1가'], ['사이의 주전자', '핸드드립', '성수동2가'],
  ],
  [
    ['보랏빛 우편함', '디저트', '연남동', '낮은 창가에 앉아 투박하게 구운 스콘과 차를 즐길 수 있어요.', 'window'],
    ['낮달 찻잔', '조용한 공간', '연남동'], ['잠깐의 계절', '햇살 맛집', '연남동'], ['굽는 서랍', '디저트', '동교동'], ['꽃과 활자', '작업하기 좋은', '동교동'], ['단풍 너머', '핸드드립', '연남동'],
  ],
  [
    ['나무 아래 편지', '햇살 맛집', '한남동', '목재 가구와 잎사귀 그림자가 어우러지는 따뜻한 카페예요.', 'green'],
    ['자정 전의 차', '조용한 공간', '한남동'], ['옥빛 손잡이', '핸드드립', '한남동'], ['얇은 크렘', '디저트', '이태원동'], ['기울어진 오후', '햇살 맛집', '한남동'], ['여백의 등', '작업하기 좋은', '이태원동'],
  ],
  [
    ['밤색 정원', '핸드드립', '통인동', '골목 안쪽에 숨어 있는 작은 정원. 드립 커피를 주문하면 원두 이야기를 들을 수 있어요.', 'still'],
    ['천장의 구름', '조용한 공간', '옥인동'], ['모과의 자국', '디저트', '누하동'], ['볕 든 마루', '햇살 맛집', '누상동'], ['북쪽 책장', '작업하기 좋은', '체부동'], ['가만히 끓인 물', '핸드드립', '통의동'],
  ],
  [
    ['물가의 종이컵', '햇살 맛집', '망원동'], ['화분 옆 자리', '조용한 공간', '망원동'], ['갈색 자전거', '핸드드립', '망원동'], ['고소한 빈칸', '디저트', '망원동'], ['오전의 수첩', '작업하기 좋은', '성산동'], ['살구빛 문턱', '햇살 맛집', '성산동'],
  ],
  [
    ['십이월 유리', '조용한 공간', '을지로3가'], ['다락의 열두 점', '핸드드립', '을지로4가'], ['회색 종달새', '작업하기 좋은', '초동'], ['다시 켠 창', '햇살 맛집', '산림동'], ['반듯한 봉투', '디저트', '주교동'], ['모눈 다방', '조용한 공간', '인현동'],
  ],
  [
    ['유리숲 오후', '햇살 맛집', '역삼동'], ['얕은 찬장', '디저트', '서초동'], ['둥근 저울', '핸드드립', '역삼동'], ['창문 다섯 칸', '작업하기 좋은', '논현동'], ['마른 안개', '조용한 공간', '역삼동'], ['호두색 밤', '디저트', '서초동'],
  ],
  [
    ['마당의 높이', '햇살 맛집', '명륜동'], ['페이지 한 장', '작업하기 좋은', '동숭동'], ['사십오도 찻잔', '핸드드립', '혜화동'], ['무화과 계단', '디저트', '명륜동'], ['소리의 벽', '조용한 공간', '동숭동'], ['나뭇결 일기', '핸드드립', '혜화동'],
  ],
]

const offsets = [[0.0005, 0.001], [0.0057, -0.0052], [-0.0033, 0.008], [0.0001, -0.0088], [0.0031, 0.007], [-0.0056, -0.0034]]
export const artworks = ['sun', 'green', 'pastry', 'window', 'still', 'blue', 'counter']
export const artworkUrl = (art) => `${import.meta.env.BASE_URL}art/${art}.svg`

export const seedCafes = collections.flatMap((group, areaIndex) =>
  group.map(([name, tag, neighborhood, description, art], index) => ({
    id: `c-${areaIndex + 1}-${index + 1}`,
    name, tag, neighborhood,
    area: areas[areaIndex].name,
    lat: areas[areaIndex].center[0] + offsets[index][0],
    lng: areas[areaIndex].center[1] + offsets[index][1],
    description: description || `${neighborhood} 골목에 자리 잡은 작은 카페예요. 커피 한 잔과 함께 잠깐 쉬어 가기 좋아요.`,
    art: art || artworks[(areaIndex * 3 + index) % artworks.length],
    hidden: false,
    ownerId: null,
  })),
)

export const accounts = [
  { id: 'leaf', name: '여행하는 잎', provider: '산책 계정', initial: '잎', color: 'sage' },
  { id: 'film', name: '필름 주머니', provider: '필름 계정', initial: '필', color: 'rose' },
  { id: 'bean', name: '한 줌의 콩', initial: '콩', color: 'sand' },
  { id: 'night', name: '저녁 산책', initial: '저', color: 'lilac' },
]

const seedEntries = [
  ['c-1-1', 'bean', 'sun', '오후 세 시, 창가 쪽이 특히 예뻤어요. 따뜻한 라테 한 잔과 함께 오래 앉아 있다 왔습니다.', 18],
  ['c-2-1', 'film', 'window', '비가 그치기 전에 들른 연남. 창문에 머무는 빛이 좋아서 한 장 남겼어요.', 12],
  ['c-3-1', 'leaf', 'green', '햇빛이 잎사귀 사이로 들어오는 자리. 가볍게 읽을 책 한 권 챙겨 오기 좋아요.', 9],
  ['c-4-1', 'night', 'still', '통인동 골목에서 발견한 작은 뜰. 고소한 원두 향이 오래 기억에 남아요.', 14],
  ['c-1-3', 'film', 'pastry', '갓 구운 페이스트리가 남아 있던 날. 바삭한 소리까지 사진에 담고 싶었어요.', 24],
  ['c-1-2', 'night', 'green', '커피를 내리는 소리와 잔을 놓는 소리만 들리는 오후.', 6],
  ['c-1-1', 'night', 'counter', '문 닫기 전에 마신 마지막 커피.', 8],
  ['c-5-1', 'leaf', 'blue', '한강을 걷고 돌아오는 길에 잠깐 쉬어 갔어요.', 5],
  ['c-6-4', 'bean', 'window', '골목의 저녁빛을 담았습니다.', 3],
  ['c-7-1', 'film', 'sun', '일찍 도착한 날의 창가 자리.', 11],
  ['c-8-4', 'bean', 'pastry', '오늘의 간식은 따뜻한 구움과자!', 7],
  ['c-1-1', 'leaf', 'still', '첫 모금 전에 한 장.', 4],
]

export function freshState() {
  const photos = seedEntries.map(([cafeId, authorId, art, caption, likeCount], index) => ({
    id: `p-${index + 1}`, cafeId, authorId, art, caption, likeCount,
    likedBy: [],
    comments: index === 0 ? [{ id: 'comment-1', authorId: 'night', text: '창가에 드는 빛이 참 따뜻해 보여요.', date: '2026-12-08T10:00:00+09:00' }] : [],
    date: `2026-12-${index < 6 ? '08' : '07'}T${String(18 - index).padStart(2, '0')}:00:00+09:00`,
    hidden: false,
  }))
  return {
    cafes: seedCafes.map((cafe) => ({ ...cafe })),
    photos,
    reports: [{ id: 'r-1', photoId: 'p-9', authorId: 'night', reason: '장소 정보가 달라요', date: '2026-12-08T10:20:00+09:00', status: 'pending' }],
    userId: null,
  }
}
