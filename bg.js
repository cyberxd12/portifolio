/* Fundo animado: rede de dados.
   Pontos flutuam e se ligam quando ficam próximos; pacotes de dados
   (pontos laranja) percorrem as ligações. Reage ao mouse e à rolagem
   e acompanha o tema escuro/claro do site. */
(() => {
  "use strict";

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.className = "bgNet";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);

  const DARK = [241, 238, 230];
  const LIGHT = [14, 14, 13];
  const ACCENT = "255, 92, 53";
  const MOUSE_RADIUS = 170;
  const MAX_PACKETS = 7;

  let w = 0;
  let h = 0;
  let linkDist = 140;
  let nodes = [];
  let packets = [];
  const color = DARK.slice();
  const mouse = { x: 0, y: 0, active: false };
  let lastScroll = scrollY;

  const rand = (a, b) => a + Math.random() * (b - a);
  const isLight = () => document.body.classList.contains("light");

  function makeNode(x, y) {
    const z = rand(0.45, 1); // profundidade: afeta tamanho, brilho e velocidade
    const angle = rand(0, Math.PI * 2);
    const speed = rand(0.1, 0.3) * z;
    return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, z, r: rand(0.9, 2) * z };
  }

  function resize() {
    const prevW = w || innerWidth;
    const prevH = h || innerHeight;
    w = innerWidth;
    h = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    linkDist = w < 700 ? 115 : 145;
    const count = Math.round(Math.min(120, Math.max(w < 700 ? 46 : 30, (w * h) / 13000)));
    nodes.forEach((n) => { n.x *= w / prevW; n.y *= h / prevH; });
    while (nodes.length < count) nodes.push(makeNode(rand(0, w), rand(0, h)));
    nodes.length = count;
    packets = [];
  }

  function neighborOf(a, exclude) {
    const L2 = (linkDist * 0.9) ** 2;
    const start = Math.floor(Math.random() * nodes.length);
    for (let k = 0; k < nodes.length; k++) {
      const b = nodes[(start + k) % nodes.length];
      if (b === a || b === exclude) continue;
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      if (dx * dx + dy * dy < L2) return b;
    }
    return null;
  }

  function spawnPacket() {
    const a = nodes[Math.floor(Math.random() * nodes.length)];
    const b = a && neighborOf(a);
    if (b) packets.push({ a, b, t: 0, speed: rand(0.012, 0.022) });
  }

  function step(dt) {
    // Rolagem empurra a rede (efeito de profundidade)
    const ds = Math.max(-60, Math.min(60, scrollY - lastScroll));
    lastScroll = scrollY;

    // Cor acompanha a troca de tema do site
    const target = isLight() ? LIGHT : DARK;
    for (let i = 0; i < 3; i++) color[i] += (target[i] - color[i]) * Math.min(1, 0.06 * dt);

    const margin = 20;
    for (const n of nodes) {
      n.x += n.vx * dt;
      n.y += n.vy * dt - ds * 0.12 * n.z;
      if (mouse.active) {
        const dx = n.x - mouse.x;
        const dy = n.y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < MOUSE_RADIUS * MOUSE_RADIUS && d2 > 1) {
          const d = Math.sqrt(d2);
          const f = (1 - d / MOUSE_RADIUS) * 0.7 * dt;
          n.x += (dx / d) * f;
          n.y += (dy / d) * f;
        }
      }
      if (n.x < -margin) n.x = w + margin; else if (n.x > w + margin) n.x = -margin;
      if (n.y < -margin) n.y = h + margin; else if (n.y > h + margin) n.y = -margin;
    }

    // Pacotes de dados seguem de nó em nó
    if (packets.length < MAX_PACKETS && Math.random() < 0.04 * dt) spawnPacket();
    const L2 = linkDist * linkDist;
    packets = packets.filter((p) => {
      const dx = p.a.x - p.b.x;
      const dy = p.a.y - p.b.y;
      if (dx * dx + dy * dy > L2) return false; // ligação desfeita
      p.t += p.speed * dt;
      if (p.t < 1) return true;
      if (Math.random() < 0.65) {
        const next = neighborOf(p.b, p.a);
        if (next) { p.a = p.b; p.b = next; p.t = 0; return true; }
      }
      return false;
    });
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const rgb = color.map(Math.round).join(",");
    const light = isLight();
    const lineAlpha = light ? 0.16 : 0.27;
    const dotAlpha = light ? 0.4 : 0.65;
    const L = linkDist;
    const L2 = L * L;

    ctx.lineWidth = 1;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 >= L2) continue;
        const alpha = (1 - Math.sqrt(d2) / L) * lineAlpha * Math.min(a.z, b.z);
        ctx.strokeStyle = `rgba(${rgb},${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    // Ligações com o cursor
    if (mouse.active) {
      for (const n of nodes) {
        const d = Math.hypot(n.x - mouse.x, n.y - mouse.y);
        if (d > MOUSE_RADIUS + 40) continue;
        ctx.strokeStyle = `rgba(${ACCENT},${((1 - d / (MOUSE_RADIUS + 40)) * 0.45).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(mouse.x, mouse.y);
        ctx.lineTo(n.x, n.y);
        ctx.stroke();
      }
    }

    for (const n of nodes) {
      ctx.fillStyle = `rgba(${rgb},${(dotAlpha * n.z).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const p of packets) {
      const x = p.a.x + (p.b.x - p.a.x) * p.t;
      const y = p.a.y + (p.b.y - p.a.y) * p.t;
      ctx.fillStyle = `rgba(${ACCENT},.18)`;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgb(${ACCENT})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  resize();

  if (reduce) {
    // Movimento reduzido: rede estática, redesenhada só quando necessário
    const still = () => {
      const target = isLight() ? LIGHT : DARK;
      for (let i = 0; i < 3; i++) color[i] = target[i];
      draw();
    };
    still();
    addEventListener("resize", () => { resize(); still(); });
    new MutationObserver(still).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    return;
  }

  addEventListener("resize", resize);
  if (finePointer) {
    addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; }, { passive: true });
    document.addEventListener("pointerleave", () => { mouse.active = false; });
  }

  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(3, (now - last) / 16.67); // mesma velocidade em telas de 60 ou 120 Hz
    last = now;
    step(dt);
    draw();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();
