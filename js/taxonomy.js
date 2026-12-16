/*
 * 아카이브 자동 분류 사전
 * 프롬프트 본문(네거티브 "no ~ / without ~" 구문은 제외)에서 키워드를 찾아 카테고리 태그를 붙인다.
 * kw 는 정규식 문자열 (대소문자 무시). 새 키워드가 쌓이면 여기에 한 줄씩 추가한다.
 */
const TAXONOMY = [
  { cat: "구도", tags: [
    ["캐스팅 포트레이트", "casting[- ]call|casting portrait"],
    ["폴라로이드 디지털", "polaroid|model digitals"],
    ["헤드앤숄더", "head-and-shoulders|head and shoulders"],
    ["클로즈업", "close-?up"],
    ["미디엄 샷", "waist-up|medium shot"],
    ["3/4 기장", "three-quarter length"],
    ["전신", "full[- ]body|full-length"],
    ["캐릭터 시트", "reference sheet|character sheet|turnaround"],
    ["스트릿 스냅", "street snap|candid"],
    ["프로필(측면)", "\\bprofile\\b"],
  ]},
  { cat: "외형", tags: [
    ["여성", "\\bfemale\\b|\\bwoman\\b"],
    ["남성", "\\bmale\\b|\\bman\\b"],
    ["앤드로지너스", "androgynous"],
    ["동아시아", "east asian"],
    ["한국", "korean"],
    ["동남아시아", "southeast asian"],
    ["남아시아", "south asian"],
    ["아프리카계", "african"],
    ["라틴계", "latin"],
    ["중동계", "middle eastern"],
    ["유럽계", "european"],
    ["20대", "\\b20s\\b"],
    ["30대", "\\b30s\\b"],
    ["40대+", "\\b[4-6]0s\\b"],
    ["날카로운 광대", "cheekbones"],
    ["각진 턱선", "angular jaw"],
    ["부드러운 턱선", "soft (rounded )?jaw"],
    ["아몬드 눈", "almond"],
    ["무쌍", "monolid"],
    ["주근깨", "freckles"],
    ["로우 번", "low bun"],
    ["단발", "\\bbob\\b"],
    ["긴 생머리", "long straight"],
    ["슬릭백", "slicked back|slick"],
    ["픽시컷", "pixie"],
    ["버즈컷", "buzz cut"],
    ["웨이브", "waves|wavy"],
  ]},
  { cat: "스타일", tags: [
    ["하이패션", "high-fashion|high fashion"],
    ["에디토리얼", "editorial"],
    ["커머셜", "commercial"],
    ["뷰티", "beauty (campaign|close)"],
    ["노메이크업", "no-makeup|bare skin"],
    ["아이라이너", "eyeliner|\\bliner\\b"],
    ["레드 립", "red lip"],
    ["글램", "glam"],
    ["탱크톱", "tank top"],
    ["블레이저", "blazer"],
    ["셔츠", "shirt"],
    ["니트", "knit"],
    ["레더", "leather"],
    ["슬립 드레스", "slip dress"],
    ["데님", "denim"],
    ["코트", "\\bcoat\\b|trench"],
    ["흑백", "black-and-white|monochrome"],
    ["필름톤", "film-stock|muted"],
    ["에디토리얼 그레이딩", "color grading"],
    ["90s", "\\b90s\\b"],
  ]},
  { cat: "조명", tags: [
    ["방향성 스튜디오광", "directional studio"],
    ["하드 키라이트", "hard key|single hard"],
    ["소프트 필/소프트박스", "soft fill|softbox"],
    ["창문광", "window light"],
    ["햇빛", "sunlight|golden hour"],
    ["플래시", "\\bflash\\b"],
    ["역광/림라이트", "rim light|backlit|backlight"],
    ["네온", "neon"],
    ["딥 섀도", "deep shadows|long shadows"],
    ["균일광", "\\beven\\b.*lighting"],
  ]},
  { cat: "배경", tags: [
    ["심리스 스튜디오", "seamless|paper backdrop|studio backdrop"],
    ["콘크리트", "concrete"],
    ["옥상", "rooftop"],
    ["거리/골목", "\\bstreet\\b"],
    ["실내/호텔", "hotel|\\broom\\b|interior"],
    ["바다", "beach|\\bsea\\b|ocean"],
    ["자연", "field|grass|forest"],
    ["도시", "skyline|\\bcity\\b"],
  ]},
  { cat: "카메라", tags: [
    ["85mm", "85 ?mm"],
    ["50mm", "50 ?mm"],
    ["35mm 렌즈", "35 ?mm lens"],
    ["f/2.8", "f/2\\.8"],
    ["얕은 심도", "shallow depth|bokeh|f/1\\.[2-8]"],
    ["필름 그레인", "film grain"],
    ["핸드헬드", "handheld"],
  ]},
  { cat: "무드", tags: [
    ["중립 캐스팅", "neutral"],
    ["쿨/무심", "aloof|\\bcool(?!-toned)"],
    ["강렬", "intense"],
    ["멜랑콜리", "melanchol"],
    ["미소/표정", "smile|smirk|laugh"],
  ]},
  { cat: "모션", tags: [
    ["눈 깜빡임", "blink"],
    ["호흡", "breathing"],
    ["바람", "breeze|wind"],
    ["고개 돌림", "head turns|turns .* toward"],
    ["걷기", "walks|walking"],
    ["푸시인", "push-in"],
    ["풀아웃", "pull-out"],
    ["오빗", "orbit"],
    ["트래킹", "tracking"],
    ["고정 카메라", "static camera|locked-off"],
  ]},
];
const TAX_ORDER = TAXONOMY.map((t) => t.cat);

/* 프롬프트 → { 카테고리: [태그...] } */
function classifyPrompt(prompt) {
  const body = String(prompt || "").toLowerCase().replace(/\b(no|without)\b[^,.;]*/g, " ");
  const out = {};
  for (const { cat, tags } of TAXONOMY) {
    const hit = tags.filter(([, kw]) => new RegExp(kw, "i").test(body)).map(([label]) => label);
    if (hit.length) out[cat] = hit;
  }
  return out;
}
