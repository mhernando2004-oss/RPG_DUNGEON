/* =====================================================================
   DATOS: MASCOTAS
   ---------------------------------------------------------------------
   Cada mascota te sigue, da bonificaciones y lucha en la Torre.
   - bonus: estadísticas que suma a tu personaje (crecen con su nivel)
   - ataque: cuerpo a cuerpo o proyectil; mult = % de TU ataque
   - apoyo: cura vida / maná cada X segundos mientras combates
   - sprite: matriz 12×11 (cada letra es un color de 'paleta', '.' vacío)
   - vuela: flota sobre el suelo
   Se consiguen con HUEVOS (datos/items.js): se usan desde el inventario.
   ===================================================================== */
const MASCOTA_NIVEL_MAX = 10;
/** XP que necesita la mascota para subir del nivel n al n+1 (cuesta) */
const xpMascota = (n) => Math.floor(14 * Math.pow(n, 1.7));

const MASCOTAS = {
  lobezno: {
    nombre: 'Lobezno', huevo: 'huevo_lobezno',
    desc: 'Cachorro de lobo gris. Muerde a los monstruos cercanos.',
    obtener: 'Huevo raro: lo sueltan los lobos y los monstruos élite.',
    bonus: { ataque: 4, critico: 2 },
    ataque: { tipo: 'cuerpo', mult: 0.45, cadencia: 1.1, alcance: 16 },
    velocidad: 1.25,
    paleta: { o: '#1b1d2b', a: '#9aa0ad', A: '#5d6270', w: '#f4f1e8', k: '#1b1d2b', n: '#1b1d2b' },
    sprite: [
      '.o........o.',
      'oAo......oAo',
      'oaaoooooooao',
      'oaaaaaaaaaao',
      'oawkaaaawkao',
      'oaaaaaaaaaao',
      '.oaaawwaaao.',
      '..oawnnwao..',
      '..oaawwaao..',
      '.oaao..oaao.',
      '.ooo....ooo.'
    ]
  },
  slimito: {
    nombre: 'Slimito', huevo: 'huevo_slimito',
    desc: 'Un slime domesticado. Te cura un poco durante los combates.',
    obtener: 'Huevo a la venta en la tienda de Tobías.',
    bonus: { vida: 60, defensa: 3 },
    ataque: { tipo: 'cuerpo', mult: 0.22, cadencia: 1.4, alcance: 14 },
    apoyo: { cada: 6, vida: 0.04 },
    velocidad: 1.1,
    paleta: { o: '#1b1d2b', a: '#6fd36a', A: '#3f8a3a', b: '#bfffa0', w: '#f4f1e8', k: '#1b1d2b', n: '#2a5a2a' },
    sprite: [
      '............',
      '.....oo.....',
      '....obbo....',
      '...obaaao...',
      '..obaaaaao..',
      '.obawkawkao.',
      '.oaaaaaaaao.',
      'oaaaannaaaAo',
      'oAaaaaaaaaAo',
      '.oAAAAAAAAo.',
      '..oooooooo..'
    ]
  },
  buho: {
    nombre: 'Búho sabio', huevo: 'huevo_buho',
    desc: 'Lanza plumas afiladas y te devuelve maná durante los combates.',
    obtener: 'Huevo a la venta en la tienda de Tobías (récord piso 5).',
    bonus: { mana: 35, critico: 2 },
    ataque: { tipo: 'proyectil', proyectil: 'pluma', mult: 0.3, cadencia: 1.5, alcance: 120 },
    apoyo: { cada: 5, mana: 0.06 },
    velocidad: 1.35, vuela: true,
    paleta: { o: '#1b1d2b', a: '#9c6538', A: '#5c3820', b: '#ecdcaa', W: '#f4f1e8', k: '#1b1d2b', n: '#f2a03a' },
    sprite: [
      '.oo......oo.',
      '.oAo....oAo.',
      '..oaooooao..',
      '.oaaaaaaaao.',
      'oaWkWaaWkWao',
      'oaWWWnnWWWao',
      'oAaabnnbaaAo',
      'oAabbbbbbaAo',
      '.oAabbbbaAo.',
      '..oAaaaaAo..',
      '...on..no...'
    ]
  },
  dragoncito: {
    nombre: 'Dragoncito', huevo: 'huevo_dragoncito',
    desc: 'Cría de dragón. Escupe bolas de fuego que queman.',
    obtener: 'Huevo legendario: solo lo sueltan los guardianes (jefes) de la Torre.',
    bonus: { ataque: 9, critico: 3, vida: 30 },
    ataque: { tipo: 'proyectil', proyectil: 'fuego_mascota', mult: 0.6, cadencia: 1.9, alcance: 130, estado: 'quemadura' },
    velocidad: 1.3, vuela: true,
    paleta: { o: '#1b1d2b', a: '#e0484f', A: '#8f2430', b: '#f2c14e', v: '#f08a24', V: '#a8481c', w: '#f4f1e8', k: '#1b1d2b', n: '#f2c14e' },
    sprite: [
      '...n....n...',
      '...oaooao...',
      '..oaaaaaao..',
      'voawkaawkaov',
      'vvoaaaaaaovv',
      'vVoaakkaaoVv',
      '.VoAbbbbAoV.',
      '..oAbbbbAo..',
      '..oAaaaaAon.',
      '..oao..oao..',
      '..oo....oo..'
    ]
  }
};

// Proyectiles propios de las mascotas
Object.assign(PROYECTILES, {
  pluma:         { velocidad: 230, alcance: 150, radio: 4, color: '#ecdcaa', punta: '#ffffff', forma: 'flecha' },
  fuego_mascota: { velocidad: 160, alcance: 150, radio: 5, color: '#f08a24', nucleo: '#fff3c4', estela: '#c63d1c', luz: true }
});
