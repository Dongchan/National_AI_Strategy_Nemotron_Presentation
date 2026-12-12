/* =========================================================================
   deck.js: 웹 발표 덱 엔진 (빌드 없음, 의존성 없음)

   하는 일
     1. 1920×1080 무대를 창 크기에 맞춰 축소
     2. 장마다 구간 표시줄(위)과 쪽 번호(오른쪽 아래)를 붙임. 구간 이름은 #deck 의 data-sections 에서 읽음
     3. 단계: data-at / data-until 요소를 → 키에 맞춰 차례로 보여 줌
     4. 대본: <aside class="notes"> 를 [다음] 표시로 잘라 단계와 함께 짚어 줌
     5. 전체 보기 · 인쇄에서는 모든 장을 "마지막 단계의 정지 화면"으로 맞춤
     6. 같은 덱을 두 창에 띄우면 서로 따라감 (발표자 창 + 청중 창)

   주소
     index.html#7        7장            index.html#7.2      7장의 2단계
     ?notes=1            대본 켠 채로    ?print=1            정지 화면(PDF 내보내기용)
     ?check=1            덱 점검(넘침 · 작은 글자 · 단계와 대본 어긋남)

   키  → ↓ Space PageDown 다음 · ← ↑ PageUp Shift+Space 이전 · Home End
       F 전체 화면 · O 전체 보기 · N 대본 · G 가이드 · R 이 장 다시 · H 도움말
   ========================================================================= */
(() => {
  "use strict";

  const W = 1920, H = 1080;
  const deck = document.getElementById("deck");
  const body = document.body;
  const slides = [...deck.children].filter((n) => n.classList.contains("slide"));
  const cfg = deck.dataset;                       // sections, frame, event, label, who, date, venue, logo, next
  const NEXT = cfg.next || "[다음]";               // 대본에서 "여기서 → 를 누른다"는 표시
  const query = new URLSearchParams(location.search);

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const pad2 = (n) => String(n).padStart(2, "0");
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* 사생활 보호 모드 */ } },
  };

  /* ---------- 아래 띠 ----------
     종류는 <section data-foot="page|meta|none"> 로 바꿀 수 있음.
     기본값: 표지·마무리 = meta(날짜 · 장소 · 로고), 이미지 전체 = none, 나머지 = page */
  function addFoot(slide, i) {
    const kind = slide.dataset.foot ||
      (slide.matches(".cover, .closing") ? "meta" : slide.matches(".photo") ? "none" : "page");
    if (kind === "none") return;
    const foot = el("div", kind === "meta" ? "foot meta" : "foot");
    const sep = () => foot.appendChild(el("i", "ft-sep"));
    if (kind === "meta") {
      if (cfg.date) foot.appendChild(el("span", "ft-date", cfg.date));
      if (cfg.date && cfg.venue) sep();
      if (cfg.venue) foot.appendChild(el("span", "ft-venue", cfg.venue));
      if (cfg.logo) { const img = el("img", "ft-logo"); img.src = cfg.logo; img.alt = ""; foot.appendChild(img); }
    } else {
      if (cfg.event) foot.appendChild(el("span", "ft-ev", cfg.event));
      if (cfg.event && cfg.label) sep();
      if (cfg.label) foot.appendChild(el("span", "ft-lb", cfg.label));
      if (cfg.who) foot.appendChild(el("span", "ft-who", cfg.who));
      foot.appendChild(el("span", "ft-pg", pad2(i + 1)));
    }
    slide.appendChild(foot);
  }

  /* ---------- 틀: 구간 표시줄 + 쪽 번호 ----------
     #deck data-sections="도입|폴더와 규칙|정리" + 장마다 data-sec="2" (1부터. 0 이면 어느 구간도 짚지 않음)
     표지 · 간지 · 마무리 · 이미지 전체 장에는 표시줄을 두지 않고, 표지와 이미지 전체 장에는 쪽 번호도 두지 않음.
     data-sec 를 안 적은 장은 앞 장의 구간을 이어받음. 참고 장은 data-sec="ref" → "참고" 만 보임 */
  const sections = (cfg.sections || "").split("|").map((t) => t.trim()).filter(Boolean);
  let lastSec = "0";
  function addFrame(slide, i) {
    if (slide.dataset.sec != null) lastSec = slide.dataset.sec; else slide.dataset.sec = lastSec;
    if (cfg.frame === "band") return addFoot(slide, i);
    if (sections.length && slide.dataset.tracker !== "none" && !slide.matches(".cover, .chapter, .closing, .photo")) {
      const tr = el("div", "tracker");
      if (slide.dataset.sec === "ref") tr.appendChild(el("span", "", "참고"));
      else sections.forEach((name, k) => {
        if (k) tr.appendChild(el("span", "sep", "·"));
        tr.appendChild(el("span", String(k + 1) === slide.dataset.sec ? "on" : "", name));
      });
      slide.insertBefore(tr, slide.firstChild);
    }
    if (slide.dataset.foot !== "none" && !slide.matches(".cover, .photo")) slide.appendChild(el("div", "pageno", `${i + 1} / ${slides.length}`));
  }

  slides.forEach((s, i) => {
    addFrame(s, i);
    /* <span data-fill="label"></span> 처럼 적으면 #deck 의 data-label 값이 들어감 (한 곳만 고치면 되도록) */
    s.querySelectorAll("[data-fill]").forEach((n) => { const v = cfg[n.dataset.fill]; if (v != null) n.textContent = v; });
    s.setAttribute("role", "group");
    s.setAttribute("aria-roledescription", "slide");
    s.setAttribute("aria-label", `${i + 1} / ${slides.length}`);
  });

  /* ---------- 글자가 하나씩: <span data-at="1" data-type> / data-type="|" ---------- */
  deck.querySelectorAll("[data-type]").forEach((t) => {
    const sep = t.getAttribute("data-type");
    const parts = sep ? t.textContent.split(sep) : Array.from(t.textContent);
    t.setAttribute("aria-label", parts.join(""));
    t.textContent = "";
    parts.forEach((c, i) => {
      const sp = el("span", "", c);
      sp.style.setProperty("--i", i);
      sp.setAttribute("aria-hidden", "true");
      t.appendChild(sp);
    });
  });

  /* ---------- 단계 ---------- */
  const num = (v) => parseInt(v, 10) || 0;
  function maxStep(s) {
    if (s._max == null) {
      /* data-steps 를 안 적으면 그 장에서 가장 큰 data-at / data-until 로 정함 */
      let m = num(s.dataset.steps);
      if (!s.hasAttribute("data-steps")) {
        s.querySelectorAll("[data-at], [data-until]").forEach((e) => { m = Math.max(m, num(e.dataset.at), num(e.dataset.until) + (e.dataset.until ? 1 : 0)); });
      }
      s._max = m;
    }
    return s._max;
  }
  function applyStep(s, n, live) {
    s.dataset.step = n;
    s.querySelectorAll("[data-at], [data-until]").forEach((e) => {
      const at = num(e.dataset.at), until = e.dataset.until ? num(e.dataset.until) : Infinity;
      const was = e.classList.contains("shown"), now = at <= n && n <= until;
      e.classList.toggle("shown", now);
      e.classList.toggle("now", now && at === n && at > 0);
      e.classList.toggle("gone", n > until);
      if (!live || was === now) return;
      /* 단계 안에 든 영상: 나타날 때 처음부터 재생, 사라지면 멈춤 */
      e.querySelectorAll("video[data-autoplay]").forEach((v) => (now ? play(v) : stop(v)));
    });
  }
  function play(v) { try { v.currentTime = 0; } catch (e) {} const p = v.play(); if (p && p.catch) p.catch(() => {}); }
  function stop(v) { v.pause(); try { v.currentTime = 0; } catch (e) {} }
  function syncMedia(atEnd) {
    slides.forEach((s, i) => s.querySelectorAll("video").forEach((v) => {
      if (i !== cur) { v.pause(); return; }
      if (!v.hasAttribute("data-autoplay")) return;
      const gate = v.closest("[data-at], [data-until]");
      if (gate && !gate.classList.contains("shown")) { v.pause(); return; }
      if (atEnd && v.duration) { v.pause(); v.currentTime = v.duration; return; }
      play(v);
    }));
  }

  /* ---------- 대본 ----------
     빈 줄로 문단을 나누고, [다음] 을 만날 때마다 다음 단계의 묶음으로 넘김 */
  const notesData = slides.map((s) => {
    const a = s.querySelector(".notes");
    if (!a) return [];
    const segs = [[]];
    a.textContent.split(/\n\s*\n/).map((t) => t.replace(/\s+/g, " ").trim()).filter(Boolean).forEach((p) => {
      p.split(NEXT).forEach((part, j) => {
        if (j > 0) segs.push([]);
        if (part.trim()) segs[segs.length - 1].push(part.trim());
      });
    });
    return segs;
  });
  const notes = el("aside"); notes.id = "notes"; notes.setAttribute("data-no-nav", ""); notes.setAttribute("aria-label", "발표자 노트");
  const notesBtn = el("button", "", "노트"); notesBtn.id = "notes-btn"; notesBtn.type = "button"; notesBtn.title = "발표자 노트 (N)";
  body.append(notes, notesBtn);
  const notesOn = () => body.classList.contains("notes-on");
  function renderNotes() {
    if (!notesOn()) return;
    const segs = notesData[cur], max = maxStep(slides[cur]);
    notes.textContent = "";
    notes.appendChild(el("div", "nh", `${cur + 1} / ${slides.length}` + (max ? `  ·  단계 ${step} / ${max}` : "")));
    if (!segs.length || !segs.some((g) => g.length)) { notes.appendChild(el("p", "none", "(대본 없음)")); return; }
    const now = Math.min(step, segs.length - 1);
    let nowEl = null;
    segs.forEach((g, i) => {
      const box = el("div", "seg" + (i === now ? " now" : i < now ? " past" : ""));
      (g.length ? g : [""]).forEach((t, j) => {
        const p = el("p");
        if (i > 0 && j === 0) p.appendChild(el("span", "tag", "→ " + i));
        p.appendChild(document.createTextNode(t));
        box.appendChild(p);
      });
      notes.appendChild(box);
      if (i === now) nowEl = box;
    });
    if (nowEl && now > 0) nowEl.scrollIntoView({ block: "nearest" }); else notes.scrollTop = 0;
  }
  function setNotes(on) { body.classList.toggle("notes-on", on); store.set("deck-notes", on ? "1" : "0"); fit(); renderNotes(); }
  notesBtn.addEventListener("click", () => { setNotes(!notesOn()); notesBtn.blur(); });

  /* ---------- 화면 맞춤 ---------- */
  const isOverview = () => body.classList.contains("overview");
  function fit() {
    if (isOverview()) { layoutOverview(); return; }
    let vw = window.innerWidth, vh = window.innerHeight;
    if (notesOn()) {
      if (vw >= vh) { const pw = Math.max(320, Math.round(vw * 0.32)); body.style.setProperty("--np-w", pw + "px"); vw -= pw; }
      else { const dh = Math.round(vw * H / W); body.style.setProperty("--np-top", dh + "px"); vh = dh; }
    }
    const k = Math.min(vw / W, vh / H);
    deck.style.transform = `translate(${(vw - W * k) / 2}px, ${(vh - H * k) / 2}px) scale(${k})`;
  }
  function layoutOverview() {
    const pad = 24, gap = 20, minW = 280, w = body.clientWidth;
    const cols = Math.max(1, Math.min(6, Math.floor((w - pad * 2 + gap) / (minW + gap))));
    deck.style.setProperty("--ov-cols", cols);
    deck.style.setProperty("--ov-zoom", ((w - pad * 2 - gap * (cols - 1)) / cols / W).toFixed(5));
  }

  /* ---------- 정지 상태: 모든 장을 마지막 단계로 (전체 보기 · 인쇄 · ?print=1) ---------- */
  let frozen = 0;
  function freeze() { if (frozen++) return; body.classList.add("static"); slides.forEach((s) => applyStep(s, maxStep(s))); }
  function thaw() {
    if (!frozen || --frozen) return;
    body.classList.remove("static");
    slides.forEach((s, i) => applyStep(s, i === cur ? step : 0));
  }
  function setOverview(on) {
    if (on === isOverview()) return;
    body.classList.toggle("overview", on);
    if (on) { freeze(); layoutOverview(); slides[cur].scrollIntoView({ block: "center" }); }
    else { thaw(); body.scrollTop = 0; fit(); }
  }
  window.addEventListener("beforeprint", freeze);
  window.addEventListener("afterprint", thaw);
  if (window.matchMedia) {
    const mq = window.matchMedia("print");
    const onMq = (e) => (e.matches ? freeze() : thaw());
    if (mq.addEventListener) mq.addEventListener("change", onMq);
  }

  /* ---------- 넘기기 ---------- */
  let cur = 0, step = 0, hudTimer = 0;
  const hud = el("div"); hud.id = "hud"; body.appendChild(hud);

  /* 두 창 맞추기: 같은 주소를 두 창에 띄우면 한쪽을 넘길 때 다른 쪽도 따라감 */
  let channel = null;
  try { channel = new BroadcastChannel("deck:" + location.pathname); } catch (e) { /* file:// 등에서는 없을 수 있음 */ }
  function announce() {
    const h = "#" + (cur + 1) + (step ? "." + step : "");
    if (location.hash !== h) history.replaceState(null, "", h);
    hud.textContent = `${cur + 1} / ${slides.length}`;
    hud.style.opacity = 1;
    clearTimeout(hudTimer);
    hudTimer = setTimeout(() => { hud.style.opacity = 0; }, 1500);
    renderNotes();
    deck.dispatchEvent(new CustomEvent("deck:step", { detail: { index: cur, step, slide: slides[cur] } }));
  }
  function go(n, s, opts = {}) {
    const entering = n !== cur || opts.restart || !slides[cur].classList.contains("on");
    cur = Math.max(0, Math.min(slides.length - 1, n));
    step = Math.max(0, Math.min(maxStep(slides[cur]), s === "end" ? Infinity : s || 0));
    if (opts.restart) { slides[cur].classList.remove("on"); void slides[cur].offsetWidth; }   /* .on 에 건 등장 애니메이션을 다시 돌림 */
    slides.forEach((sl, i) => {
      sl.classList.toggle("on", i === cur);
      if (i === cur) sl.removeAttribute("aria-hidden"); else sl.setAttribute("aria-hidden", "true");
    });
    if (!frozen) {
      applyStep(slides[cur], step, !entering);
      if (entering) syncMedia(s === "end");
    }
    announce();
    if (channel && !opts.remote) channel.postMessage({ cur, step });
  }
  const next = () => (step < maxStep(slides[cur]) ? go(cur, step + 1) : cur < slides.length - 1 && go(cur + 1, 0));
  const prev = () => (step > 0 ? go(cur, step - 1) : cur > 0 && go(cur - 1, "end"));
  if (channel) channel.onmessage = (e) => { if (e.data && typeof e.data.cur === "number") go(e.data.cur, e.data.step, { remote: true }); };

  function fromHash() {
    const m = /^#(\d+)(?:\.(\d+))?$/.exec(location.hash);
    go(m ? m[1] - 1 : 0, m && m[2] ? +m[2] : 0, { restart: true, remote: true });
  }

  /* ---------- 가이드 · 도움말 ---------- */
  const guides = el("div"); guides.id = "guides";
  guides.innerHTML = '<div class="g-side"></div><div class="g-title"><span>제목 영역</span></div><div class="g-body"><span>본문 영역 · 글자 30px 이상</span></div><div class="g-foot"></div>';
  deck.appendChild(guides);

  const help = el("div"); help.id = "help"; help.setAttribute("data-no-nav", "");
  help.innerHTML = "<h2>키</h2><table>" + [
    ["→ ↓ Space PageDown", "다음 (단계가 남았으면 다음 단계)"], ["← ↑ PageUp Shift+Space", "이전"], ["Home / End", "처음 / 끝"],
    ["F", "전체 화면"], ["O", "전체 보기 (장을 누르면 그 장으로)"], ["N", "발표자 노트"], ["G", "안전영역 가이드"],
    ["R", "이 장을 처음부터 다시"], ["H", "이 도움말"], ["#7 · #7.2", "주소 끝에 붙이면 7장 · 7장 2단계로 바로"],
    ["?notes=1 · ?print=1 · ?check=1", "노트 켜고 열기 · 정지 화면(PDF용) · 덱 점검"],
  ].map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join("") + "</table>";
  body.appendChild(help);
  help.addEventListener("click", () => body.classList.remove("help-on"));

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
  }

  /* ---------- 키보드 ---------- */
  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    /* 한글 입력 상태에서는 e.key 가 "ㅐ" 나 "Process" 로 오므로, 글자 키는 자판 위치(e.code)로 읽음 */
    const k = /^Key[A-Z]$/.test(e.code) ? e.code.slice(3).toLowerCase() : e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === "Escape") { body.classList.remove("help-on", "check-on"); setOverview(false); return; }
    if (k === "o") return setOverview(!isOverview());
    if (k === "f") return toggleFullscreen();
    if (k === "g") return void body.classList.toggle("guides");
    if (k === "n") return setNotes(!notesOn());
    if (k === "h" || k === "?") return void body.classList.toggle("help-on");
    if (isOverview()) return;
    if (k === "ArrowRight" || k === "ArrowDown" || k === "PageDown" || (k === " " && !e.shiftKey)) { next(); e.preventDefault(); }
    else if (k === "ArrowLeft" || k === "ArrowUp" || k === "PageUp" || (k === " " && e.shiftKey)) { prev(); e.preventDefault(); }
    else if (k === "r") go(cur, 0, { restart: true });
    else if (k === "Home") { go(0, 0); e.preventDefault(); }
    else if (k === "End") { go(slides.length - 1, 0); e.preventDefault(); }
  });

  /* ---------- 휴대폰: 좌우로 밀기 (가로 밀기는 pointer 이벤트가 취소되므로 touch 이벤트를 씀) ---------- */
  let touch = null, lastSwipe = 0;
  window.addEventListener("touchstart", (e) => {
    touch = e.touches.length === 1 && !isOverview() ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  window.addEventListener("touchend", (e) => {
    if (!touch || !e.changedTouches.length) { touch = null; return; }
    const dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) { lastSwipe = Date.now(); if (dx < 0) next(); else prev(); }
  }, { passive: true });

  /* ---------- 클릭: 오른쪽 절반 = 다음, 왼쪽 절반 = 이전 / 전체 보기에서는 그 장으로 ---------- */
  window.addEventListener("click", (e) => {
    if (Date.now() - lastSwipe < 500) return;
    if (isOverview()) {
      const s = e.target.closest(".slide");
      if (s) { const i = slides.indexOf(s); setOverview(false); go(i, 0, { restart: true }); }
      return;
    }
    if (e.target.closest("a, button, pre, input, textarea, select, audio, video[controls], [data-no-nav]")) return;
    if (window.getSelection && String(window.getSelection())) return;
    if (e.clientX > window.innerWidth / 2) next(); else prev();
  });

  window.addEventListener("resize", fit);
  window.addEventListener("hashchange", fromHash);

  /* ---------- 시작 ---------- */
  if (query.get("notes") === "1" || (query.get("notes") == null && store.get("deck-notes") === "1")) body.classList.add("notes-on");
  fit();
  fromHash();
  if (query.get("print") === "1") freeze();

  /* 장마다 필요한 스크립트(slides.js)와 점검 도구가 쓰는 창구 */
  window.Deck = {
    slides, cfg, NEXT, notesData, maxStep, applyStep, go, next, prev, freeze, thaw,
    get index() { return cur; }, get step() { return step; },
  };
  if (query.get("check") === "1") {
    const s = el("script");
    s.src = (document.currentScript && document.currentScript.src ? document.currentScript.src.replace(/deck\.js.*$/, "") : "assets/js/") + "deck-check.js";
    body.appendChild(s);
  }
})();
