/* =====================================================================
   AUDIO (Web Audio, todo sintetizado)
   Audio.sonido('moneda') · Audio.musica('torre') · Audio.volumen(m, e)
   El navegador solo permite sonar tras una interacción del usuario,
   así que el contexto se crea con el primer clic o tecla.
   ===================================================================== */
const Audio = {
  ctx: null,
  maestro: null, gMusica: null, gEfectos: null,
  pista: null, pistaPendiente: null,
  ajustes: { musica: 0.45, efectos: 0.7, texto: 'normal' },
  CLAVE: 'torreCienPisos.ajustes',

  iniciar() {
    try { Object.assign(this.ajustes, JSON.parse(localStorage.getItem(this.CLAVE) || '{}')); } catch (e) { /* nada */ }
    const desbloquear = () => {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.maestro = this.ctx.createGain(); this.maestro.connect(this.ctx.destination);
      this.gMusica = this.ctx.createGain(); this.gMusica.connect(this.maestro);
      this.gEfectos = this.ctx.createGain(); this.gEfectos.connect(this.maestro);
      this.aplicarVolumen();
      if (this.pistaPendiente) this.musica(this.pistaPendiente);
    };
    window.addEventListener('pointerdown', desbloquear);
    window.addEventListener('keydown', desbloquear);
  },

  guardarAjustes() {
    try { localStorage.setItem(this.CLAVE, JSON.stringify(this.ajustes)); } catch (e) { /* nada */ }
  },

  volumen(musica, efectos) {
    if (musica !== undefined) this.ajustes.musica = musica;
    if (efectos !== undefined) this.ajustes.efectos = efectos;
    this.aplicarVolumen();
    this.guardarAjustes();
  },

  aplicarVolumen() {
    if (!this.ctx) return;
    this.gMusica.gain.value = this.ajustes.musica * 0.5;
    this.gEfectos.gain.value = this.ajustes.efectos * 0.8;
  },

  /* ------------------------- Efectos ------------------------- */
  sonido(nombre) {
    if (!this.ctx || !this.ajustes.efectos) return;
    const s = SONIDOS[nombre];
    if (!s) return;
    // En combate en tiempo real se oyen muchos golpes seguidos: limitar repeticiones
    const ahora = performance.now();
    this._ultimo = this._ultimo || {};
    if (ahora - (this._ultimo[nombre] || 0) < 45) return;
    this._ultimo[nombre] = ahora;
    const t0 = this.ctx.currentTime + 0.005;
    const vol = s.vol || 0.2;
    if (s.ruido) this.ruido(t0, s.ruido, s.filtro || 1000, vol);
    if (s.barrido) {
      const [de, a, dur] = s.barrido;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = s.onda || 'square';
      o.frequency.setValueAtTime(de, t0);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, a), t0 + dur);
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g); g.connect(this.gEfectos);
      o.start(t0); o.stop(t0 + dur + 0.02);
    }
    let t = t0;
    for (const [f, d] of s.notas || []) {
      this.tono(t, f, d, s.onda || 'square', vol, this.gEfectos);
      t += d * 0.9;
    }
  },

  tono(t, freq, dur, onda, vol, destino) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = onda;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(destino);
    o.start(t); o.stop(t + dur + 0.02);
  },

  ruido(t, dur, filtro, vol) {
    const n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const datos = buf.getChannelData(0);
    for (let i = 0; i < n; i++) datos[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    src.buffer = buf; f.type = 'lowpass'; f.frequency.value = filtro;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.gEfectos);
    src.start(t);
  },

  /* ------------------------- Música ------------------------- */
  frecuencia(nota) {
    const m = /^([A-G])(#?)(\d)$/.exec(nota);
    if (!m) return 0;
    const base = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]] + (m[2] ? 1 : 0);
    return 440 * Math.pow(2, (base + (parseInt(m[3]) - 4) * 12) / 12);
  },

  musica(nombre) {
    if (!this.ctx) { this.pistaPendiente = nombre; return; }
    if (this.pista && this.pista.nombre === nombre) return;
    if (this.pista) { clearInterval(this.pista.temporizador); this.pista.salida.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25); }
    const def = MUSICA[nombre];
    if (!def) { this.pista = null; return; }
    const salida = this.ctx.createGain();
    salida.gain.value = 0;
    salida.gain.setTargetAtTime(def.volumen || 0.4, this.ctx.currentTime, 0.4);
    salida.connect(this.gMusica);
    const pista = {
      nombre, def, salida, paso: 0,
      melodia: def.melodia.split(/\s+/), bajo: def.bajo.split(/\s+/),
      siguiente: this.ctx.currentTime + 0.1, duracionPaso: 60 / def.bpm / 4
    };
    pista.temporizador = setInterval(() => this.programar(pista), 60);
    this.pista = pista;
  },

  programar(p) {
    if (!this.ctx) return;
    while (p.siguiente < this.ctx.currentTime + 0.25) {
      const m = p.melodia[p.paso % p.melodia.length];
      const b = p.bajo[p.paso % p.bajo.length];
      if (m && m !== '.') this.tono(p.siguiente, this.frecuencia(m), p.duracionPaso * 1.8, p.def.ondaMelodia, 0.18, p.salida);
      if (b && b !== '.') this.tono(p.siguiente, this.frecuencia(b), p.duracionPaso * 3.5, p.def.ondaBajo, 0.24, p.salida);
      p.siguiente += p.duracionPaso;
      p.paso++;
    }
  }
};
