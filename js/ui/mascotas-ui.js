/* =====================================================================
   VENTANA DE MASCOTAS (tecla N)
   Muestra las 4 mascotas: las que tienes (llevar / guardar) y cómo
   conseguir las que faltan.
   ===================================================================== */
const MascotasUI = {
  abrir() {
    Ventana.abrir({ id: 'mascotas', titulo: 'Mascotas', render: (c) => this.render(c) });
  },

  imagen(id) {
    const c = Mascotas.sprite(id);
    return c.toDataURL();
  },

  bonusTexto(id, f) {
    const b = MASCOTAS[id].bonus;
    return Object.entries(b).map(([k, v]) => '+' + Math.round(v * f) + ' ' + (ESTADISTICAS[k] ? ESTADISTICAS[k].nombre + (ESTADISTICAS[k].sufijo || '') : k)).join(' · ');
  },

  render(cuerpo) {
    const m = Mascotas.datos();
    const tarjetas = Object.keys(MASCOTAS).map(id => {
      const def = MASCOTAS[id], p = m.tiene[id];
      if (!p) {
        return `<div class="tarjeta-mascota bloqueada">
          <img src="${this.imagen(id)}" alt="">
          <div class="tm-info"><b>???</b><span class="tm-desc">${UI.esc(def.obtener)}</span></div>
        </div>`;
      }
      const f = Mascotas.factor(id), activa = m.activa === id;
      const max = p.nivel >= MASCOTA_NIVEL_MAX, necesita = xpMascota(p.nivel);
      return `<div class="tarjeta-mascota ${activa ? 'activa' : ''}">
        <img src="${this.imagen(id)}" alt="">
        <div class="tm-info">
          <b>${UI.esc(def.nombre)} <small>Nv ${p.nivel}${max ? ' (máx.)' : ''}</small></b>
          <span class="tm-desc">${UI.esc(def.desc)}</span>
          <span class="tm-bonus">${this.bonusTexto(id, f)}</span>
          <div class="barra barra-xp"><div class="relleno" style="width:${max ? 100 : Math.round(p.xp / necesita * 100)}%"></div></div>
          <small class="tm-xp">${max ? 'Nivel máximo' : p.xp + ' / ' + necesita + ' XP (gana XP con cada monstruo)'}</small>
        </div>
        <button class="boton" data-llevar="${id}">${activa ? 'Guardar' : 'Llevar'}</button>
      </div>`;
    }).join('');
    cuerpo.innerHTML = `<div class="mascotas-lista desplazable">
      <p class="mascotas-ayuda">Tu mascota te sigue, suma sus estadísticas a las tuyas y lucha contigo en la Torre. Se consiguen abriendo <b>huevos</b> (úsalos desde el inventario).</p>
      ${tarjetas}</div>`;
    cuerpo.querySelectorAll('[data-llevar]').forEach(b => b.onclick = () => { Audio.sonido('click'); Mascotas.llevar(b.dataset.llevar); Ventana.refrescar(); });
  }
};
