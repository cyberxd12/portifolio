/* Mini-história do percurso.
   Um personagem em pixel art coda no canto da tela. A cada seção alcançada
   ele conta o que está escrevendo, e blocos saem do monitor dele e voam até
   o título da seção no site. Personagem original (não pertence a nenhum jogo). */
(() => {
  "use strict";

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const STORE = "lf-story-hidden";
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  /* ---------- Roteiro: uma cena por seção ---------- */
  const BEATS = {
    inicio: { file: "ola.py", say: "Olá! Vou montar este site enquanto você rola.", done: "✓ tudo pronto para começar", target: "#inicio h1" },
    sobre: { file: "perfil.md", say: "Escrevendo meu perfil...", done: "✓ perfil publicado", target: "#sobre h2" },
    experiencia: { file: "estagio.log", say: "Registrando a experiência. Café na mão!", done: "✓ experiência no ar", target: "#experiencia h2" },
    projetos: { file: "projetos/", say: "Compilando 6 projetos...", done: "✓ build concluído", target: "#projetos h2" },
    habilidades: { file: "stack.txt", say: "Carregando a stack...", done: "✓ stack carregada", target: "#habilidades h2" },
    formacao: { file: "diploma.md", say: "Estudar também é codar.", done: "✓ capelo equipado", target: "#formacao .educationList" },
    contato: { file: "contato.sh", say: "Fim do percurso! Bora conversar?", done: "✓ obrigado pela visita!", target: "#contato h2", finale: true },
  };
  const ORDER = Object.keys(BEATS);
  const TIPS = ["Psiu! Passe o mouse nos projetos.", "Eu rodo em 60 fps, sabia?", "Clique em Contato, eu respondo!", "Esse café já esfriou..."];

  /* ---------- Elementos ---------- */
  const box = document.createElement("aside");
  box.className = "story";
  box.setAttribute("aria-label", "Mini-história: personagem programando o site");
  box.innerHTML =
    '<div class="storyBubble" role="status" aria-live="polite"><b></b><span></span></div>' +
    '<div class="storyPanel"><canvas width="48" height="34"></canvas>' +
    '<button class="storyClose" type="button" aria-label="Esconder a mini-história">×</button></div>' +
    '<button class="storyOpen" type="button" aria-label="Mostrar a mini-história">▸ história</button>';
  document.body.append(box);
  const canvas = box.querySelector("canvas");
  const g = canvas.getContext("2d");
  const bubble = box.querySelector(".storyBubble");
  const bubbleFile = bubble.querySelector("b");
  const bubbleText = bubble.querySelector("span");
  if (!g) return;

  const fx = document.createElement("canvas");
  fx.className = "storyFx";
  fx.setAttribute("aria-hidden", "true");
  document.body.append(fx);
  const f = fx.getContext("2d");

  let hidden = false;
  try { hidden = localStorage.getItem(STORE) === "1"; } catch (e) { /* sem acesso ao storage */ }
  box.classList.toggle("min", hidden);
  box.querySelector(".storyClose").addEventListener("click", () => setHidden(true));
  box.querySelector(".storyOpen").addEventListener("click", () => setHidden(false));
  function setHidden(v) {
    hidden = v;
    box.classList.toggle("min", v);
    try { localStorage.setItem(STORE, v ? "1" : "0"); } catch (e) { /* ignora */ }
  }

  /* ---------- Estado do personagem ---------- */
  const state = {
    reached: -1,      // índice da seção mais avançada já alcançada
    typing: 0.25,     // intensidade da digitação (0 a 1)
    wave: 0,          // ms restantes de aceno
    finale: false,
    blink: 0,
    flash: 0,         // brilho do monitor ao "enviar" blocos
    frame: 0,
  };

  /* ---------- Código na tela do monitor ---------- */
  const CODE_COLORS = ["#c8e94d", "#8bb8ff", "#ff5c35", "#e9e6dd", "#77736b", "#d7a7ff"];
  const makeLine = () => {
    const segs = [];
    let x = Math.floor(rand(0, 4));
    const indent = x;
    while (x < 14) {
      const len = Math.floor(rand(2, 5));
      segs.push({ x, len: Math.min(len, 15 - x), c: pick(CODE_COLORS) });
      x += len + 1;
      if (Math.random() < 0.3) break;
    }
    return { segs, total: segs.reduce((m, s) => Math.max(m, s.x + s.len), indent), typed: 0 };
  };
  let lines = [makeLine(), makeLine(), makeLine()];
  lines.forEach((l) => { l.typed = l.total; });
  lines.push(makeLine());

  /* ---------- Desenho da cena (48 x 34 pixels) ---------- */
  const C = {
    wall: "#161614", floor: "#232320", desk: "#a56d47", deskD: "#7a4a2e", chair: "#3a3a3a", chairD: "#2a2a2a",
    mon: "#2a2c33", screen: "#0b0d10", key: "#5b5e66", hoodie: "#ff5c35", hoodieD: "#d9431f", pants: "#26324a",
    shoe: "#111111", skin: "#e3a982", skinD: "#c98d68", hair: "#3b2a20", eye: "#1a1a1a", cap: "#3d3d48", capTop: "#5a5a68", tassel: "#c8e94d",
    mug: "#e9e6dd",
  };
  const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  function drawScene() {
    const t = state.frame;
    const lvl = state.reached;
    px(0, 0, 48, 34, C.wall);
    // janela com céu ao fundo
    px(2, 2, 10, 7, "#1f2a3a"); px(2, 5, 10, 1, "#161614"); px(6, 2, 1, 7, "#161614");
    if (t % 40 < 20) px(9, 3, 1, 1, "#e9e6dd"); else px(4, 6, 1, 1, "#e9e6dd");
    px(0, 32, 48, 2, C.floor);

    // mesa
    px(15, 18, 33, 2, C.desk); px(15, 20, 33, 1, C.deskD);
    px(17, 21, 2, 11, C.deskD); px(44, 21, 2, 11, C.deskD);

    // monitor
    px(24, 3, 18, 13, C.mon);
    px(25, 4, 16, 10, state.flash > 0 ? "#2b2f38" : C.screen);
    px(31, 16, 4, 1, C.mon); px(28, 17, 10, 1, "#3a3d46");
    px(40, 14, 1, 1, "#39d07a"); // LED
    // código: últimas 4 linhas
    const vis = lines.slice(-4);
    vis.forEach((l, i) => {
      const y = 5 + i * 2;
      l.segs.forEach((s) => {
        const shown = Math.max(0, Math.min(s.len, l.typed - s.x));
        if (shown > 0) px(25 + s.x, y, shown, 1, s.c);
      });
      if (i === vis.length - 1 && t % 6 < 3) px(25 + Math.min(15, l.typed), y, 1, 1, "#ff5c35");
    });

    // teclado
    px(18, 17, 8, 1, C.key);

    // caneca de café (a partir da Experiência)
    if (lvl >= ORDER.indexOf("experiencia")) {
      px(43, 15, 3, 3, C.mug); px(46, 16, 1, 1, C.mug); px(43, 15, 3, 1, "#6b4a2e");
      if (t % 8 < 4) px(44, 13, 1, 1, "rgba(233,230,221,.45)"); else px(45, 12, 1, 1, "rgba(233,230,221,.35)");
    }

    // cadeira
    px(1, 22, 12, 2, C.chair); px(1, 11, 2, 11, C.chair); px(6, 24, 2, 7, C.chairD); px(3, 31, 8, 1, C.chairD);

    // personagem (de perfil, virado para o monitor)
    px(6, 20, 8, 2, C.pants);           // coxa
    px(12, 22, 3, 8, C.pants);          // canela
    px(12, 30, 5, 2, C.shoe);           // tênis
    px(4, 11, 8, 10, C.hoodie);         // moletom
    px(4, 11, 2, 10, C.hoodieD);
    px(10, 12, 1, 3, "#f1eee6");        // cordão do capuz
    px(7, 10, 3, 1, C.skinD);           // pescoço
    px(5, 2, 8, 8, C.skin);             // cabeça
    px(5, 1, 8, 2, C.hair);             // cabelo
    px(5, 3, 3, 5, C.hair);
    px(8, 5, 1, 2, C.skinD);            // orelha
    const blinking = state.blink > 0;
    px(11, 5, 1, 2, blinking ? C.skinD : C.eye);
    px(11, 8, 2, 1, state.wave > 0 || state.finale ? "#8a3b2a" : C.skinD); // boca

    // capelo de formatura (a partir da Formação)
    if (lvl >= ORDER.indexOf("formacao")) {
      px(3, 0, 12, 1, C.capTop); px(5, 1, 8, 1, C.cap);
      px(14, 1, 1, 3, C.tassel);
    }

    if (state.wave > 0 || state.finale) {
      // acenando
      const off = t % 4 < 2 ? 0 : 1;
      px(10, 12, 3, 2, C.hoodieD);       // ombro
      px(13, 8, 2, 5, C.hoodie);         // braço erguido
      px(14 + off, 4, 2, 4, C.hoodie);
      px(14 + off, 2, 2, 2, C.skin);     // mão acenando
    } else {
      // digitando
      const off = state.typing > 0.5 ? (t % 2) : (t % 6 < 3 ? 0 : 1);
      px(8, 12, 3, 4, C.hoodieD);
      px(10, 15, 8, 2, C.hoodie);
      px(18, 15 + off, 2, 2, C.skin);
    }

  }

  /* ---------- Balão de fala ---------- */
  let typeTimer = 0;
  let hideTimer = 0;
  function say(file, text, autoHide = 4200) {
    clearInterval(typeTimer);
    clearTimeout(hideTimer);
    bubbleFile.textContent = file ? `> ${file}` : "";
    bubble.classList.add("on");
    if (reduce) {
      bubbleText.textContent = text;
    } else {
      let i = 0;
      bubbleText.textContent = "";
      typeTimer = setInterval(() => {
        bubbleText.textContent = text.slice(0, ++i);
        if (i >= text.length) clearInterval(typeTimer);
      }, 28);
    }
    if (autoHide) hideTimer = setTimeout(() => bubble.classList.remove("on"), autoHide);
  }

  /* ---------- Blocos voando do monitor até o site ---------- */
  const blocks = [];
  const sparks = [];
  let fxRunning = false;
  let fxW = 0;
  let fxH = 0;
  function sizeFx() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    fxW = innerWidth;
    fxH = innerHeight;
    fx.width = Math.round(fxW * dpr);
    fx.height = Math.round(fxH * dpr);
    f.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  sizeFx();
  addEventListener("resize", sizeFx);

  function screenOrigin() {
    const r = canvas.getBoundingClientRect();
    const s = r.width / 48;
    return { x: r.left + 33 * s, y: r.top + 9 * s, s };
  }

  function launch(targetEl, count = 14) {
    if (reduce || hidden || !targetEl) return;
    const o = screenOrigin();
    const tr = targetEl.getBoundingClientRect();
    const tx0 = Math.max(16, Math.min(fxW - 16, tr.left));
    const tx1 = Math.max(16, Math.min(fxW - 16, tr.left + Math.min(tr.width, 520)));
    const ty = Math.max(24, Math.min(fxH - 24, tr.top + Math.min(tr.height, 120) / 2));
    const now = performance.now();
    let notified = false;
    for (let i = 0; i < count; i++) {
      const tx = rand(tx0, tx1);
      blocks.push({
        sx: o.x + rand(-6, 6), sy: o.y + rand(-4, 4),
        tx, ty: ty + rand(-18, 18),
        cx: (o.x + tx) / 2 + rand(-80, 80), cy: Math.min(o.y, ty) - rand(120, 260),
        t0: now + i * 45, dur: rand(850, 1250),
        size: Math.round(rand(5, 10)), color: pick(CODE_COLORS), rot: rand(0, Math.PI), spin: rand(-6, 6),
        onArrive: () => {
          if (notified) return;
          notified = true;
          targetEl.classList.remove("delivered");
          void targetEl.offsetWidth;
          targetEl.classList.add("delivered");
        },
      });
    }
    state.flash = 6;
    startFx();
  }

  function confetti() {
    if (reduce || hidden) return;
    const o = screenOrigin();
    for (let i = 0; i < 60; i++) {
      sparks.push({ x: o.x, y: o.y, vx: rand(-11, 3), vy: rand(-15, -5), g: 0.38, life: rand(1600, 2600), born: performance.now(), size: Math.round(rand(4, 9)), color: pick(CODE_COLORS), rot: rand(0, 3), spin: rand(-8, 8) });
    }
    startFx();
  }

  function burst(x, y, color) {
    for (let i = 0; i < 4; i++) {
      sparks.push({ x, y, vx: rand(-3, 3), vy: rand(-4, -1), g: 0.25, life: rand(350, 600), born: performance.now(), size: 3, color, rot: 0, spin: 0 });
    }
  }

  function drawSquare(x, y, size, color, rot, alpha = 1) {
    f.save();
    f.globalAlpha = alpha;
    f.translate(Math.round(x), Math.round(y));
    f.rotate(rot);
    f.fillStyle = color;
    f.fillRect(-size / 2, -size / 2, size, size);
    f.fillStyle = "rgba(0,0,0,.25)";
    f.fillRect(-size / 2, size / 2 - 2, size, 2); // sombra para parecer bloco
    f.restore();
  }

  function startFx() {
    if (fxRunning) return;
    fxRunning = true;
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(3, (now - last) / 16.67);
      last = now;
      f.clearRect(0, 0, fxW, fxH);
      for (let i = blocks.length - 1; i >= 0; i--) {
        const b = blocks[i];
        const p = (now - b.t0) / b.dur;
        if (p < 0) continue;
        if (p >= 1) {
          burst(b.tx, b.ty, b.color);
          b.onArrive();
          blocks.splice(i, 1);
          continue;
        }
        const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const x = (1 - e) * (1 - e) * b.sx + 2 * (1 - e) * e * b.cx + e * e * b.tx;
        const y = (1 - e) * (1 - e) * b.sy + 2 * (1 - e) * e * b.cy + e * e * b.ty;
        drawSquare(x, y, b.size * (0.6 + 0.4 * Math.sin(p * Math.PI) + 0.3), b.color, b.rot + p * b.spin);
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        const age = now - s.born;
        if (age > s.life) { sparks.splice(i, 1); continue; }
        s.vy += s.g * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += s.spin * 0.02 * dt;
        drawSquare(s.x, s.y, s.size, s.color, s.rot, 1 - age / s.life);
      }
      if (blocks.length || sparks.length) requestAnimationFrame(loop);
      else { f.clearRect(0, 0, fxW, fxH); fxRunning = false; }
    };
    requestAnimationFrame(loop);
  }

  /* ---------- Execução das cenas ---------- */
  let playing = false;
  let pending = null;

  function play(id) {
    const beat = BEATS[id];
    if (!beat) return;
    if (playing) { pending = id; return; }
    playing = true;
    state.typing = 1;
    say(beat.file, beat.say, 0);
    lines.push(makeLine());
    const target = document.querySelector(beat.target);
    setTimeout(() => {
      launch(target, beat.finale ? 10 : 14);
      if (beat.finale) { state.finale = true; setTimeout(confetti, 900); }
    }, reduce ? 0 : 900);
    setTimeout(() => {
      say(beat.file, beat.done, beat.finale && innerWidth > 680 ? 0 : 3800);
      state.typing = 0.25;
      playing = false;
      if (pending) { const next = pending; pending = null; play(next); }
    }, reduce ? 300 : 2600);
  }

  /* ---------- Acompanha o percurso ---------- */
  const sections = Array.from(document.querySelectorAll("[data-section]"));
  let ticking = false;
  function check() {
    ticking = false;
    let idx = 0;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.55) idx = i; });
    const id = sections[idx] && sections[idx].id;
    const order = ORDER.indexOf(id);
    if (order > state.reached) {
      // ao pular várias seções (clique no menu), toca só a mais recente
      state.reached = order;
      play(id);
    }
    state.finale = state.reached === ORDER.length - 1 && id === "contato";
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(check); } }, { passive: true });

  // Clicar no personagem: ele acena e dá uma dica
  canvas.addEventListener("click", () => {
    state.wave = 1500;
    say("", pick(TIPS), 2600);
  });

  /* ---------- Animação do personagem (ritmo de pixel art) ---------- */
  function tick() {
    state.frame++;
    if (state.blink > 0) state.blink--;
    else if (Math.random() < 0.02) state.blink = 2;
    if (state.flash > 0) state.flash--;
    if (state.wave > 0) state.wave -= 110;
    const cur = lines[lines.length - 1];
    if (Math.random() < state.typing) cur.typed++;
    if (cur.typed > cur.total + 2) {
      lines.push(makeLine());
      if (lines.length > 12) lines = lines.slice(-6);
    }
    drawScene();
  }

  drawScene();
  if (reduce) {
    // movimento reduzido: cena parada, redesenhada só quando a história avança
    const redraw = () => drawScene();
    addEventListener("scroll", () => requestAnimationFrame(redraw), { passive: true });
  } else {
    setInterval(tick, 110);
  }

  setTimeout(() => { check(); if (state.reached < 0) { state.reached = 0; play("inicio"); } }, reduce ? 0 : 1800);
})();
