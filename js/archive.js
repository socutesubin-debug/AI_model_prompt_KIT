/* 이미지 아카이브: 그리드 · hover 프롬프트/레퍼런스 · 카테고리 필터 */
(function () {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : String(kid));
    return el;
  };
  const isVideo = (src) => /\.(mp4|webm|mov)$/i.test(src || "");
  const STEP = { 1: "마스터", 2: "시트", 3: "화보", 4: "영상" };

  /* 데이터 정리: 자동 분류 + 직접 태그 합치기 */
  const items = (window.ARCHIVE || []).map((e, i) => {
    const auto = classifyPrompt(e.prompt);
    const tags = {};
    for (const src of [auto, e.tags || {}]) for (const [c, arr] of Object.entries(src)) {
      tags[c] = Array.from(new Set([...(tags[c] || []), ...arr]));
    }
    return { ...e, _i: i, _tags: tags, _text: [e.id, e.title, e.prompt, e.note, e.preset].join(" ").toLowerCase() };
  });

  const f = { q: "", step: "", verdict: "", tags: new Set() }; // tags: "카테고리|태그"

  /* ---------- 필터 ---------- */
  function match(e, skipTag) {
    if (f.step && String(e.step) !== f.step) return false;
    if (f.verdict && e.verdict !== f.verdict) return false;
    if (f.q && !e._text.includes(f.q)) return false;
    for (const t of f.tags) {
      if (t === skipTag) continue;
      const [c, v] = t.split("|");
      if (!(e._tags[c] || []).includes(v)) return false;
    }
    return true;
  }

  function renderFacets() {
    const box = $("#cats"); box.replaceChildren();
    const cats = Array.from(new Set([...TAX_ORDER, ...items.flatMap((e) => Object.keys(e._tags))]));
    for (const c of cats) {
      const counts = new Map();
      for (const e of items) for (const v of e._tags[c] || []) {
        if (!match(e, c + "|" + v)) continue;
        counts.set(v, (counts.get(v) || 0) + 1);
      }
      const all = new Set(items.flatMap((e) => e._tags[c] || []));
      if (!all.size) continue;
      const row = h("div", { class: "facet-row" }, h("span", { class: "facet-name" }, c));
      const chips = h("div", { class: "chips" });
      for (const v of all) {
        const key = c + "|" + v, on = f.tags.has(key), n = counts.get(v) || 0;
        chips.append(h("button", {
          class: "chip" + (on ? " on" : ""), "aria-pressed": String(on), disabled: !on && !n ? true : null,
          onclick: () => { on ? f.tags.delete(key) : f.tags.add(key); render(); },
        }, v, h("span", { class: "n" }, n)));
      }
      row.append(chips); box.append(row);
    }
  }

  /* ---------- 그리드 ---------- */
  function media(e, cls) {
    return isVideo(e.image)
      ? h("video", { class: cls, src: e.image, muted: true, loop: true, playsinline: true, preload: "metadata", "aria-label": e.title || e.id })
      : h("img", { class: cls, src: e.image, alt: e.title || e.id, loading: "lazy" });
  }

  function card(e) {
    const tagLine = Object.entries(e._tags).filter(([c]) => ["조명", "구도", "스타일"].includes(c)).flatMap(([, a]) => a).slice(0, 6);
    const el = h("figure", { class: "item", tabindex: "0" },
      media(e, "thumb"),
      h("figcaption", { class: "hover" },
        h("div", { class: "meta" },
          h("b", {}, e.id || ""), e.step ? h("span", {}, `Step ${e.step} ${STEP[e.step] || ""}`) : null, e.verdict ? h("span", {}, e.verdict) : null),
        h("p", { class: "ptxt" }, e.prompt || "(프롬프트 없음)"),
        e.refs && e.refs.length ? h("div", { class: "refs" }, h("small", {}, "레퍼런스"), h("div", { class: "refrow" }, e.refs.map((r) => h("img", { src: r, alt: "레퍼런스", loading: "lazy" })))) : null,
        tagLine.length ? h("div", { class: "tagline" }, tagLine.map((t) => h("span", {}, t))) : null,
      ),
    );
    const v = el.querySelector("video");
    if (v) { el.addEventListener("mouseenter", () => v.play().catch(() => {})); el.addEventListener("mouseleave", () => v.pause()); }
    el.addEventListener("click", () => open(e));
    el.addEventListener("keydown", (k) => { if (k.key === "Enter") open(e); });
    return el;
  }

  function render() {
    renderFacets();
    const list = items.filter((e) => match(e));
    const grid = $("#grid"); grid.replaceChildren(...list.map(card));
    $("#count").textContent = `${list.length} / ${items.length}개`;
    const empty = $("#empty");
    empty.hidden = list.length > 0;
    if (!items.length) {
      empty.replaceChildren(
        h("h2", {}, "아직 보관된 이미지가 없어요"),
        h("p", {}, "Claude에게 결과 이미지와 사용한 프롬프트(레퍼런스가 있으면 함께)를 보내면, 이미지를 archive/images/ 에 넣고 조명·외형·스타일·구도 등으로 분류해 여기에 추가해요."),
        h("p", { class: "muted" }, "직접 추가하려면 archive/data.js 에 항목을 넣으면 돼요. 형식은 ARCHIVE.md 참고."));
    } else empty.replaceChildren(h("p", {}, "조건에 맞는 이미지가 없어요. 필터를 줄여 보세요."));
  }

  /* ---------- 상세 ---------- */
  function open(e) {
    const d = $("#detail");
    const copyBtn = h("button", { class: "sm", onclick: async (ev) => {
      try { await navigator.clipboard.writeText(e.prompt || ""); toast("프롬프트를 복사했어요."); } catch { toast("복사하지 못했어요. 직접 선택해 주세요."); }
    } }, "프롬프트 복사");
    const m = media(e, "big"); if (m.tagName === "VIDEO") { m.controls = true; m.autoplay = true; }
    d.replaceChildren(
      h("button", { class: "close ghost sm", onclick: () => d.close(), "aria-label": "닫기" }, "닫기"),
      h("div", { class: "dgrid" },
        h("div", { class: "dmedia" }, m),
        h("div", { class: "dinfo" },
          h("h2", {}, e.title || e.id || "제목 없음"),
          h("dl", { class: "kv" },
            ...[["ID", e.id], ["날짜", e.date], ["Step", e.step ? `${e.step} ${STEP[e.step] || ""}` : ""], ["모델", e.model], ["프리셋", e.preset], ["비율", e.ratio], ["시드", e.seed], ["판정", e.verdict]]
              .filter(([, v]) => v).flatMap(([k, v]) => [h("dt", {}, k), h("dd", {}, v)])),
          h("div", { class: "head" }, h("h3", {}, "프롬프트"), copyBtn),
          h("pre", { class: "prompt" }, e.prompt || ""),
          e.refs && e.refs.length ? h("div", {}, h("h3", {}, "레퍼런스"), h("div", { class: "drefs" }, e.refs.map((r) => h("a", { href: r, target: "_blank", rel: "noopener" }, h("img", { src: r, alt: "레퍼런스" }))))) : null,
          h("h3", {}, "분류"),
          h("div", { class: "dtags" }, TAX_ORDER.concat(Object.keys(e._tags).filter((c) => !TAX_ORDER.includes(c))).filter((c) => e._tags[c]).map((c) =>
            h("div", {}, h("span", { class: "facet-name" }, c), e._tags[c].map((t) => h("button", { class: "chip sm-chip", onclick: () => { f.tags.add(c + "|" + t); d.close(); render(); } }, t))))),
          e.note ? h("div", {}, h("h3", {}, "메모"), h("p", { class: "note" }, e.note)) : null,
        )),
    );
    d.showModal();
  }
  $("#detail").addEventListener("click", (ev) => { if (ev.target.id === "detail") ev.target.close(); });

  let tt;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 1800); }

  $("#q").addEventListener("input", (e) => { f.q = e.target.value.trim().toLowerCase(); render(); });
  $("#stepF").addEventListener("change", (e) => { f.step = e.target.value; render(); });
  $("#verdictF").addEventListener("change", (e) => { f.verdict = e.target.value; render(); });
  $("#clear").addEventListener("click", () => { f.q = f.step = f.verdict = ""; f.tags.clear(); $("#q").value = ""; $("#stepF").value = ""; $("#verdictF").value = ""; render(); });

  render();
})();
