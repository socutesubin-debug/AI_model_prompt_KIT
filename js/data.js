/*
 * AI Model Prompt KIT: 데이터 파일
 * ------------------------------------------------------------
 * 선택지를 추가·수정하려면 이 파일만 고치면 된다.
 *  - en      : 프롬프트에 들어갈 영어 문구
 *  - ko      : 화면에 보이는 한국어 이름
 *  - def     : true면 기본 선택(⭐ 기본값)
 *  - golden  : 실험 로그에서 🏆 Golden으로 채택된 키워드면 "EXP-ID"를 적는다 → 화면에서 ⭐ 표시 + 위로 정렬
 *  - tags    : 충돌 규칙(CONFLICTS)에서 쓰는 태그
 * 기준 문서: PROMPT_KIT.md / SKILL.md v1.1.0
 */

const KIT_VERSION = "SKILL v1.1.0";

/* ------------------------------------------------------------
 * 모델 프리셋
 * identity 는 SKILL.md 의 LOCKED_IDENTITY 를 문구 그대로 넣는다 (요약·변형 금지).
 * outfit 은 identity 안에 들어 있는 의상 문구. Step 3에서 의상을 바꿀 때 이 부분만 교체한다.
 * ------------------------------------------------------------ */
const BUILTIN_PRESETS = [
  {
    id: "master-v1",
    name: "Master v1 (LOCKED_IDENTITY)",
    note: "Step 1 확정 마스터 · 20대 초반 동아시아 여성 하이패션 모델",
    gender: "female",
    outfit: "a black scoop-neck tank top",
    identity:
      "a high-fashion female model in her early 20s of East Asian descent, sharp high cheekbones with " +
      "subtly hollowed cheeks, a defined angular jawline, long sharp almond-shaped dark brown eyes, " +
      "thin high-arched eyebrows, full natural lips, a long elegant neck, dark hair pulled into a low bun " +
      "with loose baby hairs and face-framing wisps, wearing a black scoop-neck tank top, " +
      "direct frontal gaze with a calm, neutral casting-call expression",
    builtin: true,
  },
];

/* ------------------------------------------------------------
 * Step 정의: 단계마다 보이는 카테고리와 Higgsfield 기본 설정이 다르다.
 * ------------------------------------------------------------ */
const STEPS = {
  1: {
    name: "Step 1 · 마스터 페르소나",
    short: "마스터",
    desc: "새 모델의 얼굴을 처음 만든다. 결과가 마음에 들면 '모델 프리셋으로 저장'으로 얼굴을 고정한다.",
    usesPreset: false,
    categories: ["s1_comp", "gender", "modelType", "age", "ethnicity", "mood", "face", "eyes", "brows", "lips", "skinTone", "skinExtra", "hair", "outfit1", "makeup", "background", "lighting", "color"],
    ratio: "3:4",
    ratios: ["3:4", "4:5", "1:1", "2:3"],
    reference: "없음 (마스터 생성 단계)",
    seed: "고정 후 미세 수정: 마음에 드는 결과의 시드를 고정하고 한 번에 한 카테고리만 바꾼다",
    model: "Higgsfield Seedream",
    logStep: "1 마스터",
  },
  2: {
    name: "Step 2 · 다각도 캐릭터 시트",
    short: "시트",
    desc: "확정 모델(프리셋)의 얼굴을 고정하고 정면/측면/후면 + 표정 시트를 만든다.",
    usesPreset: true,
    categories: ["s2_layout", "s2_expr", "background", "s2_light"],
    ratio: "16:9",
    ratios: ["16:9", "3:2", "4:3"],
    reference: "Step 1 마스터 이미지 → 캐릭터 레퍼런스 슬롯 (필수)",
    seed: "Step 1 시드 재사용 권장",
    model: "Higgsfield Seedream",
    logStep: "2 시트",
  },
  3: {
    name: "Step 3 · 화보 연출",
    short: "화보",
    desc: "얼굴은 프리셋 그대로, 구도·의상·로케이션·조명만 바꿔 에디토리얼 컷을 만든다.",
    usesPreset: true,
    categories: ["s3_comp", "s3_pose", "outfit3", "makeup3", "location", "lighting", "color"],
    ratio: "4:5",
    ratios: ["4:5", "9:16", "3:4", "2:3", "16:9"],
    reference: "Step 1 마스터 + Step 2 시트 동시 첨부",
    seed: "컨셉마다 새 시드, 좋은 컷의 시드는 로그에 기록",
    model: "Higgsfield Seedream",
    logStep: "3 화보",
  },
  4: {
    name: "Step 4 · 영상화",
    short: "영상",
    desc: "채택한 화보 컷을 시작 프레임으로 넣고 미세 모션 + 카메라 무빙을 붙인다.",
    usesPreset: true,
    categories: ["motion", "camera", "atmos"],
    ratio: "원본 컷 비율 유지",
    ratios: ["원본 컷 비율 유지", "9:16", "16:9", "4:5", "1:1"],
    reference: "Step 3 채택 컷 → 시작 프레임(Image-to-Video)",
    seed: "같은 컷으로 2~3회 생성 후 얼굴 변형 없는 것 채택",
    model: "Higgsfield Image-to-Video",
    logStep: "4 영상",
    durations: ["3초", "5초", "8초", "10초"],
  },
};

/* ------------------------------------------------------------
 * 카테고리 · 선택지
 * type: "single" (하나만) | "multi" (여러 개)
 * custom: true 면 직접 입력 칸을 보여준다
 * ------------------------------------------------------------ */
const CATEGORIES = {
  /* ---------- Step 1 ---------- */
  s1_comp: {
    label: "1. 구도 / 장르", type: "single", options: [
      { id: "cast", ko: "캐스팅 정면 포트레이트", en: "Raw casting-call portrait, head-and-shoulders, front-facing", def: true },
      { id: "digitals", ko: "폴라로이드 모델 디지털", en: "Polaroid-style model digitals (agency test shot), head-and-shoulders, front-facing" },
      { id: "beauty", ko: "뷰티 클로즈업", en: "Tight beauty close-up portrait, front-facing", tags: ["closeup"] },
    ],
  },
  gender: {
    label: "2-1. 성별", type: "single", options: [
      { id: "female", ko: "여성", en: "female", def: true },
      { id: "male", ko: "남성", en: "male" },
      { id: "andro", ko: "앤드로지너스", en: "androgynous" },
    ],
  },
  modelType: {
    label: "2-2. 모델 타입", type: "single", options: [
      { id: "high", ko: "하이패션 모델", en: "high-fashion", def: true, tags: ["highfashion"] },
      { id: "runway", ko: "런웨이 모델", en: "editorial runway" },
      { id: "commercial", ko: "커머셜 모델", en: "commercial", tags: ["commercial"] },
      { id: "beautyModel", ko: "뷰티 모델", en: "beauty campaign" },
    ],
  },
  age: {
    label: "2-3. 연령", type: "single", options: [
      { id: "early20", ko: "20대 초반", en: "early 20s", def: true },
      { id: "mid20", ko: "20대 중반", en: "mid 20s" },
      { id: "late20", ko: "20대 후반", en: "late 20s" },
      { id: "30s", ko: "30대", en: "early 30s" },
      { id: "40s", ko: "40대", en: "40s", tags: ["mature"] },
    ],
  },
  ethnicity: {
    label: "2-4. 인종 / 출신", type: "single", options: [
      { id: "ea", ko: "동아시아", en: "East Asian descent", def: true },
      { id: "kr", ko: "한국", en: "Korean descent" },
      { id: "sea", ko: "동남아시아", en: "Southeast Asian descent" },
      { id: "sa", ko: "남아시아", en: "South Asian descent" },
      { id: "afr", ko: "아프리카계", en: "Black African descent" },
      { id: "lat", ko: "라틴계", en: "Latin American descent" },
      { id: "me", ko: "중동계", en: "Middle Eastern descent" },
      { id: "neu", ko: "북유럽계", en: "Northern European descent" },
      { id: "seu", ko: "남유럽계", en: "Southern European descent" },
      { id: "mixed", ko: "동아시아·유럽 혼혈", en: "mixed East Asian and European heritage" },
    ],
  },
  mood: {
    label: "2-5. 무드 / 시선", type: "single", options: [
      { id: "neutral", ko: "중립 캐스팅 무드 + 정면 응시", en: "direct frontal gaze with a calm, neutral casting-call expression", def: true },
      { id: "aloof", ko: "무심하고 쿨한", en: "direct frontal gaze with an aloof, cool expression" },
      { id: "intense", ko: "조용히 강렬한", en: "direct frontal gaze with a quietly intense expression" },
      { id: "melan", ko: "부드러운 멜랑콜리", en: "slightly lowered gaze with a soft melancholic expression" },
    ],
  },
  face: {
    label: "3. 얼굴 골격", type: "multi", custom: true, options: [
      { id: "cheek", ko: "날카로운 광대 + 파인 볼", en: "sharp high cheekbones with subtly hollowed cheeks", def: true },
      { id: "jaw", ko: "각진 턱선", en: "a defined angular jawline", def: true, tags: ["angular"] },
      { id: "softjaw", ko: "부드러운 턱선", en: "a soft rounded jawline", tags: ["softjaw"] },
      { id: "nose", ko: "곧고 좁은 콧대", en: "a straight narrow nose bridge" },
      { id: "forehead", ko: "넓은 이마", en: "a high forehead" },
      { id: "neck", ko: "긴 목", en: "a long elegant neck", def: true },
    ],
  },
  eyes: {
    label: "3-1. 눈", type: "single", options: [
      { id: "almond", ko: "길고 날카로운 아몬드형 다크 브라운", en: "long sharp almond-shaped dark brown eyes", def: true },
      { id: "monolid", ko: "무쌍 홑꺼풀", en: "monolid dark brown eyes" },
      { id: "hooded", ko: "속쌍 (후디드)", en: "hooded dark brown eyes" },
      { id: "round", ko: "둥글고 큰 눈", en: "large round dark eyes" },
      { id: "light", ko: "밝은 헤이즐", en: "light hazel eyes" },
    ],
  },
  brows: {
    label: "3-2. 눈썹", type: "single", options: [
      { id: "thinArch", ko: "얇고 높은 아치", en: "thin high-arched eyebrows", def: true },
      { id: "straight", ko: "일자 눈썹", en: "straight natural eyebrows" },
      { id: "bold", ko: "짙고 두꺼운", en: "bold thick brushed-up eyebrows" },
      { id: "bleached", ko: "탈색 눈썹", en: "bleached barely-there eyebrows", tags: ["editorialHeavy"] },
    ],
  },
  lips: {
    label: "3-3. 입술", type: "single", options: [
      { id: "full", ko: "도톰한 자연 입술", en: "full natural lips", def: true },
      { id: "thin", ko: "얇은 입술", en: "thin defined lips" },
      { id: "bow", ko: "또렷한 큐피드 보우", en: "lips with a pronounced cupid's bow" },
    ],
  },
  skinTone: {
    label: "3-4. 피부톤", type: "single", options: [
      { id: "none", ko: "지정 안 함 (인종 기본)", en: "", def: true },
      { id: "fair", ko: "밝은 쿨톤", en: "fair cool-toned skin" },
      { id: "light", ko: "라이트 웜톤", en: "light warm-toned skin" },
      { id: "olive", ko: "올리브", en: "olive skin" },
      { id: "tan", ko: "탠", en: "sun-tanned golden skin" },
      { id: "deep", ko: "딥", en: "deep brown skin" },
    ],
  },
  skinExtra: {
    label: "4. 피부 질감 추가 (🔒 기본 8종은 항상 포함)", type: "multi", options: [
      { id: "undereye", ko: "옅은 다크서클", en: "faint under-eye shadows" },
      { id: "drylip", ko: "약간 건조한 입술", en: "slightly dry lip texture" },
      { id: "mole", ko: "왼쪽 볼 작은 점", en: "a small mole on the left cheek" },
      { id: "matte", ko: "매트한 T존 (번들거림 방지)", en: "a matte T-zone", tags: ["matte"] },
      { id: "smoothSkin", ko: "⚠️ 매끈한 피부", en: "smooth skin", tags: ["smooth"] },
    ],
  },
  hair: {
    label: "5. 헤어", type: "single", custom: true, options: [
      { id: "bun", ko: "로우 번 + 잔머리", en: "dark hair pulled into a low bun with loose baby hairs and face-framing wisps", def: true },
      { id: "slick", ko: "젖은 슬릭백", en: "dark hair slicked back with a wet-look finish" },
      { id: "long", ko: "긴 생머리", en: "long straight dark hair falling past the shoulders" },
      { id: "bob", ko: "턱선 단발", en: "a blunt jaw-length dark bob" },
      { id: "pixie", ko: "픽시컷", en: "a cropped dark pixie cut" },
      { id: "buzz", ko: "버즈컷", en: "a short dark buzz cut" },
      { id: "wavy", ko: "자연 웨이브", en: "shoulder-length dark hair with loose natural waves" },
    ],
  },
  outfit1: {
    label: "5-1. 의상 (캐스팅)", type: "single", custom: true, options: [
      { id: "tank", ko: "블랙 스쿱넥 탱크톱", en: "a black scoop-neck tank top", def: true },
      { id: "whiteTee", ko: "화이트 티셔츠", en: "a plain white crew-neck T-shirt" },
      { id: "greyTank", ko: "그레이 탱크톱", en: "a heather-grey tank top" },
      { id: "blackTee", ko: "블랙 티셔츠", en: "a plain black crew-neck T-shirt" },
    ],
  },
  makeup: {
    label: "5-2. 메이크업", type: "single", options: [
      { id: "nomake", ko: "노메이크업 메이크업", en: "no-makeup makeup with bare skin and groomed brows", def: true, tags: ["bare"] },
      { id: "liner", ko: "번진 다크 라이너", en: "smudged dark eyeliner on otherwise bare skin" },
      { id: "redlip", ko: "레드 립 포인트", en: "a matte red lip on otherwise bare skin" },
      { id: "glam", ko: "⚠️ 풀 글램 메이크업", en: "full glam makeup with contour and highlighter", tags: ["glam"] },
    ],
  },
  background: {
    label: "6. 배경", type: "single", options: [
      { id: "grey", ko: "라이트 그레이 심리스", en: "plain light-grey seamless studio backdrop", def: true, tags: ["studio"] },
      { id: "white", ko: "화이트 심리스", en: "plain white seamless studio backdrop", tags: ["studio"] },
      { id: "black", ko: "블랙 심리스", en: "plain black seamless studio backdrop", tags: ["studio"] },
      { id: "beige", ko: "웜 베이지 페이퍼", en: "warm beige paper backdrop", tags: ["studio"] },
    ],
  },
  lighting: {
    label: "6-1. 조명", type: "single", options: [
      { id: "dir", ko: "좌측 방향광 + 약한 필", en: "directional studio lighting from camera left with soft fill", def: true, tags: ["studioLight"] },
      { id: "hard", ko: "단일 하드 키라이트 (하이콘트라스트)", en: "a single hard key light with deep shadows", tags: ["studioLight"] },
      { id: "window", ko: "북향 창문광", en: "soft north-facing window light" },
      { id: "sun", ko: "늦은 오후 하드 햇빛", en: "hard late-afternoon sunlight with long shadows", tags: ["outdoorLight"] },
      { id: "flash", ko: "온카메라 플래시 (90s)", en: "on-camera flash, slightly overexposed, 90s editorial feel" },
      { id: "flat", ko: "⚠️ 플랫 조명", en: "flat even lighting", tags: ["flat"] },
    ],
  },
  color: {
    label: "7. 색감", type: "single", options: [
      { id: "true", ko: "실제 색감", en: "true-to-life color", def: true },
      { id: "edit", ko: "에디토리얼 그레이딩", en: "editorial color grading" },
      { id: "muted", ko: "뮤트 필름톤", en: "muted film-stock colors" },
      { id: "bw", ko: "흑백", en: "black-and-white film" },
      { id: "hdr", ko: "⚠️ 8K 초선명 HDR", en: "ultra sharp 8K HDR", tags: ["hdr"] },
    ],
  },

  /* ---------- Step 2 ---------- */
  s2_layout: {
    label: "1. 시트 구성", type: "single", options: [
      { id: "full", ko: "5각도 + 표정 3종", en: "front view, three-quarter left, three-quarter right, full left profile, back view of the head", def: true },
      { id: "turn", ko: "턴어라운드 4각도", en: "front view, three-quarter left, full left profile, back view of the head" },
      { id: "head3", ko: "얼굴 3각도 클로즈업", en: "close-up front view, three-quarter left and full left profile of the head" },
    ],
  },
  s2_expr: {
    label: "2. 표정 줄", type: "multi", options: [
      { id: "neutral", ko: "중립", en: "neutral", def: true },
      { id: "smirk", ko: "살짝 비웃는", en: "slight smirk", def: true },
      { id: "down", ko: "아래 보기", en: "looking down", def: true },
      { id: "laugh", ko: "작게 웃음", en: "small closed-mouth laugh" },
      { id: "side", ko: "옆으로 흘겨보기", en: "side glance" },
    ],
  },
  s2_light: {
    label: "3. 조명", type: "single", options: [
      { id: "even", ko: "균일한 방향광", en: "even directional studio lighting", def: true },
      { id: "soft", ko: "소프트박스 정면광", en: "soft frontal softbox lighting" },
    ],
  },

  /* ---------- Step 3 ---------- */
  s3_comp: {
    label: "1. 구도", type: "single", options: [
      { id: "tq", ko: "3/4 기장", en: "three-quarter length", def: true },
      { id: "fb", ko: "전신", en: "full-body" },
      { id: "close", ko: "타이트 클로즈업", en: "tight beauty close-up", tags: ["closeup"] },
      { id: "waist", ko: "허리 위 미디엄", en: "waist-up medium shot" },
      { id: "candid", ko: "캔디드 스트릿 스냅", en: "candid off-duty street snap, full-body", tags: ["outdoorComp"] },
    ],
  },
  s3_pose: {
    label: "1-1. 포즈", type: "single", custom: true, options: [
      { id: "lean", ko: "벽에 기대기", en: "leaning against a wall" },
      { id: "sit", ko: "의자에 비스듬히 앉기", en: "sitting sideways on a chair" },
      { id: "walk", ko: "걷는 중", en: "mid-stride walking toward camera" },
      { id: "hand", ko: "손으로 턱 괴기", en: "one hand resting under the chin" },
      { id: "still", ko: "가만히 서서 정면", en: "standing still, facing the camera", def: true },
    ],
  },
  outfit3: {
    label: "2. 의상 (얼굴은 그대로, 의상만 교체)", type: "single", custom: true, options: [
      { id: "keep", ko: "프리셋 의상 유지", en: "", def: true },
      { id: "blazer", ko: "오버사이즈 차콜 울 블레이저", en: "an oversized charcoal wool blazer" },
      { id: "sheer", ko: "시어 블랙 니트", en: "a sheer black knit top" },
      { id: "shirt", ko: "화이트 남성 셔츠 (카라 오픈)", en: "a white men's shirt with an unbuttoned collar" },
      { id: "leather", ko: "블랙 레더 트렌치", en: "a long black leather trench coat" },
      { id: "slip", ko: "실크 슬립 드레스", en: "a champagne silk slip dress" },
      { id: "denim", ko: "로우 데님 셋업", en: "a raw indigo denim jacket and jeans" },
    ],
  },
  makeup3: {
    label: "2-1. 메이크업", type: "single", options: [
      { id: "keep", ko: "노메이크업 유지", en: "", def: true, tags: ["bare"] },
      { id: "liner", ko: "번진 다크 라이너", en: "smudged dark eyeliner" },
      { id: "redlip", ko: "레드 립 포인트", en: "a matte red lip" },
      { id: "glam", ko: "⚠️ 풀 글램 메이크업", en: "full glam makeup with contour and highlighter", tags: ["glam"] },
    ],
  },
  location: {
    label: "3. 로케이션", type: "single", custom: true, options: [
      { id: "studioGrey", ko: "그레이 심리스 스튜디오", en: "a plain light-grey seamless studio backdrop", def: true, tags: ["studio"] },
      { id: "concrete", ko: "노출 콘크리트 벽", en: "a raw concrete wall", tags: ["outdoor"] },
      { id: "rooftop", ko: "서울 옥상", en: "a Seoul rooftop at dusk with the city skyline behind", tags: ["outdoor"] },
      { id: "street", ko: "골목 스트릿", en: "a narrow back street with parked scooters", tags: ["outdoor"] },
      { id: "hotel", ko: "빈티지 호텔 방", en: "a dim vintage hotel room with heavy curtains" },
      { id: "beach", ko: "겨울 바다", en: "an empty winter beach under an overcast sky", tags: ["outdoor"] },
      { id: "field", ko: "억새밭", en: "a field of tall silver grass", tags: ["outdoor"] },
    ],
  },

  /* ---------- Step 4 ---------- */
  motion: {
    label: "1. 미세 모션 (한 클립 = 1~2개 권장)", type: "multi", options: [
      { id: "blink", ko: "느린 눈 깜빡임", en: "a slow blink", def: true },
      { id: "breath", ko: "잔잔한 호흡", en: "gentle breathing", def: true },
      { id: "hairwind", ko: "잔머리가 바람에", en: "a few loose baby hairs moving in a light breeze" },
      { id: "turn", ko: "고개를 카메라 쪽으로 돌림", en: "head turns slightly toward camera then holds" },
      { id: "glance", ko: "시선을 내렸다 올림", en: "eyes drift down then back up to the lens" },
      { id: "handhair", ko: "손으로 머리 넘기기", en: "one hand slowly tucks hair behind the ear", tags: ["bigMotion"] },
      { id: "walkm", ko: "카메라 쪽으로 걷기", en: "walks slowly toward camera", tags: ["bigMotion"] },
    ],
  },
  camera: {
    label: "2. 카메라 무빙", type: "single", options: [
      { id: "push", ko: "느린 푸시인 + 핸드헬드 미세 흔들림", en: "slow push-in with subtle handheld micro-shake", def: true },
      { id: "static", ko: "고정 (삼각대)", en: "locked-off static camera" },
      { id: "orbit", ko: "느린 반원 오빗", en: "slow half-orbit around the subject", tags: ["bigCam"] },
      { id: "pull", ko: "느린 풀아웃", en: "slow pull-out revealing the scene" },
      { id: "dolly", ko: "옆으로 트래킹", en: "slow lateral tracking shot" },
    ],
  },
  atmos: {
    label: "3. 분위기 요소", type: "multi", options: [
      { id: "fabric", ko: "옷자락 흔들림", en: "fabric moving softly" },
      { id: "light", ko: "빛이 천천히 이동", en: "light shifting slowly across the face" },
      { id: "dust", ko: "공기 중 먼지 입자", en: "dust particles drifting in the light" },
      { id: "none", ko: "없음", en: "", def: true },
    ],
  },
};

/* 🔒 리얼리즘 필수 블록 (PROMPT_KIT 4번, 7번) */
const LOCKED = {
  skin: "visible pores, scattered natural freckles, subtle blemishes, fine vellus hair and a soft specular skin sheen",
  asym: "subtle natural facial asymmetry with uneven eyebrow arches and relaxed unsmiling lips",
  camera: "Shot on 85mm lens at f/2.8, subtle 35mm film grain",
  negative: "Unretouched skin with no airbrushing or beauty-filter smoothing, no plastic or waxy texture, no exaggerated symmetry, no CGI or 3D-render look.",
  neg2: "No change of identity between panels, no airbrushing or plastic skin, no CGI look, no text labels.",
  neg3: "Same face as the reference, unretouched skin with no beauty-filter smoothing, no plastic texture, no CGI look.",
  neg4: "Keep the exact same face and skin texture throughout, no morphing, no face distortion, no beauty smoothing.",
};

/* 리얼리즘 4대 원칙 점검용 키워드 */
const REALISM = [
  { n: "①", name: "피부 질감", must: ["visible pores", "freckles", "blemishes", "vellus hair", "specular skin sheen"] },
  { n: "②", name: "자연스러운 비대칭", must: ["asymmetry", "uneven eyebrow", "unsmiling"], skip: { 2: ["unsmiling"] } }, // 시트는 표정 줄이 따로 있음
  { n: "③", name: "광학/조명 물리", must: ["85mm", "f/2.8", "film grain"] },
  { n: "④", name: "통합 네거티브", must: ["no cgi"] },
];

/* 본문 노출 금지어 (no ~ / without ~ 구문 밖에서 나오면 경고) */
const FORBIDDEN = ["poreless", "airbrushed", "flawless", "porcelain", "smooth skin", "beauty filter", "perfect symmetry", "big smile", "doll-like", "8k", "hdr", "ultra sharp", "beautiful", "perfect"];
/* 실존 인물 모사 의심 표현 */
const LOOKALIKE = ["looks like", "resembling", "resembles", "lookalike", "닮은", "같은 얼굴"];

/* ------------------------------------------------------------
 * 충돌 규칙: 함께 선택되면 경고를 띄운다.
 * when: 태그 또는 "카테고리.옵션id" 목록. 모두 선택되어 있으면 발동.
 * level: "warn"(주의) | "error"(리얼리즘 위반)
 * ------------------------------------------------------------ */
const CONFLICTS = [
  { when: ["smooth"], level: "error", msg: "'매끈한 피부'는 🔒 모공·주근깨 키워드와 정면으로 충돌하고, Seedream에서 플라스틱 질감을 유도합니다. 해제를 권장해요." },
  { when: ["hdr"], level: "error", msg: "'8K 초선명 HDR'은 과선명·AI 티를 유도합니다(원칙 ③ 위반). 필름 그레인과도 충돌해요." },
  { when: ["flat"], level: "error", msg: "'플랫 조명'은 원칙 ③(방향성 있는 광원)과 충돌합니다." },
  { when: ["glam", "bare"], level: "warn", msg: "풀 글램과 노메이크업을 함께 고를 수 없어요." },
  { when: ["glam"], level: "warn", msg: "풀 글램 메이크업은 피부 질감 키워드를 덮어 모공이 사라지기 쉬워요. 결과에서 피부를 꼭 확인하세요." },
  { when: ["angular", "softjaw"], level: "error", msg: "'각진 턱선'과 '부드러운 턱선'을 함께 골랐어요. 하나만 남기세요." },
  { when: ["studio", "outdoorLight"], level: "warn", msg: "스튜디오 배경에 '늦은 오후 햇빛'은 광원 논리가 어긋나요. 창문광이나 하드 키라이트를 고려하세요." },
  { when: ["outdoor", "studioLight"], level: "warn", msg: "야외 로케이션에 스튜디오 조명을 골랐어요. 의도한 게 아니라면 햇빛/창문광으로 바꾸세요." },
  { when: ["outdoorComp", "studio"], level: "warn", msg: "스트릿 스냅 구도인데 로케이션이 스튜디오예요." },
  { when: ["matte", "smooth"], level: "warn", msg: "매트 T존과 매끈한 피부가 함께 선택됐어요." },
  { when: ["closeup", "bigMotion"], level: "warn", msg: "클로즈업 컷에 큰 동작은 얼굴 변형 위험이 커요." },
  { when: ["bigMotion", "bigCam"], level: "warn", msg: "큰 동작 + 오빗 카메라는 identity drift가 가장 잘 나는 조합이에요. 하나만 쓰세요." },
  { when: ["mature", "editorialHeavy"], level: "warn", msg: "참고: 탈색 눈썹은 연령 인상을 크게 바꿀 수 있어요." },
];
