/* =====================================================================
   NOTIFICACIONES
   Notificaciones.mostrar('+50 oro', 'oro')
   Tipos: info | oro | exito | aviso | bloqueo | especial | rareza-*
   · Lo importante (logros, títulos, récords: tipo 'especial' o textos
     que empiezan por «Logro»/«Nuevo título»/«Nuevo récord») sale como un
     ESTANDARTE central, de uno en uno y en cola, para no amontonarse.
   · Lo demás va a un REGISTRO lateral (botín, oro, avisos), máx. 6.
   ===================================================================== */
const Notificaciones = {
  cola: [],
  mostrando: false,

  mostrar(texto, tipo = 'info', op = {}) {
    const limpio = String(texto).replace(/^🏆\s*/, '');
    const esEstandarte = tipo === 'especial' || /^(Logro|Nuevo título|Nuevo récord)/.test(limpio);
    if (esEstandarte) { this.encolar(limpio, tipo, op); return; }
    const caja = document.getElementById('notificaciones');
    if (!caja) return;
    const el = document.createElement('div');
    el.className = 'notificacion ' + tipo;
    if (op.icono) { const im = document.createElement('img'); im.src = op.icono; im.alt = ''; el.appendChild(im); }
    const sp = document.createElement('span'); sp.textContent = limpio; el.appendChild(sp);
    caja.appendChild(el);
    while (caja.children.length > 6) caja.firstChild.remove();
    setTimeout(() => el.classList.add('saliendo'), 3200);
    setTimeout(() => el.remove(), 3600);
  },

  /** Estandarte central (cola: uno detrás de otro) */
  encolar(texto, tipo, op) {
    // Evita duplicados seguidos
    if (this.cola.some(c => c.texto === texto)) return;
    this.cola.push({ texto, tipo, op });
    if (!this.mostrando) this.siguiente();
  },

  siguiente() {
    const n = this.cola.shift();
    if (!n) { this.mostrando = false; return; }
    this.mostrando = true;
    let caja = document.getElementById('estandarte');
    if (!caja) {
      caja = document.createElement('div');
      caja.id = 'estandarte';
      document.getElementById('juego').appendChild(caja);
    }
    const m = n.texto.match(/^(Logro|Nuevo título|Nuevo récord[^:]*)\s*:?\s*(.*)$/);
    let etiqueta = m ? m[1] : (n.op.etiqueta || 'Aviso');
    let cuerpo = m ? m[2].replace(/^«|»$/g, '') : n.texto;
    // Etiquetas con sentido para los avisos más habituales
    const reglas = [
      [/^¡?Misión completada:\s*(.*?)!?$/, 'Misión completada'],
      [/^¡?Nivel (\d+)!?$/, 'Nuevo nivel', (x) => 'Nivel ' + x],
      [/^¡?Rango ([A-Z])/, 'Ascenso de rango'],
      [/^¡?Te has unido al (.*?)!?$/, 'Bienvenida'],
      [/^¡?Has superado el tutorial/, 'La Prueba'],
      [/hoguera/i, 'La hoguera']
    ];
    if (!m) for (const [re, et, f] of reglas) {
      const r = cuerpo.match(re);
      if (r) { etiqueta = n.op.etiqueta || et; if (r[1] && re.source.includes('(')) cuerpo = f ? f(r[1]) : (et === 'Bienvenida' ? r[1] : r[1]); break; }
    }
    caja.className = 'estandarte ' + (m && m[1] === 'Logro' ? 'logro' : m && m[1].startsWith('Nuevo título') ? 'titulo' : 'record');
    caja.innerHTML = `<div class="est-etiqueta">${UI.esc(etiqueta)}</div><div class="est-texto">${UI.esc(cuerpo)}</div>`;
    void caja.offsetWidth;
    caja.classList.add('visible');
    Audio.sonido && Audio.sonido('raro');
    setTimeout(() => caja.classList.remove('visible'), 2300);
    setTimeout(() => this.siguiente(), 2700);
  }
};
