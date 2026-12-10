/* =====================================================================
   PROGRESIÓN: experiencia, niveles, atributos y habilidades
   ===================================================================== */
const Progresion = {
  get j() { return Juego.datos.jugador; },

  ganarXP(cantidad) {
    const j = this.j;
    if (j.nivel >= NIVEL_MAXIMO) return;
    j.xp += Math.round(cantidad);
    let subidas = 0;
    while (j.xp >= xpParaNivel(j.nivel) && j.nivel < NIVEL_MAXIMO) {
      j.xp -= xpParaNivel(j.nivel);
      j.nivel++;
      j.puntosAtributo += PUNTOS_ATRIBUTO_POR_NIVEL;
      if (j.nivel % 2 === 0) j.puntosHabilidad += PUNTOS_HABILIDAD_POR_NIVEL;   // un punto cada 2 niveles
      subidas++;
    }
    if (subidas) {
      const t = Stats.total(j);
      j.vida = t.vida; j.mana = t.mana;
      Notificaciones.mostrar('¡Nivel ' + j.nivel + '!', 'especial');
      Notificaciones.mostrar('+' + (PUNTOS_ATRIBUTO_POR_NIVEL * subidas) + ' puntos de atributo' + (j.nivel % 2 === 0 ? ' · +1 de habilidad' : ''), 'exito');
      Audio.sonido('nivel');
      Eventos.emitir('nivelSubido', { nivel: j.nivel });
    }
    HUD.actualizar();
  },

  asignarAtributo(attr, n = 1) {
    const j = this.j;
    n = Math.min(n, j.puntosAtributo);
    if (n <= 0) return false;
    j.atributos[attr] += n;
    j.puntosAtributo -= n;
    const antes = Stats.total(j);
    // Al ganar vida/maná máximos, también se gana la actual
    j.vida = Math.min(antes.vida, j.vida + (CLASES[j.clase].escalado[attr].vida || 0) * n);
    j.mana = Math.min(antes.mana, j.mana + (CLASES[j.clase].escalado[attr].mana || 0) * n);
    HUD.actualizar();
    return true;
  },

  precioReinicio() { return 50 * this.j.nivel; },

  reiniciarAtributos() {
    const j = this.j;
    const gastados = Object.values(j.atributos).reduce((a, b) => a + b, 0);
    if (!gastados) return false;
    if (!Inventario.pagar(this.precioReinicio())) return false;
    for (const k of Object.keys(j.atributos)) j.atributos[k] = 0;
    j.puntosAtributo += gastados;
    Stats.ajustar(j);
    HUD.actualizar();
    return true;
  },

  /* ------------------------- Habilidades ------------------------- */
  nivelHabilidad(id) { return this.j.habilidades[id] || 0; },
  /** Aprender cuesta 1 punto; subir a nivel 2 cuesta 2 y a nivel 3 cuesta 3 */
  costeHabilidad(id) { return this.nivelHabilidad(id) + 1; },

  /** ¿Se puede aprender/mejorar? Devuelve el motivo si no */
  motivoNoAprender(id) {
    const h = HABILIDADES[id], j = this.j;
    const n = this.nivelHabilidad(id);
    if (n >= h.nivelMax) return 'Nivel máximo';
    const coste = this.costeHabilidad(id);
    if (j.puntosHabilidad < coste) return 'Necesitas ' + coste + ' punto' + (coste > 1 ? 's' : '') + ' de habilidad';
    const req = h.requiere || {};
    if (req.nivel && j.nivel < req.nivel) return 'Requiere nivel ' + req.nivel;
    if (req.habilidad && !this.nivelHabilidad(req.habilidad)) return 'Requiere ' + HABILIDADES[req.habilidad].nombre;
    return null;
  },

  aprender(id) {
    const motivo = this.motivoNoAprender(id);
    if (motivo) { Notificaciones.mostrar(motivo, 'aviso'); return false; }
    const j = this.j;
    j.puntosHabilidad -= this.costeHabilidad(id);
    j.habilidades[id] = this.nivelHabilidad(id) + 1;
    const h = HABILIDADES[id];
    Notificaciones.mostrar((j.habilidades[id] === 1 ? 'Has aprendido ' : 'Has mejorado ') + h.nombre + ' (nv ' + j.habilidades[id] + ')', 'exito');
    Audio.sonido('nivel');
    Stats.ajustar(j);
    Eventos.emitir('habilidadAprendida', { id, nivel: j.habilidades[id] });
    HUD._claveRanuras = null;
    HUD.actualizar();
    return true;
  },

  /** Habilidades activas aprendidas (para el combate) */
  activas() {
    return Object.entries(this.j.habilidades)
      .filter(([id, n]) => n > 0 && HABILIDADES[id] && HABILIDADES[id].tipo === 'activa')
      .map(([id, n]) => ({ id, nivel: n, def: HABILIDADES[id] }));
  },

  /** Valor de una propiedad por nivel (las listas tienen un valor por nivel) */
  valor(v, nivel) { return Array.isArray(v) ? v[Math.min(nivel, v.length) - 1] : v; }
};
