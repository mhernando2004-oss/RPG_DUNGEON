/* =====================================================================
   DATOS: OPCIONES DE APARIENCIA
   Colores y peinados disponibles en la creación de personaje.
   Los peinados se dibujan en graficos/personaje.js (función de cada id).
   ===================================================================== */
const APARIENCIA = {
  pieles: ['#ffe3cc', '#f6cba6', '#e2a87e', '#c58660', '#97623f', '#6b4429'],

  peinados: [
    { id: 'corto',  nombre: 'Corto' },
    { id: 'largo',  nombre: 'Largo' },
    { id: 'coleta', nombre: 'Coleta' },
    { id: 'puntas', nombre: 'Puntiagudo' },
    { id: 'melena', nombre: 'Media melena' },
    { id: 'mono',   nombre: 'Moño' },
    { id: 'rapado', nombre: 'Rapado' }
  ],

  coloresPelo: ['#2a2135', '#5a3723', '#9b5530', '#d6452b', '#e8c068', '#efeae0', '#6f8fd6', '#8c5cc2', '#4ea978'],
  coloresOjos: ['#3b2a20', '#2f6db0', '#3e8f4f', '#c9a227', '#8b3fa8', '#c23b3b', '#6b7280'],
  coloresRopa: ['#b8432f', '#3e6fb0', '#4d8a4a', '#7c4fa3', '#c9922e', '#3a3f4b', '#e6e1d3', '#2f7f86'],

  /** Apariencia por defecto (índices de las listas de arriba) */
  porDefecto: { piel: 1, peinado: 1, pelo: 3, ojos: 1, ropa: 0 },

  /** Color de pantalón por defecto (no personalizable de momento) */
  pantalon: '#3b3346'
};
