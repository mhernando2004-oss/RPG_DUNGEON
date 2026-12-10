/* =====================================================================
   EFECTOS ESPECIALES DE COMBATE (VFX)
   ---------------------------------------------------------------------
   · Tajos: fotogramas de barrido remodelados (atlas «tajo_<juego>_<n>»)
     tendidos sobre el plano del suelo y girados hacia donde apuntas.
   · Impactos (estrella + anillo), destellos, columnas de luz, runas en
     el suelo, grietas y quemaduras que se desvanecen.
   Todo se dibuja desde Accion (trazos) y viaja por la red como el resto.
   ===================================================================== */
const VFX = {
  /** Juego de color de tajo más cercano al color del golpe */
  juegoTajo(color) {
    const c = String(color || '#ffffff').replace('#', '');
    const r = parseInt(c.slice(0, 2), 16) / 255, g = parseInt(c.slice(2, 4), 16) / 255, b = parseInt(c.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    if (max - min < 0.12) return 'acero';
    let h;
    if (max === r) h = ((g - b) / (max - min) + 6) % 6; else if (max === g) h = (b - r) / (max - min) + 2; else h = (r - g) / (max - min) + 4;
    h *= 60;
    if (h < 18 || h >= 330) return 'sangre';
    if (h < 70) return 'acero';
    if (h < 165) return 'naturaleza';
    if (h < 250) return 'arcano';
    return 'sombra';
  },

  /** Tajo con sprite sobre el suelo. Devuelve false si no hay atlas (se usa el trazo vectorial) */
  tajo(ctx, tr, cam) {
    const info = typeof ATLAS_FX !== 'undefined' && ATLAS_FX.tajo;
    const juego = tr.juego || this.juegoTajo(tr.color);
    if (!info || !Atlas.existe('tajo_' + juego + '_2')) return false;
    const p = Math.min(0.999, tr.t / tr.dur);
    const f = Math.min(info.fotogramas - 1, Math.floor(p * info.fotogramas));
    const spr = Atlas.lienzo('tajo_' + juego + '_' + f) || Atlas.lienzo('tajo_' + juego + '_2');
    if (!spr) return true;
    const s = Util.limitar((tr.alcance || 24) / 22, 0.8, 1.9) * (tr.grueso ? 1.12 : 1);
    ctx.save();
    Iso.planoSuelo(ctx, cam);
    ctx.translate(tr.x + 3, tr.y + 3);
    ctx.rotate((tr.ang || 0) - Math.PI / 2);
    if ((tr.sentido || 1) < 0) ctx.scale(-1, 1);
    ctx.scale(s, s);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
    ctx.drawImage(spr, -info.pivote[0], -info.pivote[1]);
    // segunda pasada aditiva: brillo
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= tr.grueso ? 0.55 : 0.35;
    ctx.drawImage(spr, -info.pivote[0], -info.pivote[1]);
    ctx.restore();
    return true;
  },

  /** Estrella de impacto en pantalla (en el punto del golpe) */
  impacto(ctx, tr, cam) {
    const p = tr.t / tr.dur, q = Iso.pant(tr.x, tr.y, cam);
    const x = Math.round(q.x), y = Math.round(q.y);
    const L = (tr.critico ? 14 : 9) * (1 - p * 0.4), a = 1 - p;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = Util.rgba(tr.color, 0.9 * a);
    ctx.fillRect(x - L, y, L * 2 + 1, 1);
    ctx.fillRect(x, y - Math.round(L * 1.2), 1, Math.round(L * 2.4) + 1);
    if (tr.critico) {
      const d = Math.round(L * 0.55);
      for (let i = -d; i <= d; i++) { ctx.fillRect(x + i, y + i, 1, 1); ctx.fillRect(x + i, y - i, 1, 1); }
    }
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.fillRect(x - 1, y - 1, 3, 3);
    // anillo que se abre
    ctx.strokeStyle = Util.rgba(tr.color, 0.7 * a); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(x + 0.5, y + 0.5, 3 + p * (tr.critico ? 16 : 10), 2 + p * (tr.critico ? 9 : 6), 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  },

  /** Destello circular aditivo (explosiones, golpes cargados) */
  destello(ctx, tr, cam) {
    const p = tr.t / tr.dur, q = tr.suelo ? Iso.pant(tr.x, tr.y, cam) : Iso.pant(tr.x, tr.y, cam);
    const r = tr.r * (0.5 + p * 0.8);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
    g.addColorStop(0, `rgba(255,255,255,${0.85 * (1 - p)})`);
    g.addColorStop(0.35, Util.rgba(tr.color, 0.6 * (1 - p)));
    g.addColorStop(1, Util.rgba(tr.color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(q.x - r, q.y - r, r * 2, r * 2);
    ctx.restore();
  },

  /** Columna de luz vertical (gritos, curaciones, despertares) */
  pilar(ctx, tr, cam) {
    const p = tr.t / tr.dur, q = Iso.pant(tr.x, tr.y, cam);
    const a = p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8;
    const w = Math.round((tr.ancho || 14) * (p < 0.2 ? 0.4 + p * 3 : 1 - (p - 0.2) * 0.6)), h = tr.alto || 70;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, q.y - h, 0, q.y);
    g.addColorStop(0, Util.rgba(tr.color, 0));
    g.addColorStop(0.7, Util.rgba(tr.color, 0.45 * a));
    g.addColorStop(1, Util.rgba(tr.color, 0.8 * a));
    ctx.fillStyle = g;
    ctx.fillRect(Math.round(q.x - w / 2), q.y - h, w, h);
    ctx.fillStyle = `rgba(255,255,255,${0.6 * a})`;
    ctx.fillRect(Math.round(q.x) - 1, q.y - h, 2, h);
    ctx.restore();
  },

  /* ---------- En el plano del suelo (el contexto ya está con Iso.planoSuelo) ---------- */
  /** Círculo rúnico que gira y se apaga */
  runa(ctx, tr, t) {
    const p = tr.t / tr.dur, a = p < 0.15 ? p / 0.15 : 1 - Math.max(0, p - 0.5) / 0.5;
    const x = tr.suelo ? tr.x : tr.x + 6, y = tr.suelo ? tr.y : tr.y + 6, r = tr.r;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = Util.rgba(tr.color, 0.85 * a); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.stroke();
    ctx.rotate(tr.t * (tr.giro || 1.6));
    // marcas rúnicas entre los dos aros
    for (let i = 0; i < 12; i++) {
      const ang = i * Math.PI / 6;
      ctx.fillStyle = Util.rgba(i % 3 ? tr.color : '#ffffff', 0.9 * a);
      ctx.fillRect(Math.cos(ang) * r * 0.86 - 1, Math.sin(ang) * r * 0.86 - 1, 2, 2);
    }
    // estrella interior
    ctx.strokeStyle = Util.rgba(tr.color, 0.6 * a);
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const ang = i * Math.PI * 2 / 6 * 2 - Math.PI / 2;
      const px = Math.cos(ang) * r * 0.66, py = Math.sin(ang) * r * 0.66;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = Util.rgba(tr.color, 0.12 * a);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },

  /** Grietas en el suelo con brillo de magma que se enfría */
  grieta(ctx, tr) {
    const p = tr.t / tr.dur, a = p < 0.1 ? 1 : 1 - (p - 0.1) / 0.9;
    const x = tr.suelo ? tr.x : tr.x + 6, y = tr.suelo ? tr.y : tr.y + 6;
    if (!tr.ramas) {
      // se generan una vez (deterministas por posición para que coincidan en red)
      let s = Math.abs(Math.floor(x * 13 + y * 7)) + 1;
      const azar = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      tr.ramas = [];
      const n = tr.n || 6;
      for (let i = 0; i < n; i++) {
        const base = (tr.ang || 0) + (i / n) * Math.PI * 2 * (tr.cono ? 0.25 : 1) - (tr.cono ? Math.PI * 0.25 : 0);
        let px = 0, py = 0, ang = base;
        const pts = [[0, 0]];
        const largo = tr.r * (0.6 + azar() * 0.5);
        for (let d = 0; d < largo; d += 4) { ang += (azar() - 0.5) * 0.9; px += Math.cos(ang) * 4; py += Math.sin(ang) * 4; pts.push([px, py]); }
        tr.ramas.push(pts);
      }
    }
    ctx.save();
    ctx.translate(x, y);
    for (const [ancho, color] of [[2.2, 'rgba(20,10,8,' + (0.7 * a) + ')'], [1, Util.rgba(tr.color, Math.max(0, 0.9 - p * 1.4))]]) {
      ctx.strokeStyle = color; ctx.lineWidth = ancho;
      for (const pts of tr.ramas) {
        ctx.beginPath();
        pts.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
        ctx.stroke();
      }
    }
    ctx.restore();
  },

  /** Mancha chamuscada */
  quemadura(ctx, tr) {
    const p = tr.t / tr.dur, a = 1 - p;
    const x = tr.suelo ? tr.x : tr.x + 6, y = tr.suelo ? tr.y : tr.y + 6;
    const g = ctx.createRadialGradient(x, y, 0, x, y, tr.r);
    g.addColorStop(0, `rgba(18,10,8,${0.55 * a})`);
    g.addColorStop(0.6, `rgba(30,16,10,${0.35 * a})`);
    g.addColorStop(1, 'rgba(30,16,10,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, tr.r, 0, Math.PI * 2); ctx.fill();
    if (p < 0.4) {
      ctx.fillStyle = Util.rgba(tr.color || '#f08a24', 0.5 * (1 - p / 0.4));
      for (let i = 0; i < 6; i++) { const an = i * 1.7 + x, rr = tr.r * 0.5; ctx.fillRect(x + Math.cos(an) * rr, y + Math.sin(an) * rr, 1.5, 1.5); }
    }
  },

  /** Ramas del rayo (bifurcaciones cortas en pantalla) */
  ramasRayo(ctx, pts, tr) {
    const a = 1 - tr.t / tr.dur;
    ctx.strokeStyle = Util.rgba(tr.color, 0.8 * a); ctx.lineWidth = 1;
    for (let i = 1; i < pts.length; i++) {
      const q = pts[i];
      for (let k = 0; k < 3; k++) {
        const an = Math.sin(tr.t * 50 + i * 3 + k * 2.1) * Math.PI;
        let x = q.x, y = q.y;
        ctx.beginPath(); ctx.moveTo(x, y);
        for (let s = 0; s < 3; s++) { x += Math.cos(an + s * 0.6) * 4; y += Math.sin(an + s * 0.6) * 3; ctx.lineTo(x, y); }
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.fillRect(Math.round(q.x) - 2, Math.round(q.y) - 2, 4, 4);
    }
  },

  /* ---------- Partículas con forma ---------- */
  ascuas(x, y, color, n, alto = 30) {
    for (let i = 0; i < n; i++) {
      Efectos.crear({ tipo: 'fx', x: x + (Math.random() - 0.5) * 14, y: y + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * 14, vy: -alto - Math.random() * alto,
        roce: 0.03, max: 0.5 + Math.random() * 0.5, color: '#fff3c4', color2: color, tam: Math.random() < 0.3 ? 2 : 1 });
    }
  },
  anillo(x, y, color, n, v = 70) {
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      Efectos.crear({ tipo: 'fx', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, roce: 0.08, max: 0.35, color: '#ffffff', color2: color, tam: 2 });
    }
  }
};
