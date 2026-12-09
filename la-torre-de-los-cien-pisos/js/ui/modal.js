/* =====================================================================
   VENTANA DE CONFIRMACIÓN
   const ok = await Modal.confirmar('¿Seguro?');
   ===================================================================== */
const Modal = {
  confirmar(texto, textoSi = 'Aceptar') {
    return new Promise(resolver => {
      const modal = document.getElementById('modal-confirmar');
      const si = document.getElementById('confirmar-si');
      const no = document.getElementById('confirmar-no');
      document.getElementById('confirmar-texto').textContent = texto;
      si.textContent = textoSi;
      modal.classList.remove('oculto');
      Juego.bloquear('modal');
      const cerrar = (valor) => {
        modal.classList.add('oculto');
        si.onclick = no.onclick = null;
        Juego.desbloquear('modal');
        resolver(valor);
      };
      si.onclick = () => cerrar(true);
      no.onclick = () => cerrar(false);
      no.focus();
    });
  }
};
