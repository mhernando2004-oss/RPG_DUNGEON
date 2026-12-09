/* =====================================================================
   FORJA: forjar, mejorar, desmontar y engarzar gemas
   ===================================================================== */
const Forja = {
  get j() { return Juego.datos.jugador; },

  /** Busca un objeto en mochila o equipo */
  buscar(uid) {
    return Inventario.buscar(uid) || Object.values(this.j.equipo).find(e => e && e.uid === uid) || null;
  },

  recetasDisponibles() {
    return RECETAS.map(r => ({ ...r, base: CATALOGO[r.resultado] }));
  },

  puedeForjar(receta) {
    if (!Inventario.tieneMateriales(receta.materiales)) return 'Faltan materiales';
    if (this.j.oro < receta.oro) return 'Falta oro';
    if (Inventario.huecosLibres() <= 0) return 'Mochila llena';
    return null;
  },

  /** Forja: gasta materiales y oro y crea el objeto con rareza aleatoria */
  forjar(receta) {
    const motivo = this.puedeForjar(receta);
    if (motivo) { Notificaciones.mostrar(motivo, 'aviso'); return null; }
    Inventario.gastarMateriales(receta.materiales);
    Inventario.sumarOro(-receta.oro, false);
    const rareza = Items.rarezaAleatoria(1);
    const item = Items.crear(receta.resultado, { rareza });
    Inventario.agregar(item, 1, { silencioso: true });
    Juego.datos.estadisticas.forjados = (Juego.datos.estadisticas.forjados || 0) + 1;
    if (Juego.datos.estadisticas.forjados === 1) Correo.enviarPlantilla('forja_brann');
    Eventos.emitir('objetoForjado', { id: item.base, rareza });
    return item;
  },

  /* ------------------------- Mejorar ------------------------- */
  costeMejora(it) { return MEJORA.coste(it.mejora || 0, Items.base(it).nivel || 1); },
  probMejora(it) { return MEJORA.exito[it.mejora || 0] || 0; },

  /** Intenta subir +1. Si falla (desde +5), se pierden los materiales pero no el objeto */
  mejorar(uid) {
    const it = this.buscar(uid);
    if (!it || (it.mejora || 0) >= MEJORA.maximo) return null;
    const c = this.costeMejora(it);
    if (!Inventario.tieneMateriales(c.materiales)) { Notificaciones.mostrar('Faltan materiales', 'aviso'); return null; }
    if (!Inventario.pagar(c.oro)) return null;
    Inventario.gastarMateriales(c.materiales);
    const exito = Math.random() * 100 < this.probMejora(it);
    if (exito) {
      it.mejora = (it.mejora || 0) + 1;
      Stats.ajustar(this.j);
      Juego.datos.estadisticas.mejorasExito = (Juego.datos.estadisticas.mejorasExito || 0) + 1;
      Juego.datos.estadisticas.mejoraMaxima = Math.max(Juego.datos.estadisticas.mejoraMaxima || 0, it.mejora);
    }
    Eventos.emitir('mejora', { exito, nivel: it.mejora });
    return { exito, item: it };
  },

  /* ------------------------- Desmontar ------------------------- */
  resultadoDesmontar(it) {
    const lista = (DESMONTAR[it.rareza] || DESMONTAR.comun).map(x => [...x]);
    if ((it.mejora || 0) >= 3) lista.push(['mineral_hierro', Math.floor(it.mejora / 2)]);
    for (const g of it.gemas || []) if (g) lista.push([g, 1]);
    return lista;
  },

  desmontar(uid) {
    const it = Inventario.buscar(uid);
    if (!it || Items.apilable(it)) return false;
    if (it.bloqueado) { Notificaciones.mostrar('Está bloqueado', 'aviso'); return false; }
    const res = this.resultadoDesmontar(it);
    Inventario.quitar(uid);
    for (const [id, n] of res) Inventario.agregar(id, n);
    Audio.sonido('forja');
    Eventos.emitir('desmontado', { id: it.base });
    return true;
  },

  /* ------------------------- Gemas ------------------------- */
  engarzar(uid, gemaId, hueco) {
    const it = this.buscar(uid);
    if (!it || !it.gemas || it.gemas[hueco] !== null) return false;
    if (Inventario.contar(gemaId) <= 0) return false;
    Inventario.quitar(gemaId, 1);
    it.gemas[hueco] = gemaId;
    Stats.ajustar(this.j);
    Audio.sonido('raro');
    Notificaciones.mostrar(CATALOGO[gemaId].nombre + ' engarzado', 'exito');
    Eventos.emitir('gemaEngarzada', { id: gemaId });
    return true;
  },

  extraer(uid, hueco) {
    const it = this.buscar(uid);
    if (!it || !it.gemas[hueco]) return false;
    if (!Inventario.cabe(it.gemas[hueco])) { Notificaciones.mostrar('Mochila llena', 'aviso'); return false; }
    if (!Inventario.pagar(PRECIO_EXTRAER_GEMA)) return false;
    Inventario.agregar(it.gemas[hueco], 1);
    it.gemas[hueco] = null;
    Stats.ajustar(this.j);
    return true;
  }
};
