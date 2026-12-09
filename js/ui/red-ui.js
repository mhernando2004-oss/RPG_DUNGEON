/* =====================================================================
   VENTANA "MUNDO EN LÍNEA" (tecla O)
   Estado de la conexión, enlace del juego para pasarlo, quién está
   conectado y dónde, botón "Ir con él" y opción de jugar sin conexión.
   ===================================================================== */
const RedUI = {

  abrir() {
    Ventana.abrir({ id: 'online', titulo: 'Mundo en línea', render: (c) => this.render(c) });
  },

  nombreZona(z) {
    if (!z) return '—';
    if (z.startsWith('torre:')) return 'Torre · Piso ' + z.slice(6);
    return MAPAS[z] ? MAPAS[z].nombre : z;
  },

  /** Enlace del juego para pasárselo a un amigo (la propia web, sin códigos) */
  enlace() {
    if (Red._modo === 'servidor') return Red.urlServidor().replace(/\/$/, '') + '/';
    return location.origin + location.pathname;
  },

  render(cuerpo) {
    const yo = Juego.datos.jugador;
    const fila = (nombre, clase, nivel, zona, id) => `
      <div class="red-jugador ${id === Red.yo ? 'yo' : ''}">
        <span class="red-clase"><img src="${Items.iconoLibre(CLASES[clase] ? CLASES[clase].icono : 'espada', {})}" alt=""></span>
        <span class="red-nombre">${UI.esc(nombre)} ${id === Red.anfitrion ? '<em class="corona" title="Su juego hace de servidor del mundo">♛</em>' : ''}${id === Red.yo ? ' <small>(tú)</small>' : ''}</span>
        <span class="red-detalle">${CLASES[clase] ? CLASES[clase].nombre : ''} · Nv ${nivel || 1}</span>
        <span class="red-zona">${UI.esc(this.nombreZona(zona))}
          ${id !== Red.yo && zona && zona !== Red.zonaActual() ? `<button class="boton boton-mini" data-accion="ir" data-valor="${id}">Ir con él</button>` : ''}</span>
      </div>`;
    let estado;
    if (Red.conectado) estado = `<div class="red-estado ok"><span class="punto-vivo"></span> Conectado al mundo · <b>${Red.remotos.size + 1}</b> en línea (máx. ${P2P.MAX_JUGADORES})</div>`;
    else if (Red.sinConexion()) estado = '<div class="red-estado">Estás jugando sin conexión. Nadie te verá.</div>';
    else estado = `<div class="red-estado"><span class="punto-vivo"></span> Conectando con el mundo…${Red.ultimoError ? `<br><small>${UI.esc(Red.ultimoError)} · se reintenta solo</small>` : ''}</div>`;
    const filas = [fila(yo.nombre, yo.clase, yo.nivel, Red.zonaActual(), Red.yo || 'yo')];
    if (Red.conectado) for (const r of Red.remotos.values()) if (r.perfil) filas.push(fila(r.perfil.nombre, r.perfil.clase, r.perfil.nivel, r.zona, r.id));
    cuerpo.innerHTML = `
      <div class="red-panel">
        <p class="red-intro">Todos los que abren el juego desde <b>este mismo enlace</b> entran solos en el mismo mundo: os veréis en el Gremio, en el Claro y en la Torre, y pelearéis juntos contra los mismos monstruos. No hay salas ni códigos.</p>
        ${estado}
        <div class="red-fila"><input class="red-input" id="red-enlace" readonly value="${UI.esc(this.enlace())}">
          <button class="boton boton-dorado" data-accion="copiar">Copiar enlace del juego</button></div>
        <h4 class="red-titulo">Jugadores</h4>
        <div class="red-lista">${filas.join('')}</div>
        <div class="red-pie">
          ${Red.sinConexion() ? '<button class="boton boton-dorado" data-accion="conectar">Conectarme al mundo</button>' : '<button class="boton boton-peligro" data-accion="desconectar">Jugar sin conexión</button>'}
        </div>
        <details class="red-avanzado">
          <summary>Avanzado: tipo de conexión</summary>
          <p>Por defecto no hace falta servidor: el primer jugador que entra hace de anfitrión y, si se va, otro toma el relevo solo.</p>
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
    UI.acciones(cuerpo, {
      copiar: () => this.copiar(cuerpo.querySelector('#red-enlace')),
      ir: (id) => Red.irCon(id),
      conectar: () => { Red.ponerSinConexion(false); Ventana.refrescar(); },
      desconectar: () => { Red.ponerSinConexion(true); Ventana.refrescar(); },
      guardarUrl: () => {
        Red.guardarUrl(cuerpo.querySelector('#red-url').value.trim());
        const m = cuerpo.querySelector('#red-modo').value;
        try { if (m) localStorage.setItem('torreCienPisos.modoRed', m); else localStorage.removeItem('torreCienPisos.modoRed'); } catch (e) { /* nada */ }
        Red._modo = null;
        if (Red.conectado) Red.salir(true);
        Red.proximoIntento = 0;
        Notificaciones.mostrar('Conexión guardada', 'exito');
      }
    });
  },

  async copiar(input) {
    try { await navigator.clipboard.writeText(input.value); }
    catch (e) { input.select(); document.execCommand && document.execCommand('copy'); }
    Notificaciones.mostrar('Enlace copiado: quien lo abra entrará en este mundo', 'exito');
  },
};
