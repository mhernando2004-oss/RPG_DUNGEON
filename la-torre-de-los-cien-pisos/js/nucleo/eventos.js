/* =====================================================================
   EVENTOS
   Bus sencillo para que los sistemas se enteren de lo que pasa sin
   depender unos de otros (misiones, logros, bestiario, buzón...).
     Eventos.escuchar('enemigoDerrotado', (datos) => {...})
     Eventos.emitir('enemigoDerrotado', { id: 'slime', piso: 1 })
   Eventos usados: enemigoDerrotado, pisoAlcanzado, jefeDerrotado,
   objetoObtenido, objetoForjado, mejora, habilidadAprendida, nivelSubido,
   npcHablado, oroCambiado, posada, muerte, rangoSubido, misionCompletada,
   objetoEquipado, objetoVendido, objetoComprado
   ===================================================================== */
const Eventos = {
  oyentes: {},

  escuchar(tipo, fn) {
    (this.oyentes[tipo] = this.oyentes[tipo] || []).push(fn);
  },

  emitir(tipo, datos = {}) {
    // Contadores genéricos para logros y estadísticas
    if (typeof Juego !== 'undefined' && Juego.datos) {
      const e = Juego.datos.estadisticas;
      e[tipo] = (e[tipo] || 0) + 1;
    }
    for (const fn of this.oyentes[tipo] || []) {
      try { fn(datos); } catch (err) { console.error('Error en evento', tipo, err); }
    }
    for (const fn of this.oyentes['*'] || []) {
      try { fn(tipo, datos); } catch (err) { console.error('Error en evento *', err); }
    }
  }
};
