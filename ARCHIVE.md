# 이미지 아카이브 추가 규칙

`archive.html` 은 `archive/data.js` 의 항목을 그리드로 보여 줍니다. 이미지를 올릴 때마다 아래 순서로 추가합니다.
(Claude에게 "이 이미지 아카이브에 넣어 줘" + 이미지 + 프롬프트 + 레퍼런스를 보내면 Claude가 같은 순서로 처리합니다.)

1. 결과 이미지(또는 영상)를 `archive/images/EXP-ID_짧은설명.jpg` 로 저장합니다. 영상은 `.mp4` / `.webm`.
2. 함께 쓴 레퍼런스 이미지는 `archive/refs/EXP-ID_ref1.jpg` 처럼 저장합니다.
3. `archive/data.js` 의 배열 **맨 위**에 항목을 추가합니다.

```js
{
  id: "EXP-261216-01",          // experiment-log.md 와 같은 ID
  date: "2026-12-16",
  title: "겨울 바다 레더 트렌치",   // 선택
  step: 3,                       // 1 마스터 / 2 시트 / 3 화보 / 4 영상
  model: "Higgsfield Seedream",
  preset: "Master v1",
  image: "archive/images/EXP-261216-01_winter-beach.jpg",
  refs: ["archive/refs/EXP-261216-01_ref1.jpg"],
  prompt: "프롬프트 원문 그대로",
  ratio: "4:5",
  seed: "",
  verdict: "✅",                 // ⏳ ✅ ⚠️ ❌ 🏆
  note: "좋았던 점 / 문제점 한 줄",
  tags: { "조명": ["역광/림라이트"] } // 자동 분류가 놓친 태그만 (선택)
},
```

## 카테고리 분류

프롬프트를 넣으면 `js/taxonomy.js` 사전이 자동으로 분류합니다: **구도 · 외형 · 스타일 · 조명 · 배경 · 카메라 · 무드 · 모션**.
네거티브 구문(`no ~`, `without ~`)은 분류에서 빠집니다.

- 사전에 없는 표현이 반복되면 `taxonomy.js` 해당 카테고리에 `["한국어 태그", "영문 키워드 정규식"]` 한 줄을 추가합니다.
- 한 이미지에만 붙일 태그는 항목의 `tags` 에 적습니다. 새 카테고리 이름을 써도 필터에 그대로 나타납니다.
