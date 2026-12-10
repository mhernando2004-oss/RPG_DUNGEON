/* =====================================================================
   DATOS: GREMIO DE AVENTUREROS
   Rangos, récords y títulos.
   ===================================================================== */
const RANGOS = [
  { letra: 'F', nombre: 'Novato' },
  { letra: 'E', nombre: 'Aprendiz' },
  { letra: 'D', nombre: 'Aventurero' },
  { letra: 'C', nombre: 'Veterano' },
  { letra: 'B', nombre: 'Experto' },
  { letra: 'A', nombre: 'Élite' },
  { letra: 'S', nombre: 'Leyenda' }
];

/** Récord histórico del gremio antes de que llegue el jugador */
const RECORD_GREMIO_INICIAL = 2;

/** Título que se muestra junto al nombre al empezar (los logros darán más en la fase 5) */
const TITULO_INICIAL = 'Recién llegado';

/** XP necesaria para pasar de nivel n a n+1 (la progresión completa llega en la fase 3) */
const xpParaNivel = (nivel) => Math.floor(260 * Math.pow(nivel, 1.85));   // subir de nivel cuesta mucho
