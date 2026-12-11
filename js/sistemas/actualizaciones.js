/* =====================================================================
   ACTUALIZACIONES EN DIRECTO
   ---------------------------------------------------------------------
   - Cada minuto (y al volver a la pestaña) se lee version.json de la web
     sin caché. Si la versión publicada es más nueva que la que se está
     jugando, sale un aviso arriba: «¡Valdoria se ha actualizado!».
   - Si un amigo entra al mundo con una versión más nueva (viaja en el
     perfil del online) también se avisa, aunque se juegue sin servidor.
   - «Actualizar ahora» guarda la partida, vuelve a descargar los
     archivos del juego saltándose la caché del navegador y recarga.
   - «Más tarde» deja una pastilla pequeña arriba para hacerlo después.
   ===================================================================== */
const Actualizaciones = {
  CADA: 60,                               // segundos entre comprobaciones
  CLAVE_VISTA: 'valdoria.versionVista',   // última versión cuyas novedades vio este navegador
  CLAVE_INTENTO: 'valdoria.intentoActualizar',
  nueva: null,                            // { version, titulo, cambios } publicada y más nueva que la actual
  comprobando: false,

  /** Compara dos versiones «1.2.10» → -1, 0 o 1 */
  comparar(a, b) {
    const pa = String(a || '0').split('.').map(n => parseInt(n, 10) || 0);
    const pb = String(b || '0').split('.').map(n => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const d = (pa[i] || 0) - (pb[i] || 0);
      if (d) return d > 0 ? 1 : -1;
    }
    return 0;
  },

  /** Solo tiene sentido comprobar cuando el juego se sirve desde una web (GitHub Pages, servidor) */
  enWeb() { return /^https?:$/.test(location.protocol); },

  iniciar() {
    if (!this.enWeb()) return;
    setTimeout(() => this.comprobar(), 8000);
    setInterval(() => this.comprobar(), this.CADA * 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.comprobar(); });
    window.addEventListener('online', () => this.comprobar());
  },

  async comprobar() {
    if (!this.enWeb() || this.comprobando) return null;
    this.comprobando = true;
    try {
      // ?_= evita también la caché de la CDN de GitHub Pages
      const r = await fetch('version.json?_=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return null;
      const v = await r.json();
      if (v && v.version && this.comparar(v.version, CONFIG.VERSION_JUEGO) > 0) this.avisar(v);
      return v;
    } catch (e) {
      return null;           // sin conexión: ya se intentará en el siguiente minuto
    } finally {
      this.comprobando = false;
    }
  },

  /** La versión de otro jugador de la sala (llega con su perfil) */
  versionRemota(version) {
    if (!version || this.comparar(version, CONFIG.VERSION_JUEGO) <= 0) return;
    if (this.nueva && this.comparar(this.nueva.version, version) >= 0) return;
    this.avisar({ version, titulo: '', cambios: [] });
    this.comprobar();        // intenta traer las novedades de version.json
  },

  avisar(v) {
    const yaEsta = this.nueva && this.comparar(this.nueva.version, v.version) === 0;
    if (yaEsta && (v.cambios || []).length <= (this.nueva.cambios || []).length) return;
    if (this.nueva && this.comparar(this.nueva.version, v.version) > 0) return;
    this.nueva = { version: v.version, titulo: v.titulo || '', cambios: v.cambios || [] };
    const plegado = yaEsta && this.el && this.el.classList.contains('plegado');
    this.pintar(!plegado);
    if (!yaEsta) {
      if (typeof Audio !== 'undefined' && Audio.sonido) Audio.sonido('aviso');
      if (typeof Notificaciones !== 'undefined' && Juego.estado === 'mundo') Notificaciones.mostrar('Nueva versión disponible: v' + v.version, 'info');
    }
  },

  /** Dibuja el aviso (abierto) o la pastilla (plegado) */
  pintar(abierto) {
    const v = this.nueva;
    if (!v) return;
    if (!this.el) {
      this.el = document.createElement('div');
      this.el.id = 'aviso-version';
      this.el.className = 'aviso-version';
      document.body.appendChild(this.el);
    }
    const icono = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M20 3.5V8h-4.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const cambios = (v.cambios || []).slice(0, 3).map(c => `<li>${UI.esc(c)}</li>`).join('');
    this.el.innerHTML = `
      <button class="av-pastilla" data-av="abrir" title="Ver la actualización">${icono}<span>Nueva versión <b>v${UI.esc(v.version)}</b></span><i>Actualizar</i></button>
      <div class="av-caja">
        <div class="av-icono">${icono}</div>
        <div class="av-texto">
          <b>¡Valdoria se ha actualizado!</b>
          <span>Ya está disponible la <em>v${UI.esc(v.version)}</em>${v.titulo ? ' · «' + UI.esc(v.titulo) + '»' : ''}. Estás jugando la v${UI.esc(CONFIG.VERSION_JUEGO)}.</span>
          ${cambios ? `<ul>${cambios}</ul>` : ''}
          <small>Tu partida se guarda antes de recargar.</small>
        </div>
        <div class="av-botones">
          <button class="av-si" data-av="actualizar">Actualizar ahora</button>
          <button class="av-no" data-av="luego">Más tarde</button>
        </div>
      </div>`;
    this.el.classList.toggle('plegado', !abierto);
    this.el.classList.remove('oculto');
    this.el.querySelectorAll('[data-av]').forEach(b => {
      b.onclick = (ev) => {
        ev.stopPropagation();
        const a = b.dataset.av;
        if (a === 'actualizar') this.actualizar();
        else this.pintar(a === 'abrir');
      };
    });
  },

  /** Guarda, refresca la caché de los archivos del juego y recarga */
  async actualizar() {
    if (this.actualizando) return;
    this.actualizando = true;
    try { if (typeof Juego !== 'undefined') Juego.guardar(true); } catch (e) { /* seguimos igualmente */ }
    if (this.el) {
      this.el.classList.remove('plegado');
      this.el.querySelector('.av-caja').innerHTML = `<div class="av-icono girando">${this.el.querySelector('.av-icono').innerHTML}</div><div class="av-texto"><b>Actualizando a la v${UI.esc(this.nueva.version)}…</b><span>Descargando la versión nueva.</span></div>`;
    }
    const v = this.nueva.version;
    let intento = null;
    try { intento = sessionStorage.getItem(this.CLAVE_INTENTO); sessionStorage.setItem(this.CLAVE_INTENTO, v); } catch (e) { /* modo privado */ }
    // Vuelve a pedir cada archivo del juego al servidor: así el navegador guarda la versión nueva
    const urls = new Set([location.pathname, 'version.json']);
    document.querySelectorAll('script[src], link[rel="stylesheet"][href]').forEach(e => urls.add(e.getAttribute('src') || e.getAttribute('href')));
    await Promise.race([
      Promise.all([...urls].map(u => fetch(u, { cache: 'reload' }).catch(() => null))),
      Util.esperar(8000)
    ]);
    // Si ya se intentó esta misma versión y no cuajó, se recarga con una dirección distinta
    if (intento === v) location.replace(location.pathname + '?v=' + encodeURIComponent(v) + '&t=' + Date.now());
    else location.reload();
  },

  /** Ventana «Novedades» (menú Esc → Guía): todas las versiones con sus cambios */
  abrirVentana() {
    const esc = (t) => UI.esc(String(t));
    Ventana.abrir({
      id: 'novedades', titulo: 'Novedades de Valdoria',
      render: (c) => {
        c.innerHTML = `<div class="novedades-ventana desplazable">
          <p class="nv-actual">Estás jugando la <b>v${esc(CONFIG.VERSION_JUEGO)}</b>${this.nueva ? ` · <a href="#" data-nv="actualizar">ya hay una v${esc(this.nueva.version)}: actualizar</a>` : ''}</p>
          ${(typeof NOVEDADES !== 'undefined' ? NOVEDADES : []).map((n, i) => `
            <section class="nv-version ${i === 0 ? 'actual' : ''}">
              <div class="nv-cab"><b>v${esc(n.version)}</b><span>«${esc(n.titulo)}»</span><small>${esc(n.fecha)}</small></div>
              <ul>${n.cambios.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
            </section>`).join('')}
        </div>`;
        const a = c.querySelector('[data-nv="actualizar"]');
        if (a) a.onclick = (e) => { e.preventDefault(); this.actualizar(); };
      }
    });
  },

  /* ----------------------- Novedades en la pantalla de carga ----------------------- */
  /** Última versión cuyas novedades ya se vieron en este navegador (null si es la primera vez) */
  versionVista() {
    try { return localStorage.getItem(this.CLAVE_VISTA); } catch (e) { return null; }
  },
  marcarVista() {
    try {
      localStorage.setItem(this.CLAVE_VISTA, CONFIG.VERSION_JUEGO);
      // El intento de actualizar solo se da por bueno si de verdad ha llegado esa versión
      const intento = sessionStorage.getItem(this.CLAVE_INTENTO);
      if (intento && this.comparar(CONFIG.VERSION_JUEGO, intento) >= 0) sessionStorage.removeItem(this.CLAVE_INTENTO);
    } catch (e) { /* nada */ }
  },
  /** ¿El jugador ya había jugado una versión anterior? (no cuenta la primera vez) */
  recienActualizado() {
    const vista = this.versionVista();
    // Sin marca pero con partida guardada: jugaba antes de la v1.3.0, cuando aún no se guardaba la versión vista
    if (!vista) return typeof Guardado !== 'undefined' && Guardado.existe();
    return this.comparar(CONFIG.VERSION_JUEGO, vista) > 0;
  },
  /** Versiones que aún no ha visto (o solo la actual si es la primera vez) */
  pendientes() {
    const vista = this.versionVista();
    const lista = typeof NOVEDADES !== 'undefined' ? NOVEDADES : [];
    if (!vista) return this.recienActualizado() ? lista.slice(0, 3) : lista.slice(0, 1);
    const p = lista.filter(n => this.comparar(n.version, vista) > 0 && this.comparar(n.version, CONFIG.VERSION_JUEGO) <= 0);
    return p.length ? p : lista.slice(0, 1);
  }
};
