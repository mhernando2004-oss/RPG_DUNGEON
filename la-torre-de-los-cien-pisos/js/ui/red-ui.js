/* =====================================================================
   VENTANA "JUGAR EN LÍNEA" (tecla O)
   Crear sala, unirse con un código, copiar el enlace para un amigo y
   ver quién hay en la sala y dónde está.
   ===================================================================== */
const RedUI = {
  ocupado: false,
  error: '',

  abrir() {
    this.error = '';
    Ventana.abrir({ id: 'online', titulo: 'Jugar en línea', render: (c) => this.render(c) });
  },

  nombreZona(z) {
    if (!z) return '—';
    if (z.startsWith('torre:')) return 'Torre · Piso ' + z.slice(6);
    return MAPAS[z] ? MAPAS[z].nombre : z;
  },

  /** Enlace para el amigo: la misma página del juego (GitHub Pages) con ?sala=CODIGO */
  enlace() {
    if (Red._modo === 'servidor') return Red.urlServidor().replace(/\/$/, '') + '/?sala=' + Red.sala;
    return location.origin + location.pathname + '?sala=' + Red.sala;
  },

  render(cuerpo) {
    if (!Red.conectado) {
      cuerpo.innerHTML = `
        <div class="red-panel">
          <p class="red-intro">Juega con hasta <b>3 amigos</b>. Crea una sala y pásales el código o el enlace. Veréis a los demás en tiempo real y lucharéis contra los mismos monstruos en la Torre; cada uno se lleva su propio botín.</p>
          <div class="red-opciones">
            <section class="red-caja">
              <h4>Crear una sala</h4>
              <p>Serás el anfitrión. Te daremos un código de 5 letras.</p>
              <button class="boton boton-dorado" data-accion="crear" ${this.ocupado ? 'disabled' : ''}>Crear sala</button>
            </section>
            <section class="red-caja">
              <h4>Unirse a una sala</h4>
              <p>Escribe el código que te ha pasado tu amigo.</p>
              <div class="red-fila"><input id="red-codigo" class="red-input codigo" maxlength="5" placeholder="ABCDE" autocomplete="off" spellcheck="false">
              <button class="boton boton-dorado" data-accion="unirse" ${this.ocupado ? 'disabled' : ''}>Unirse</button></div>
            </section>
          </div>
          ${this.error ? `<div class="red-error">${UI.esc(this.error)}</div>` : ''}
          ${this.ocupado ? '<div class="red-cargando">Conectando con el servidor…</div>' : ''}
          <details class="red-avanzado">
            <summary>Avanzado: tipo de conexión</summary>
            <p>Por defecto se juega <b>sin servidor</b>: el que crea la sala hace de anfitrión y los demás se conectan directamente a él. Funciona en GitHub Pages: solo hay que pasar el enlace.</p>
            <div class="red-fila">
              <select id="red-modo" class="selector">
                <option value="">Automático (recomendado)</option>
                <option value="p2p">Sin servidor (directo)</option>
                <option value="servidor">Servidor propio (carpeta servidor/)</option>
              </select>
              <input id="red-url" class="red-input" value="${UI.esc(Red.urlServidor())}" spellcheck="false" title="Dirección del servidor propio">
              <button class="boton boton-mini" data-accion="guardarUrl">Guardar</button>
            </div>
          </details>
        </div>`;
      try { cuerpo.querySelector('#red-modo').value = localStorage.getItem('torreCienPisos.modoRed') || ''; } catch (e) { /* nada */ }
      const input = cuerpo.querySelector('#red-codigo');
      input.addEventListener('input', () => { input.value = input.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.unirse(input.value); });
      UI.acciones(cuerpo, {
        crear: () => this.crear(),
        unirse: () => this.unirse(input.value),
        guardarUrl: () => {
          Red.guardarUrl(cuerpo.querySelector('#red-url').value.trim());
          const m = cuerpo.querySelector('#red-modo').value;
          try { if (m) localStorage.setItem('torreCienPisos.modoRed', m); else localStorage.removeItem('torreCienPisos.modoRed'); } catch (e) { /* nada */ }
          Red._modo = null;
          Notificaciones.mostrar('Conexión guardada', 'exito');
        }
      });
      return;
    }
    const yo = Juego.datos.jugador;
    const fila = (nombre, clase, nivel, zona, id) => `
      <div class="red-jugador ${id === Red.yo ? 'yo' : ''}">
        <span class="red-clase"><img src="${Items.iconoLibre(CLASES[clase] ? CLASES[clase].icono : 'espada', {})}" alt=""></span>
        <span class="red-nombre">${UI.esc(nombre)} ${id === Red.anfitrion ? '<em class="corona" title="Anfitrión">♛</em>' : ''}${id === Red.yo ? ' <small>(tú)</small>' : ''}</span>
        <span class="red-detalle">${CLASES[clase] ? CLASES[clase].nombre : ''} · Nv ${nivel || 1}</span>
        <span class="red-zona">${UI.esc(this.nombreZona(zona))}${Red.autoridades[zona] === id ? ' <small class="manda" title="Su juego mueve a los monstruos de esta zona">● manda aquí</small>' : ''}
          ${id !== Red.yo && zona && zona !== Red.zonaActual() ? `<button class="boton boton-mini" data-accion="ir" data-valor="${id}">Ir con él</button>` : ''}</span>
      </div>`;
    const filas = [fila(yo.nombre, yo.clase, yo.nivel, Red.zonaActual(), Red.yo)];
    for (const r of Red.remotos.values()) if (r.perfil) filas.push(fila(r.perfil.nombre, r.perfil.clase, r.perfil.nivel, r.zona, r.id));
    cuerpo.innerHTML = `
      <div class="red-panel">
        <div class="red-sala">
          <span class="red-etq">Código de la sala</span>
          <div class="red-codigo-grande">${Red.sala}</div>
          <div class="red-fila"><input class="red-input" id="red-enlace" readonly value="${UI.esc(this.enlace())}">
          <button class="boton boton-dorado" data-accion="copiar">Copiar enlace</button></div>
          <p class="red-pista">Pásale el enlace: al abrirlo entra en tu sala y aparece donde estés tú. También puede escribir el código en «Jugar en línea». Máximo 4 jugadores.${Red.socket && Red.socket.modo === 'anfitrion' ? ' <b>Eres el anfitrión: si cierras el juego, la sala se cierra.</b>' : ''}</p>
        </div>
        <h4 class="red-titulo">Jugadores (${Red.remotos.size + 1}/4)</h4>
        <div class="red-lista">${filas.join('')}</div>
        <div class="red-pie"><button class="boton boton-peligro" data-accion="salir">Salir de la sala</button></div>
      </div>`;
    UI.acciones(cuerpo, {
      copiar: () => this.copiar(cuerpo.querySelector('#red-enlace')),
      ir: (id) => Red.irCon(id),
      salir: () => { Red.salir(); Ventana.refrescar(); }
    });
  },

  async crear() {
    this.ocupado = true; this.error = ''; Ventana.refrescar();
    try { await Red.crearSala(); }
    catch (e) { this.error = e.message; }
    this.ocupado = false;
    if (Ventana.abierta('online')) Ventana.refrescar();
  },

  async unirse(codigo) {
    codigo = (codigo || '').toUpperCase().trim();
    if (codigo.length !== 5) { this.error = 'El código tiene 5 letras.'; Ventana.refrescar(); return; }
    this.ocupado = true; this.error = ''; Ventana.refrescar();
    try { await Red.unirse(codigo); }
    catch (e) { this.error = e.message; }
    this.ocupado = false;
    if (Ventana.abierta('online')) Ventana.refrescar();
  },

  async copiar(input) {
    try { await navigator.clipboard.writeText(input.value); }
    catch (e) { input.select(); document.execCommand && document.execCommand('copy'); }
    Notificaciones.mostrar('Enlace copiado: pásaselo a tu amigo', 'exito');
  },

  /** Si el juego se abrió con ?sala=CODIGO, se entra solo en esa sala */
  autoUnirse() {
    if (this._hecho) return;
    const codigo = new URLSearchParams(location.search).get('sala');
    if (!codigo) return;
    this._hecho = true;
    Notificaciones.mostrar('Uniéndote a la sala ' + codigo.toUpperCase() + '…', 'info');
    Red.unirse(codigo).catch(e => Notificaciones.mostrar(e.message, 'aviso'));
  }
};
