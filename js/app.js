/* AI Model Prompt KIT: 생성기 로직 (빌드 없음, 브라우저에서 바로 동작) */
(function () {
  "use strict";

  const LS = { state: "kit.state.v1", presets: "kit.presets.v1", golden: "kit.golden.v1" };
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
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  const joinList = (arr) => arr.length <= 1 ? (arr[0] || "") : arr.slice(0, -1).join(", ") + " and " + arr[arr.length - 1];
  const NUM = ["zero", "one", "two", "three", "four", "five", "six"];

  /* ---------------- 상태 ---------------- */
  function defaultStepState(step) {
    const sel = {};
    for (const c of STEPS[step].categories) {
      const cat = CATEGORIES[c];
      const defs = cat.options.filter((o) => o.def).map((o) => o.id);
      sel[c] = cat.type === "single" ? (defs[0] || null) : defs;
    }
    return {
      sel, custom: {}, extra: "", cutDesc: "",
      ratio: STEPS[step].ratio, seedMode: "random", seed: "", count: 4,
      duration: (STEPS[step].durations || [])[1] || "", expNN: "01",
    };
  }
  let state = load(LS.state, null);
  if (!state || !state.byStep) state = { step: 1, presetId: "master-v1", byStep: {} };
  for (const s of [1, 2, 3, 4]) {
    const d = defaultStepState(s);
    state.byStep[s] = Object.assign(d, state.byStep[s] || {});
    state.byStep[s].sel = Object.assign(d.sel, (state.byStep[s] || {}).sel || {});
  }
  let userPresets = load(LS.presets, []);
  let golden = load(LS.golden, []);
  const persist = () => save(LS.state, state);
  const S = () => state.byStep[state.step];
  const allPresets = () => BUILTIN_PRESETS.concat(userPresets);
  const currentPreset = () => allPresets().find((p) => p.id === state.presetId) || BUILTIN_PRESETS[0];

  /* ---------------- 선택값 헬퍼 ---------------- */
  function chosen(catId, st = S()) {
    const cat = CATEGORIES[catId];
    const v = st.sel[catId];
    const ids = cat.type === "single" ? (v ? [v] : []) : v || [];
    return ids.map((id) => cat.options.find((o) => o.id === id)).filter(Boolean);
  }
  function enList(catId, st = S()) {
    const out = chosen(catId, st).map((o) => o.en).filter(Boolean);
    const c = (st.custom[catId] || "").trim();
    if (c) {
      if (CATEGORIES[catId].type === "single") return [c]; // 직접 입력이 있으면 그걸 우선
      out.push(c);
    }
    return out;
  }
  const one = (catId, st) => enList(catId, st)[0] || "";

  function activeTags(st = S(), step = state.step) {
    const tags = new Set();
    for (const c of STEPS[step].categories) {
      for (const o of chosen(c, st)) {
        tags.add(c + "." + o.id);
        (o.tags || []).forEach((t) => tags.add(t));
      }
    }
    return tags;
  }

  /* ---------------- Golden 집계 ---------------- */
  function goldenCount(catId, optId) {
    const opt = CATEGORIES[catId].options.find((o) => o.id === optId);
    let n = opt && opt.golden ? 1 : 0;
    for (const g of golden) {
      const v = g.sel && g.sel[catId];
      if (v === optId || (Array.isArray(v) && v.includes(optId))) n++;
    }
    return n;
  }

  /* ---------------- 프롬프트 조립 ---------------- */
  function buildIdentity(st) {
    // Step 1 선택값 → 정체성 블록. 기본값 그대로면 LOCKED_IDENTITY 와 글자 하나까지 같다.
    const g = one("gender", st) || "female";
    const pron = g === "male" ? "his" : g === "female" ? "her" : "their";
    const face = enList("face", st);
    const neck = face.filter((f) => /neck/.test(f));
    const bones = face.filter((f) => !/neck/.test(f));
    const parts = [
      `a ${one("modelType", st)} ${g} model in ${pron} ${one("age", st)} of ${one("ethnicity", st)}`,
      ...bones, one("eyes", st), one("brows", st), one("lips", st), one("skinTone", st), ...neck,
      one("hair", st), `wearing ${one("outfit1", st)}`, one("mood", st),
    ].filter(Boolean);
    return parts.join(", ");
  }

  function swapOutfit(identity, preset, newOutfit) {
    if (!newOutfit) return identity;
    if (preset.outfit && identity.includes("wearing " + preset.outfit)) return identity.replace("wearing " + preset.outfit, "wearing " + newOutfit);
    return identity + ", wearing " + newOutfit;
  }

  function assemble() {
    const st = S();
    const step = state.step;
    const extra = (st.extra || "").trim();
    const extraS = extra ? " " + cap(extra.replace(/\.?$/, ".")) : "";
    let p = "";
    if (step === 1) {
      const skinX = enList("skinExtra");
      const makeup = one("makeup");
      p = `${one("s1_comp")}. ${cap(buildIdentity(st))}.` +
        (makeup ? ` Styled with ${makeup}.` : "") +
        ` Skin shows ${LOCKED.skin}${skinX.length ? ", plus " + joinList(skinX) : ""}; ${LOCKED.asym}.` +
        ` ${cap(one("background"))}, ${one("lighting")}.` + extraS +
        ` ${LOCKED.camera}, ${one("color")}. ${LOCKED.negative}`;
    } else if (step === 2) {
      const pr = currentPreset();
      const ex = enList("s2_expr");
      p = `Professional model character reference sheet on a ${one("background")}, same person in every panel: ${one("s2_layout")}` +
        (ex.length ? `, plus a row of ${NUM[ex.length] || ex.length} close-up expressions (${ex.join(", ")})` : "") + `. ` +
        `${cap(pr.identity)}. Consistent bone structure, eye shape, eyebrow arch and hairline across all panels. ` +
        `Visible pores, scattered natural freckles, subtle blemishes, fine vellus hair, specular skin sheen; subtle natural facial asymmetry with uneven eyebrow arches kept identical in every angle. ` +
        `${cap(one("s2_light"))}, shot on 85mm lens at f/2.8, subtle 35mm film grain.` + extraS + ` ${LOCKED.neg2}`;
    } else if (step === 3) {
      const pr = currentPreset();
      const pose = one("s3_pose");
      const makeup = one("makeup3");
      const loc = one("location");
      p = `High-fashion magazine editorial photograph, ${one("s3_comp")}${pose ? ", " + pose : ""}. ` +
        `${cap(swapOutfit(pr.identity, pr, one("outfit3")))}${makeup ? ", with " + makeup : ""}. ` +
        (loc ? `Set against ${loc}. ` : "") +
        `Visible pores, natural freckles, subtle blemishes, fine vellus hair, specular skin sheen; subtle natural facial asymmetry with uneven eyebrow arches, relaxed unsmiling lips. ` +
        `${cap(one("lighting"))}.` + extraS + ` ${LOCKED.camera}, ${one("color")}. ${LOCKED.neg3}`;
    } else {
      const m = enList("motion");
      const at = enList("atmos");
      const desc = (st.cutDesc || "").trim() || `Editorial shot of the same model from the start frame (${currentPreset().name})`;
      p = `${cap(desc.replace(/\.?$/, "."))}` +
        (m.length ? ` Subtle natural motion: ${m.join(", ")}.` : "") +
        ` Camera: ${one("camera")}.` + (at.length ? ` ${cap(joinList(at))}.` : "") + extraS + ` ${LOCKED.neg4}`;
    }
    return p.replace(/\s+/g, " ").replace(/ ,/g, ",").trim();
  }

  /* ---------------- 경고 / 점검 ---------------- */
  function warnings(prompt) {
    const st = S();
    const tags = activeTags();
    const out = [];
    for (const r of CONFLICTS) if (r.when.every((t) => tags.has(t))) out.push(r);
    // 직접 입력·추가 메모의 금지어 (no ~ / without ~ 구문 밖)
    const userText = [st.extra, st.cutDesc, ...Object.entries(st.custom).filter(([k]) => STEPS[state.step].categories.includes(k)).map(([, v]) => v)].join(" ").toLowerCase();
    const scrubbed = prompt.toLowerCase().replace(/\b(no|without)\b[^,.;]*/g, " ");
    const hit = FORBIDDEN.filter((w) => new RegExp("\\b" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b").test(scrubbed));
    const hitByTag = hit.filter((w) => !(w === "smooth skin" && tags.has("smooth")) && !(["8k", "hdr", "ultra sharp"].includes(w) && tags.has("hdr")));
    if (hitByTag.length) out.push({ level: "error", msg: `본문에 금지어가 있어요: ${hitByTag.map((w) => `“${w}”`).join(", ")}. 빼거나 'no ~' 구문으로 바꾸세요.` });
    if (LOOKALIKE.some((w) => userText.includes(w))) out.push({ level: "error", msg: "실존 인물을 닮게 만드는 표현은 쓰지 않아요. 모델은 가상의 인물이어야 해요." });
    if (state.step === 4 && enList("motion").length > 2) out.push({ level: "warn", msg: `모션이 ${enList("motion").length}개예요. 한 클립에 동작 1~2개가 얼굴 변형을 막는 기준이에요.` });
    if (state.step === 2 && !["16:9", "3:2", "4:3"].includes(st.ratio)) out.push({ level: "warn", msg: "시트는 가로 비율(16:9 / 3:2)이 패널 배치에 유리해요." });
    if (state.step === 3 && st.custom.hair) out.push({ level: "warn", msg: "Step 3에서 헤어를 바꾸면 정체성 유지가 흔들려요." });
    if (state.step === 1 && st.custom.hair && !/hair|bun|bob|cut/.test(st.custom.hair)) out.push({ level: "warn", msg: "헤어 직접 입력이 헤어 묘사처럼 보이지 않아요." });
    return out;
  }

  function checks(prompt) {
    const lp = prompt.toLowerCase();
    const rows = REALISM.map((r) => {
      const skip = (r.skip && r.skip[state.step]) || [];
      const missing = r.must.filter((k) => !skip.includes(k) && !lp.includes(k));
      return { label: `${r.n} ${r.name}`, ok: missing.length === 0, note: missing.length ? "빠짐: " + missing.join(", ") : "" };
    });
    const neg = /(no airbrushing|no morphing|no plastic)[^]*$/.test(lp) && /\bno\b[^.]*\.$/.test(lp);
    rows[3].ok = rows[3].ok || (state.step === 4 && lp.includes("no morphing"));
    rows[3].note = rows[3].ok ? "" : rows[3].note;
    rows.push({ label: "통합 네거티브가 마지막 블록", ok: neg });
    if (state.step > 1) {
      const pr = currentPreset();
      const idOk = state.step === 4 ? true : lp.includes(swapOutfit(pr.identity, pr, state.step === 3 ? one("outfit3") : "").toLowerCase());
      rows.push({ label: `프리셋 정체성 원문 그대로 (${pr.name})`, ok: idOk, note: state.step === 4 ? "영상은 시작 프레임이 얼굴을 고정" : "" });
    }
    if (state.step === 4) {
      rows[0].ok = rows[1].ok = rows[2].ok = true;
      rows[0].note = rows[1].note = rows[2].note = "영상은 시작 프레임이 담당";
    }
    return rows;
  }

  /* ---------------- Higgsfield 설정 / 로그 초안 ---------------- */
  function settingsText() {
    const st = S(), cfg = STEPS[state.step];
    const lines = [
      `모델: ${cfg.model}`,
      `비율: ${st.ratio}`,
      `레퍼런스: ${cfg.reference}${cfg.usesPreset ? ` · 프리셋 ${currentPreset().name}` : ""}`,
      `시드: ${st.seedMode === "fixed" && st.seed ? "고정 " + st.seed : "랜덤"} · ${cfg.seed}`,
    ];
    if (state.step === 4) lines.push(`길이: ${st.duration} · 모션 강도: 낮게`);
    else lines.push(`생성 수: ${st.count}장`);
    return lines.join("\n");
  }

  function logDraft(prompt) {
    const st = S(), cfg = STEPS[state.step];
    const d = new Date();
    const ymd = d.toISOString().slice(0, 10);
    const id = `EXP-${ymd.slice(2).replace(/-/g, "")}-${String(st.expNN || "01").padStart(2, "0")}`;
    const ref = cfg.usesPreset ? "Y" : "N";
    const seed = st.seedMode === "fixed" && st.seed ? st.seed : "?";
    return [
      `| ${id} | ${ymd} | ${state.step} | ${cfg.model} | ${ref} | ${st.ratio} | ⏳ | - | 생성기 v1 · ${cfg.short}${cfg.usesPreset ? " · " + currentPreset().name : ""} |`,
      ``,
      `### ${id} · ${cfg.short}`,
      ``,
      `| 필드 | 값 |`, `|---|---|`,
      `| 날짜 | ${ymd} |`, `| Step | ${cfg.logStep} |`, `| 사용 모델 | ${cfg.model} |`,
      `| 레퍼런스 사용 | ${ref} · ${cfg.reference} |`, `| 시드 | ${seed} |`, `| 비율 | ${st.ratio} |`,
      `| 기타 설정 | ${state.step === 4 ? "길이 " + st.duration : "생성 수 " + st.count + "장"} |`,
      `| 결과 파일 | ? |`, `| 판정 | ⏳ |`, `| 채택(Golden) | N |`,
      ``, "**프롬프트 원문**", "```", prompt, "```", ``,
      "**결과 피드백**", "- 좋았던 점: ?", "- 문제점: ?", "- 리얼리즘 4대 원칙 점검: ① ☐ ② ☐ ③ ☐ ④ ☐",
    ].join("\n");
  }

  /* ---------------- 복사 ---------------- */
  async function copy(text, btn) {
    try { await navigator.clipboard.writeText(text); }
    catch {
      const ta = h("textarea", { style: "position:fixed;opacity:0" }); ta.value = text;
      document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove();
    }
    const old = btn.textContent; btn.textContent = "복사됨"; btn.classList.add("done");
    setTimeout(() => { btn.textContent = old; btn.classList.remove("done"); }, 1200);
  }

  /* ---------------- 렌더 ---------------- */
  function renderTabs() {
    const nav = $("#steps"); nav.replaceChildren();
    for (const s of [1, 2, 3, 4]) {
      nav.append(h("button", {
        class: "step" + (state.step === s ? " on" : ""), role: "tab", "aria-selected": String(state.step === s),
        onclick: () => { state.step = s; persist(); render(); },
      }, h("span", { class: "n" }, s), STEPS[s].short));
    }
  }

  function renderModelBar() {
    const bar = $("#model"); bar.replaceChildren();
    const cfg = STEPS[state.step];
    bar.append(h("p", { class: "desc" }, cfg.desc));
    if (cfg.usesPreset) {
      const sel = h("select", { id: "presetSel", onchange: (e) => { state.presetId = e.target.value; persist(); render(); } },
        allPresets().map((p) => h("option", { value: p.id, selected: p.id === state.presetId }, p.name)));
      const pr = currentPreset();
      bar.append(
        h("div", { class: "row" }, h("label", { for: "presetSel", class: "lbl" }, "모델"), sel,
          !pr.builtin && h("button", { class: "ghost sm", onclick: () => confirmInline(bar, `'${pr.name}' 프리셋을 지울까요?`, () => {
            userPresets = userPresets.filter((p) => p.id !== pr.id); save(LS.presets, userPresets); state.presetId = "master-v1"; persist(); render();
          }) }, "삭제")),
        h("details", { class: "identity" }, h("summary", {}, "🔒 고정된 얼굴 정보 보기"), h("p", { class: "note" }, pr.note || ""), h("code", {}, pr.identity)),
      );
    } else {
      bar.append(h("div", { class: "row" },
        h("input", { id: "presetName", placeholder: "모델 이름 (예: Yuna v1)", "aria-label": "모델 이름" }),
        h("button", { class: "sm", onclick: saveAsPreset }, "이 얼굴을 모델 프리셋으로 저장")));
    }
  }

  function confirmInline(host, msg, yes) {
    const box = h("div", { class: "confirm" }, msg,
      h("button", { class: "sm danger", onclick: () => { box.remove(); yes(); } }, "예"),
      h("button", { class: "ghost sm", onclick: () => box.remove() }, "아니오"));
    host.append(box);
    return false;
  }

  function saveAsPreset() {
    const name = ($("#presetName").value || "").trim();
    if (!name) { toast("모델 이름을 먼저 적어 주세요."); $("#presetName").focus(); return; }
    const st = state.byStep[1];
    const p = { id: "u-" + Date.now(), name, note: `Step 1 생성기에서 저장 · ${new Date().toISOString().slice(0, 10)}`, gender: one("gender", st), outfit: one("outfit1", st), identity: buildIdentity(st) };
    userPresets.push(p); save(LS.presets, userPresets);
    state.presetId = p.id; persist();
    toast(`'${name}' 저장됨. Step 2~4에서 이 얼굴이 고정돼요.`);
    render();
  }

  function renderCategories() {
    const wrap = $("#cats"); wrap.replaceChildren();
    const st = S();
    for (const catId of STEPS[state.step].categories) {
      const cat = CATEGORIES[catId];
      const opts = cat.options.map((o, i) => ({ o, i, g: goldenCount(catId, o.id) }))
        .sort((a, b) => b.g - a.g || a.i - b.i);
      const group = h("fieldset", { class: "cat" },
        h("legend", {}, cat.label, h("span", { class: "type" }, cat.type === "single" ? "하나 선택" : "여러 개")));
      const chips = h("div", { class: "chips" });
      for (const { o, g } of opts) {
        const on = cat.type === "single" ? st.sel[catId] === o.id : (st.sel[catId] || []).includes(o.id);
        chips.append(h("button", {
          class: "chip" + (on ? " on" : "") + (o.ko.startsWith("⚠️") ? " risky" : ""), "aria-pressed": String(on),
          title: o.en || "(프롬프트에 넣지 않음)",
          onclick: () => {
            if (cat.type === "single") st.sel[catId] = on && !o.def ? (cat.options.find((x) => x.def) || {}).id || null : o.id;
            else st.sel[catId] = on ? st.sel[catId].filter((x) => x !== o.id) : [...(st.sel[catId] || []), o.id];
            if (cat.type === "single" && st.custom[catId]) st.custom[catId] = "";
            persist(); render();
          },
        }, g ? h("span", { class: "star", title: `Golden ${g}회` }, "⭐" + (g > 1 ? g : "")) : null, o.ko.replace(/^⚠️ /, ""), o.def ? h("span", { class: "def" }, "기본") : null));
      }
      group.append(chips);
      if (cat.custom) {
        group.append(h("input", {
          class: "custom", value: st.custom[catId] || "", placeholder: cat.type === "single" ? "직접 입력 (영문, 입력하면 위 선택을 대신함)" : "직접 추가 (영문)",
          "aria-label": cat.label + " 직접 입력",
          oninput: (e) => { st.custom[catId] = e.target.value; persist(); renderOutput(); },
        }));
      }
      wrap.append(group);
    }
    // Step 4 컷 설명 + 모든 Step 추가 메모
    if (state.step === 4) {
      wrap.prepend(h("fieldset", { class: "cat" }, h("legend", {}, "0. 채택 컷 설명 (영문 한 줄)"),
        h("input", { class: "custom", value: st.cutDesc, placeholder: "e.g. Three-quarter length editorial shot of the model leaning against a concrete wall in hard sunlight", oninput: (e) => { st.cutDesc = e.target.value; persist(); renderOutput(); } })));
    }
    wrap.append(h("fieldset", { class: "cat" }, h("legend", {}, "추가 메모 (영문, 네거티브 앞에 들어감)"),
      h("input", { class: "custom", value: st.extra, placeholder: "e.g. a thin silver chain necklace", oninput: (e) => { st.extra = e.target.value; persist(); renderOutput(); } })));
  }

  function renderSettings() {
    const st = S(), cfg = STEPS[state.step];
    const box = $("#settings"); box.replaceChildren();
    const items = [
      h("label", {}, "비율", h("select", { onchange: (e) => { st.ratio = e.target.value; persist(); renderOutput(); } }, cfg.ratios.map((r) => h("option", { selected: r === st.ratio }, r)))),
      h("label", {}, "시드", h("select", { onchange: (e) => { st.seedMode = e.target.value; persist(); renderSettings(); renderOutput(); } },
        h("option", { value: "random", selected: st.seedMode === "random" }, "랜덤"), h("option", { value: "fixed", selected: st.seedMode === "fixed" }, "고정"))),
      st.seedMode === "fixed" ? h("label", {}, "시드 값", h("input", { value: st.seed, inputmode: "numeric", oninput: (e) => { st.seed = e.target.value; persist(); renderOutput(); } })) : null,
      state.step === 4
        ? h("label", {}, "길이", h("select", { onchange: (e) => { st.duration = e.target.value; persist(); renderOutput(); } }, cfg.durations.map((d) => h("option", { selected: d === st.duration }, d))))
        : h("label", {}, "생성 수", h("input", { type: "number", min: 1, max: 8, value: st.count, oninput: (e) => { st.count = e.target.value; persist(); renderOutput(); } })),
      h("label", {}, "로그 번호", h("input", { value: st.expNN, size: 3, title: "experiment-log.md 의 오늘 날짜 다음 번호", oninput: (e) => { st.expNN = e.target.value; persist(); renderOutput(); } })),
    ];
    box.append(...items.filter(Boolean));
  }

  function renderOutput() {
    const prompt = assemble();
    $("#prompt").textContent = prompt;
    $("#wordcount").textContent = prompt.split(/\s+/).length + " words";
    $("#hf").textContent = settingsText();
    $("#log").textContent = logDraft(prompt);

    const w = warnings(prompt);
    const wb = $("#warnings"); wb.replaceChildren();
    if (!w.length) wb.append(h("p", { class: "ok" }, "충돌 없음"));
    for (const x of w) wb.append(h("p", { class: x.level }, x.level === "error" ? "⛔ " : "⚠️ ", x.msg));

    const cb = $("#checks"); cb.replaceChildren();
    for (const r of checks(prompt)) cb.append(h("li", { class: r.ok ? "pass" : "fail" }, h("span", { class: "mark" }, r.ok ? "✓" : "✗"), r.label, r.note ? h("small", {}, " " + r.note) : null));
  }

  function renderGolden() {
    const box = $("#golden"); box.replaceChildren();
    const mine = golden.filter((g) => g.step === state.step);
    box.append(h("div", { class: "row" },
      h("input", { id: "gName", placeholder: "레시피 이름", "aria-label": "Golden 레시피 이름" }),
      h("input", { id: "gExp", placeholder: "EXP-ID (선택)", size: 14, "aria-label": "근거 실험 ID" }),
      h("button", { class: "sm", onclick: saveGolden }, "🏆 Golden으로 저장")));
    if (!mine.length) box.append(h("p", { class: "note" }, "결과가 좋았던 조합을 저장하면 여기 쌓이고, 그 선택지에 ⭐가 붙어 맨 앞으로 올라와요."));
    for (const g of mine) {
      box.append(h("div", { class: "grow" },
        h("button", { class: "link", onclick: () => { Object.assign(S(), JSON.parse(JSON.stringify({ sel: g.sel, custom: g.custom, extra: g.extra || "", cutDesc: g.cutDesc || "" }))); if (g.presetId) state.presetId = g.presetId; persist(); render(); toast(`'${g.name}' 불러옴`); } }, "🏆 " + g.name),
        h("small", {}, [g.expId, g.date].filter(Boolean).join(" · ")),
        h("button", { class: "ghost sm", "aria-label": g.name + " 삭제", onclick: () => confirmInline(box, `'${g.name}'을(를) 지울까요?`, () => { golden = golden.filter((x) => x !== g); save(LS.golden, golden); render(); }) }, "삭제")));
    }
  }

  function saveGolden() {
    const name = ($("#gName").value || "").trim();
    if (!name) { toast("레시피 이름을 적어 주세요."); $("#gName").focus(); return; }
    const st = S();
    golden.push({ id: "g-" + Date.now(), name, expId: ($("#gExp").value || "").trim(), step: state.step, presetId: STEPS[state.step].usesPreset ? state.presetId : null, date: new Date().toISOString().slice(0, 10), sel: JSON.parse(JSON.stringify(st.sel)), custom: { ...st.custom }, extra: st.extra, cutDesc: st.cutDesc, prompt: assemble() });
    save(LS.golden, golden); toast("Golden 레시피로 저장했어요."); render();
  }

  let toastT;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2200);
  }

  function render() {
    renderTabs(); renderModelBar(); renderCategories(); renderSettings(); renderGolden(); renderOutput();
  }

  /* ---------------- 상단 버튼 ---------------- */
  function bindGlobal() {
    $("#copyPrompt").onclick = (e) => copy(assemble(), e.currentTarget);
    $("#fabCopy").onclick = (e) => copy(assemble(), e.currentTarget);
    $("#copyAll").onclick = (e) => copy(assemble() + "\n\n[Higgsfield 설정]\n" + settingsText(), e.currentTarget);
    $("#copyHf").onclick = (e) => copy(settingsText(), e.currentTarget);
    $("#copyLog").onclick = (e) => copy(logDraft(assemble()), e.currentTarget);
    $("#reset").onclick = () => { state.byStep[state.step] = defaultStepState(state.step); persist(); render(); toast("이 Step을 기본값으로 되돌렸어요."); };
    $("#export").onclick = () => {
      const blob = new Blob([JSON.stringify({ kit: KIT_VERSION, presets: userPresets, golden }, null, 2)], { type: "application/json" });
      const a = h("a", { href: URL.createObjectURL(blob), download: `prompt-kit-library-${new Date().toISOString().slice(0, 10)}.json` });
      document.body.append(a); a.click(); a.remove();
    };
    $("#import").onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const data = JSON.parse(await f.text());
        const ids = new Set(userPresets.map((p) => p.id));
        userPresets = userPresets.concat((data.presets || []).filter((p) => !ids.has(p.id)));
        const gids = new Set(golden.map((g) => g.id));
        golden = golden.concat((data.golden || []).filter((g) => !gids.has(g.id)));
        save(LS.presets, userPresets); save(LS.golden, golden); render();
        toast(`불러옴: 프리셋 ${(data.presets || []).length}개, Golden ${(data.golden || []).length}개`);
      } catch { toast("JSON 파일을 읽지 못했어요."); }
      e.target.value = "";
    };
    $("#ver").textContent = KIT_VERSION;
  }

  bindGlobal();
  render();
})();
