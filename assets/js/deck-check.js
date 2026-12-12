/* =========================================================================
   deck-check.js: 덱 점검. 주소에 ?check=1 을 붙이면 deck.js 가 불러옵니다.

   모든 장을 "마지막 단계의 정지 화면"으로 놓고 실제 배치를 재서 알려 줍니다.
     오류  무대 밖으로 나감 · 아래 띠 침범 · 한 줄 글자가 상자를 넘음(제목 등) · 코드가 잘림 · 이미지 못 불러옴
           data-at 이 data-steps 보다 큼
     주의  좌우 여백 침범 · 글자가 기준(30px)보다 작음 (출처 줄 · 표시줄 · 쪽 번호는 24px 까지) · 대본의 [다음] 수와 단계 수가 다름 · alt 없는 이미지
     참고  대본 없음

   일부러 여백 밖으로 내보낸 요소에는 data-bleed 를 붙이면 넘침 검사에서 빠집니다.
   결과는 화면 표, 콘솔, window.__deckCheck (자동 확인용) 세 곳에 나옵니다.
   ========================================================================= */
(() => {
  "use strict";
  const D = window.Deck;
  const root = getComputedStyle(document.documentElement);
  const px = (name, d) => parseFloat(root.getPropertyValue(name)) || d;
  const SIDE = px("--side", 100), FOOT = px("--foot-y", 1000);
  const MIN = parseFloat(D.cfg.minFont) || 30;      /* 본문 하한 (1280 기준 20px) */
  const MIN_AUX = 24;                                /* 출처 줄 하한 (1280 기준 16px) */
  const W = 1920, H = 1080, EPS = 1;
  const deck = document.getElementById("deck");

  function run() {
    const issues = [];
    const add = (i, level, msg, node) => issues.push({ slide: i + 1, level, msg, node: node ? label(node) : "" });
    const label = (n) => n.tagName.toLowerCase() + (n.className && typeof n.className === "string" ? "." + n.className.trim().split(/\s+/).join(".") : "");
    const clip = (t) => { t = t.replace(/\s+/g, " ").trim(); return t.length > 24 ? t.slice(0, 24) + "..." : t; };

    D.freeze();
    const savedTransform = deck.style.transform;
    deck.style.transform = "none";               /* 무대 좌표 = 화면 좌표가 되도록 */

    D.slides.forEach((s, i) => {
      const wasOn = s.classList.contains("on");
      s.classList.add("on");                       /* 표지 · 간지는 .on 일 때 flex 라서 클래스로 켬 */
      const bleedSlide = s.matches(".photo");
      const footFree = s.matches(".cover, .closing");   /* 표지 · 마무리는 아래 줄(연사)이 맨 아래까지 내려감 */

      /* 단계 수 */
      const maxAt = Math.max(0, ...[...s.querySelectorAll("[data-at]")].map((e) => parseInt(e.dataset.at, 10) || 0));
      if (s.hasAttribute("data-steps") && maxAt > D.maxStep(s)) add(i, "err", `data-at="${maxAt}" 이 data-steps="${s.dataset.steps}" 보다 큼 → 그 요소는 끝내 안 나타남`);

      /* 대본 */
      const segs = D.notesData[i];
      const hasNotes = segs.some((g) => g.length);
      if (!hasNotes) { if (!s.matches(".cover, .chapter, .closing, .photo")) add(i, "info", "대본 없음"); }
      else if (segs.length - 1 !== D.maxStep(s)) add(i, "warn", `대본의 ${D.NEXT} ${segs.length - 1}개 ≠ 단계 ${D.maxStep(s)}개 → 노트 강조가 화면과 어긋남`);

      /* 배치와 글자 크기: 안 보이는 가지는 건너뛰고, 넘친 요소는 가장 바깥 것만 보고 */
      const walk = (e, flagged) => {
        if (e.matches(".notes, .foot, .tracker, .pageno, script, style, br") || e.hasAttribute("data-bleed")) return;
        const cs = getComputedStyle(e);
        if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) return;
        let r = e.getBoundingClientRect();
        const has = r.width > 0 && r.height > 0;
        let f = flagged;
        const own = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent).join(" ");

        /* 줄바꿈 없는 글자(제목 · 이름 · 꼬리표)는 상자보다 길어도 상자 크기가 안 변함 → 글자 자체의 범위를 잼 */
        if (has && own && !(e instanceof SVGElement)) {
          const range = document.createRange();
          range.selectNodeContents(e);
          const t = range.getBoundingClientRect();
          if (cs.whiteSpace.startsWith("nowrap") && cs.display !== "inline" && t.width > r.width + EPS) {
            add(i, "err", `한 줄 글자가 상자를 넘음 (글자 ${Math.round(t.width)}px > 상자 ${Math.round(r.width)}px): “${clip(own)}”`, e);
            f = true;
          }
          if (t.width > 0) r = { left: Math.min(r.left, t.left), top: Math.min(r.top, t.top), right: Math.max(r.right, t.right), bottom: Math.max(r.bottom, t.bottom), width: r.width, height: r.height };
        }

        if (has && !bleedSlide && !f) {
          if (r.left < -EPS || r.top < -EPS || r.right > W + EPS || r.bottom > H + EPS) { add(i, "err", `무대 밖으로 나감 (x ${Math.round(r.left)}~${Math.round(r.right)}, y ${Math.round(r.top)}~${Math.round(r.bottom)})`, e); f = true; }
          else if (r.bottom > FOOT + EPS && !footFree && !e.closest(".src")) { add(i, "err", `아래 띠 침범: 아래쪽 y ${Math.round(r.bottom)} > ${FOOT}`, e); f = true; }
          else if (r.left < SIDE - EPS || r.right > W - SIDE + EPS) { add(i, "warn", `좌우 여백 침범 (x ${Math.round(r.left)}~${Math.round(r.right)})`, e); f = true; }
        }
        if (has && e.matches(".code") && (e.scrollHeight > e.clientHeight + EPS || e.scrollWidth > e.clientWidth + EPS)) add(i, "err", "코드가 잘림 (줄을 줄이거나 나누기)", e);

        if (e.tagName === "IMG") {
          if (e.complete && e.naturalWidth === 0) add(i, "err", "이미지 못 불러옴: " + e.getAttribute("src"), e);
          if (!e.hasAttribute("alt")) add(i, "warn", "alt 없는 이미지: " + e.getAttribute("src"), e);
          return;
        }
        if (e instanceof SVGSVGElement) {
          /* SVG 안 글자는 viewBox 축척을 곱해야 실제 크기가 나옴. 하한은 본문보다 3px 낮게(27px) */
          const vb = e.viewBox.baseVal;
          const k = vb && vb.width ? r.width / vb.width : 1;
          e.querySelectorAll("text").forEach((t) => {
            const fs = parseFloat(getComputedStyle(t).fontSize) * k;
            if (t.textContent.trim() && fs < MIN - 3 - 0.5) add(i, "warn", `작은 글자 ${fs.toFixed(0)}px (SVG): “${clip(t.textContent)}”`, t);
          });
          return;
        }
        if (has && own && parseFloat(cs.fontSize) < (e.closest(".src") ? MIN_AUX : MIN) - 0.5) add(i, "warn", `작은 글자 ${parseFloat(cs.fontSize).toFixed(0)}px: “${clip(own)}”`, e);
        for (const c of e.children) walk(c, f);
      };
      for (const c of s.children) walk(c, false);

      if (!wasOn) s.classList.remove("on");
    });

    deck.style.transform = savedTransform;
    D.thaw();

    const count = (lv) => issues.filter((x) => x.level === lv).length;
    const summary = { slides: D.slides.length, err: count("err"), warn: count("warn"), info: count("info") };
    window.__deckCheck = { summary, issues };
    console.log("[deck-check]", summary);
    if (issues.length) console.table(issues);
    render(summary, issues);
  }

  function render(summary, issues) {
    let box = document.getElementById("check");
    if (!box) { box = document.createElement("div"); box.id = "check"; box.setAttribute("data-no-nav", ""); document.body.appendChild(box); }
    const name = { err: "오류", warn: "주의", info: "참고" };
    const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
    box.innerHTML =
      `<h2>덱 점검: ${summary.slides}장 · 오류 ${summary.err} · 주의 ${summary.warn} · 참고 ${summary.info}</h2>` +
      (issues.length
        ? "<table><tr><th>장</th><th>수준</th><th>내용</th><th>요소</th></tr>" + issues.map((x) =>
            `<tr class="${x.level}"><td><a href="#${x.slide}">${x.slide}</a></td><td>${name[x.level]}</td><td>${esc(x.msg)}</td><td>${esc(x.node)}</td></tr>`).join("") + "</table>"
        : '<p class="ok">걸리는 것이 없습니다.</p>') +
      '<p style="margin-top:20px;color:#888">장 번호를 누르면 그 장으로 갑니다 · Esc 로 닫기 · 일부러 내보낸 요소는 data-bleed</p>';
    box.addEventListener("click", (e) => { if (e.target.closest("a")) document.body.classList.remove("check-on"); });
    document.body.classList.add("check-on");
  }

  const ready = () => (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(run);
  if (document.readyState === "complete") ready(); else window.addEventListener("load", ready);
})();
