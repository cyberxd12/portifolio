(() => {
  "use strict";

  const root = document.documentElement;
  const body = document.body;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---------- Divide títulos em palavras (máscara de revelação) ---------- */
  function wrapWords(el, make) {
    let i = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.append(" ");
            else frag.append(make(part, i++));
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== "BR") {
          walk(child);
        }
      });
    };
    walk(el);
  }

  $$(".split").forEach((el) => {
    wrapWords(el, (word, i) => {
      const w = document.createElement("span");
      const inner = document.createElement("span");
      w.className = "w";
      inner.textContent = word;
      inner.style.setProperty("--i", i);
      w.append(inner);
      return w;
    });
    el.classList.add("ready");
  });

  const litEl = $("[data-lit]");
  let litWords = [];
  if (litEl) {
    wrapWords(litEl, (word) => {
      const s = document.createElement("span");
      s.className = "lw";
      s.textContent = word;
      return s;
    });
    litWords = $$(".lw", litEl);
    if (reduce) litWords.forEach((w) => w.classList.add("on"));
  }

  /* ---------- Grupos com atraso escalonado ---------- */
  $$("[data-stagger]").forEach((group) => {
    Array.from(group.children).forEach((child, i) => {
      if (!child.hasAttribute("data-reveal")) child.setAttribute("data-reveal", "");
      child.style.setProperty("--i", i);
    });
  });

  /* ---------- Contadores ---------- */
  const counters = $$("[data-count]");
  const fmt = (el, v) => String(v).padStart(+el.dataset.pad || 0, "0");
  function countUp(el) {
    if (reduce) { el.textContent = fmt(el, +el.dataset.count); return; }
    const t0 = performance.now();
    const dur = 1500;
    const step = (t) => {
      const p = clamp((t - t0) / dur);
      const target = +el.dataset.count;
      el.textContent = fmt(el, Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step);
      else el.dataset.done = "1";
    };
    requestAnimationFrame(step);
  }
  if (!reduce) counters.forEach((el) => { el.textContent = fmt(el, 0); });

  /* ---------- Revelação ao entrar na tela ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      el.classList.add("in");
      io.unobserve(el);
      [el, ...$$("[data-count]", el)].forEach((c) => {
        if (c.matches("[data-count]") && !c.dataset.started) { c.dataset.started = "1"; countUp(c); }
      });
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
  $$("[data-reveal], .split, .sectionLabel").forEach((el) => io.observe(el));
  counters.forEach((el) => { if (!el.closest("[data-reveal]")) io.observe(el); });

  /* ---------- Terminal digitado ---------- */
  const term = $("[data-type]");
  if (term && !reduce) {
    const lines = $$("p", term).map((p) => ({ p, text: p.textContent }));
    lines.forEach(({ p }) => { p.textContent = ""; });
    const caret = document.createElement("span");
    caret.className = "caret";
    let li = 0;
    const next = () => {
      if (li >= lines.length) {
        const prompt = document.createElement("p");
        prompt.className = "cmd";
        prompt.append(caret);
        term.append(prompt);
        return;
      }
      const { p, text } = lines[li++];
      if (p.classList.contains("cmd")) {
        let c = 0;
        const type = () => {
          p.textContent = text.slice(0, ++c);
          p.append(caret);
          if (c < text.length) setTimeout(type, 38 + Math.random() * 40);
          else setTimeout(next, 260);
        };
        type();
      } else {
        p.textContent = text;
        setTimeout(next, 380);
      }
    };
    setTimeout(next, 900);
  }

  /* ---------- Trilha do percurso (lateral) ---------- */
  const sections = $$("[data-section]");
  const rail = document.createElement("nav");
  rail.className = "rail";
  rail.setAttribute("aria-label", "Percurso pelo site");
  rail.innerHTML = '<ol><div class="railFill"></div>' +
    sections.map((s) => `<li><a href="#${s.id}"><i></i><span>${s.dataset.label}</span></a></li>`).join("") +
    '</ol><div class="railEnd">FIM</div>';
  body.append(rail);
  const railItems = $$("li", rail);
  const railFill = $(".railFill", rail);
  const navLinks = $$(".navLinks a");

  /* ---------- Referências usadas na rolagem ---------- */
  const progress = $(".progress");
  const nav = $(".nav");
  const heroInner = $(".heroInner");
  const expList = $(".experienceItems");
  const expFill = $(".expLine i");
  const expItems = $$(".experienceItems article");
  const projects = $("#projetos");
  const track = $(".projectTrack");
  const pmCount = $(".pmCount");
  const pmBar = $(".pmBar i");
  const projectCount = $$(".projectCard").length;
  const contactCard = $(".contactCard");

  let pinOn = false;
  let pinDist = 0;
  function layoutPin() {
    const vw = root.clientWidth;
    pinOn = !reduce && vw >= 1000 && innerHeight >= 640;
    projects.classList.toggle("pinned", pinOn);
    if (pinOn) {
      // Só fixa se cabeçalho, cards e medidor couberem inteiros na tela
      const need = $(".projectsHead").offsetHeight + track.offsetHeight + $(".projectsMeter").offsetHeight + 26 * 2 + 56 + 12;
      if (need > innerHeight) { pinOn = false; projects.classList.remove("pinned"); }
    }
    if (pinOn) {
      pinDist = Math.max(0, track.scrollWidth - vw);
      projects.style.height = `${pinDist + innerHeight}px`;
    } else {
      projects.style.height = "";
      track.style.transform = "";
    }
  }

  let lastY = scrollY;
  let velocity = 0;
  let ticking = false;
  let litCount = -1;
  let activeId = "";

  function update() {
    ticking = false;
    const y = scrollY;
    const vh = innerHeight;
    const max = root.scrollHeight - vh;
    const p = max > 0 ? clamp(y / max) : 0;

    progress.style.transform = `scaleX(${p})`;
    railFill.style.transform = `scaleY(${p})`;
    rail.classList.toggle("done", p > 0.985);
    if (pinOn) {
      const r = projects.getBoundingClientRect();
      rail.classList.toggle("away", r.top < vh * 0.3 && r.bottom > vh * 0.35);
    } else rail.classList.remove("away");

    // Navegação: some ao descer, volta ao subir
    if (y > 200 && y > lastY + 3) nav.classList.add("hide");
    else if (y < lastY - 3 || y <= 200) nav.classList.remove("hide");
    nav.classList.toggle("solid", y > 30);

    // Seção ativa → tema claro/escuro, trilha e menu
    let active = sections[0];
    sections.forEach((s) => { if (s.getBoundingClientRect().top < vh * 0.55) active = s; });
    if (active.id !== activeId) {
      activeId = active.id;
      body.classList.toggle("light", active.dataset.theme === "light");
      const idx = sections.indexOf(active);
      railItems.forEach((li, i) => {
        li.classList.toggle("active", i === idx);
        li.classList.toggle("passed", i < idx);
      });
      navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${activeId}`));
    }

    if (!reduce) {
      // Hero se afasta ao rolar
      const hp = clamp(y / vh);
      heroInner.style.transform = `translate3d(0, ${hp * -110}px, 0) scale(${1 - hp * 0.05})`;
      heroInner.style.opacity = String(1 - hp * 0.85);

      // Texto que acende palavra por palavra
      if (litEl) {
        const r = litEl.getBoundingClientRect();
        const lp = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.3));
        const n = Math.round(lp * litWords.length);
        if (n !== litCount) {
          litCount = n;
          litWords.forEach((w, i) => w.classList.toggle("on", i < n));
        }
      }

      // Linha do tempo da experiência
      if (expList) {
        const r = expList.getBoundingClientRect();
        expFill.style.transform = `scaleY(${clamp((vh * 0.6 - r.top) / r.height)})`;
        expItems.forEach((a) => a.classList.toggle("on", a.getBoundingClientRect().top < vh * 0.6));
      }

      // Projetos: rolagem horizontal fixada
      if (pinOn) {
        const r = projects.getBoundingClientRect();
        const pp = pinDist > 0 ? clamp(-r.top / pinDist) : 0;
        track.style.transform = `translate3d(${-pp * pinDist}px, 0, 0)`;
        pmBar.style.transform = `scaleX(${pp})`;
        pmCount.textContent = `${String(Math.min(projectCount, 1 + Math.floor(pp * projectCount))).padStart(2, "0")} / ${String(projectCount).padStart(2, "0")}`;
      }

      // Contato: o cartão se expande até ocupar a tela
      const cr = contactCard.getBoundingClientRect();
      const cp = clamp((vh - cr.top) / (vh * 0.8));
      const radius = (1 - cp) * 48;
      contactCard.style.transform = `scale(${0.9 + cp * 0.1})`;
      contactCard.style.borderRadius = `${radius}px ${radius}px 0 0`;
    } else {
      expItems.forEach((a) => a.classList.add("on"));
      if (expFill) expFill.style.transform = "scaleY(1)";
    }

    velocity = y - lastY;
    lastY = y;
  }

  const requestUpdate = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener("scroll", requestUpdate, { passive: true });
  addEventListener("resize", () => { layoutPin(); requestUpdate(); });
  layoutPin();
  update();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { layoutPin(); requestUpdate(); });
  addEventListener("load", () => { layoutPin(); requestUpdate(); });

  /* ---------- Faixas de texto que reagem à rolagem ---------- */
  const rows = $$(".mTrack").map((el, i) => ({ el, dir: i % 2 ? 1 : -1, x: 0, w: 0 }));
  if (rows.length && !reduce) {
    const measure = () => rows.forEach((r) => { r.w = r.el.scrollWidth / 2; if (r.dir > 0) r.x = -r.w; });
    measure();
    addEventListener("resize", measure);
    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe($(".marquee"));
    let boost = 0;
    const loop = () => {
      boost += (Math.min(Math.abs(velocity), 60) - boost) * 0.08;
      velocity *= 0.9;
      if (visible) {
        rows.forEach((r) => {
          r.x += r.dir * (0.6 + boost * 0.35);
          if (r.dir < 0 && r.x <= -r.w) r.x += r.w;
          if (r.dir > 0 && r.x >= 0) r.x -= r.w;
          r.el.style.transform = `translate3d(${r.x}px, 0, 0)`;
        });
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /* ---------- Interações com o mouse ---------- */
  if (finePointer && !reduce) {
    const hero = $(".hero");
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty("--mx", `${e.clientX - r.left}px`);
      hero.style.setProperty("--my", `${e.clientY - r.top}px`);
    });

    const cursor = document.createElement("div");
    cursor.className = "cursor";
    cursor.setAttribute("aria-hidden", "true");
    cursor.innerHTML = "<span>Abrir ↗</span>";
    body.append(cursor);
    let mx = -100, my = -100, cx = -100, cy = -100;
    addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; cursor.classList.add("on"); });
    document.addEventListener("pointerleave", () => cursor.classList.remove("on"));
    addEventListener("pointerover", (e) => {
      const t = e.target instanceof Element ? e.target : null;
      cursor.classList.toggle("view", !!(t && t.closest(".projectCard")));
      cursor.classList.toggle("hover", !!(t && t.closest("a, button") && !t.closest(".projectCard")));
    });
    const follow = () => {
      cx += (mx - cx) * 0.18;
      cy += (my - cy) * 0.18;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);

    // Botões magnéticos
    $$(".magnetic").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
      });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    });

    // Inclinação 3D dos cards
    $$(".projectCard").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${py * -7}deg) rotateY(${px * 9}deg) translateY(-6px)`;
      });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    });
  }

  /* ---------- Número de repositórios ao vivo (API do GitHub) ---------- */
  fetch("https://api.github.com/users/cyberxd12")
    .then((r) => (r.ok ? r.json() : null))
    .then((u) => {
      if (!u || !Number.isInteger(u.public_repos)) return;
      $$("[data-repo-count]").forEach((el) => {
        if (el.hasAttribute("data-count")) {
          el.dataset.count = u.public_repos;
          if (el.dataset.done || reduce) el.textContent = u.public_repos;
        } else {
          el.textContent = u.public_repos;
        }
      });
    })
    .catch(() => {});

  window.__pf = true;
})();
