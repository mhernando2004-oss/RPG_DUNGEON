/* =====================================================================
   GUARDADO EN LOCALSTORAGE
   Toda la partida es un objeto JSON (Juego.datos). Aquí solo se
   serializa, se valida la versión y se lee/borra.
   ===================================================================== */
const Guardado = {
  existe() {
    try { return !!localStorage.getItem(CONFIG.CLAVE_GUARDADO); } catch (e) { return false; }
  },

  guardar(datos) {
    try {
      datos.version = CONFIG.VERSION_GUARDADO;
      datos.guardadoEn = Date.now();
      localStorage.setItem(CONFIG.CLAVE_GUARDADO, JSON.stringify(datos));
      return true;
    } catch (e) {
      console.warn('No se pudo guardar la partida:', e);
      return false;
    }
  },

  cargar() {
    try {
      const texto = localStorage.getItem(CONFIG.CLAVE_GUARDADO);
      if (!texto) return null;
      const datos = JSON.parse(texto);
      return this.migrar(datos); // Juego.completarDatos añade el resto de campos
    } catch (e) {
      console.warn('Partida corrupta, se ignora:', e);
      return null;
    }
  },

  borrar() {
    try { localStorage.removeItem(CONFIG.CLAVE_GUARDADO); } catch (e) { /* nada */ }
  },

  /** Adapta partidas antiguas al formato actual (preparado para fases futuras) */
  migrar(datos) {
    if (!datos.version) datos.version = 1;
    datos.flags = datos.flags || {};
    datos.records = datos.records || { pisoMaximo: 0 };
    datos.npcsHablados = datos.npcsHablados || {};
    return datos;
  }
};
