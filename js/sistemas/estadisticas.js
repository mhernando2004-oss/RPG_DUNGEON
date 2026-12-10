/* =====================================================================
   ESTADÍSTICAS DEL JUGADOR
   Total = base (clase + nivel) + atributos + equipo + bonificaciones
   (sets, habilidades pasivas y elixires).
   ===================================================================== */
const Stats = {
  vacio() { return { vida: 0, mana: 0, ataque: 0, defensa: 0, velocidad: 0, critico: 0 }; },
  sumar(a, b, mult = 1) { for (const k of STATS_CLAVES) a[k] += (b[k] || 0) * mult; return a; },
  redondear(s) { for (const k of STATS_CLAVES) s[k] = Math.round(s[k]); return s; },

  base(j) {
    const c = CLASES[j.clase];
    const s = this.sumar(this.vacio(), c.stats);
    return this.sumar(s, c.crecimiento, j.nivel - 1);
  },

  atributos(j) {
    const s = this.vacio(), esc = CLASES[j.clase].escalado;
    for (const [attr, pts] of Object.entries(j.atributos || {})) if (esc[attr]) this.sumar(s, esc[attr], pts);
    return s;
  },

  equipo(j) {
    const s = this.vacio();
    for (const it of Object.values(j.equipo || {})) if (it) this.sumar(s, Items.stats(it));
    return s;
  },

  /** Sets: cuántas piezas lleva de cada uno y qué bonos están activos */
  setsActivos(j) {
    const cuenta = {};
    for (const it of Object.values(j.equipo || {})) {
      const set = it && Items.base(it).set;
      if (set) cuenta[set] = (cuenta[set] || 0) + 1;
    }
    return Object.entries(cuenta).map(([id, piezas]) => {
      const def = SETS[id];
      const activos = Object.entries(def.bonos).filter(([n]) => piezas >= +n).map(([n, b]) => ({ piezas: +n, stats: b }));
      return { id, nombre: def.nombre, piezas, activos, todos: def.bonos };
    });
  },

  sets(j) {
    const s = this.vacio();
    for (const set of this.setsActivos(j)) for (const a of set.activos) this.sumar(s, a.stats);
    return s;
  },

  pasivas(j) {
    const s = this.vacio();
    for (const [id, nivel] of Object.entries(j.habilidades || {})) {
      const h = HABILIDADES[id];
      if (!h || h.tipo !== 'pasiva' || !nivel) continue;
      for (const [k, arr] of Object.entries(h.stats)) s[k] += arr[Math.min(nivel, arr.length) - 1];
    }
    return s;
  },

  /** Bonificación de la mascota que te acompaña */
  mascota(j) { return typeof Mascotas !== 'undefined' ? Mascotas.bonus(j) : this.vacio(); },

  buffs(j) {
    const s = this.vacio();
    for (const b of j.buffs || []) this.sumar(s, b.stats);
    return s;
  },

  desglose(j) {
    const base = this.base(j), atributos = this.atributos(j), equipo = this.equipo(j);
    const bonos = this.sumar(this.sumar(this.sumar(this.sets(j), this.pasivas(j)), this.buffs(j)), this.mascota(j));
    const total = this.redondear(this.sumar(this.sumar(this.sumar(this.sumar(this.vacio(), base), atributos), equipo), bonos));
    return { base: this.redondear({ ...base }), atributos: this.redondear({ ...atributos }), equipo, bonos: this.redondear({ ...bonos }), total };
  },

  total(j) { return this.desglose(j).total; },

  /** Ajusta vida y maná actuales a los nuevos máximos */
  ajustar(j) {
    const t = this.total(j);
    j.vida = Math.min(j.vida, t.vida);
    j.mana = Math.min(j.mana, t.mana);
    return t;
  }
};
