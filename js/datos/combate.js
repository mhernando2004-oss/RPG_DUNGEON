/* =====================================================================
   DATOS: COMBATE EN TIEMPO REAL
   ---------------------------------------------------------------------
   Todo lo que define CÓMO se lucha. La lógica está en sistemas/accion.js
   y la IA de los monstruos en mundo/enemigos.js.
   - Distancias en píxeles lógicos (1 tile = 16 px). Tiempos en segundos.
   ===================================================================== */

/** Ajustes generales del combate */
const COMBATE = {
  // v1.3.1: rebaja grande para que la Torre se pueda pasar (antes vida 3.2 / jefes 4.5)
  VIDA_ENEMIGOS: 1.6,          // multiplicador de vida de los monstruos
  VIDA_JEFES: 1.7,
  MULT_XP: 1.4,                // más experiencia por monstruo: se sube de nivel más rápido
  // Dificultad (v1.2.1: rebajada a petición de Kaiser, los monstruos pegaban demasiado)
  DANO_ENEMIGOS: 0.85,         // multiplicador del daño de todos los monstruos (v1.2.0: 2.4 · v1.2.1: 1.2)
  DANO_JEFES: 0.5,             // los jefes no escalan por piso pero pegan muy fuerte: se reduce aparte
  MULT_ESPECIAL_JEFE: 0.8,     // el ataque especial avisado de los jefes (Tajo del Vacío, Erupción)
  DANO_ESTADOS: 0.6,           // veneno, quemadura y sangrado (por tic, % de la vida máxima)
  REGEN_MANA: 0.018,            // % de maná máximo por segundo
  REGEN_MANA_CALMA: 0.04,       // fuera de combate (sin enemigos cerca)
  REGEN_VIDA_CALMA: 0.02,       // vida por segundo fuera de la Torre
  REGEN_VIDA_TORRE: 0.008,      // dentro de la Torre, solo cuando ningún monstruo te persigue
  INVULNERABLE_TRAS_GOLPE: 0.7,
  ESQUIVA: { duracion: 0.2, velocidad: 230, enfriamiento: 0.75, invulnerable: 0.28 },
  RANGO_AGRO: 100,              // distancia a la que un monstruo te detecta
  RANGO_OLVIDO: 190,            // distancia a la que deja de perseguirte
  AUTOAPUNTADO: 110,            // teclado/táctil: apunta solo al enemigo más cercano en este radio
  IMAN_BOTIN: 46,               // el botín del suelo se acerca a esta distancia
  RECOGER_BOTIN: 10,
  CRITICO_MULT: 1.6,
  ENFRIAMIENTO_POCION: 3,       // segundos entre pociones
  // La IA es más rápida y agresiva (multiplica velocidad y divide el tiempo entre ataques)
  AGRESIVIDAD: { velocidad: 1, cadencia: 1 },
  // Élites: monstruos más grandes con aura roja, mucha más vida y daño (y mejor botín)
  ELITE: { desdePiso: 3, prob: 0.06, probPorPiso: 0.012, vida: 1.8, dano: 1.2, xp: 3, botin: 3 }
};

/**
 * Ataque básico de cada clase.
 * tipo 'corte': golpe en arco delante del personaje.
 *   combo: multiplicador de cada golpe de la cadena · alcance · arco (grados)
 * tipo 'proyectil': dispara un proyectil (ver PROYECTILES).
 * cadencia: segundos entre ataques (se reduce un poco con la velocidad)
 */
const ESTILOS_ATAQUE = {
  guerrero: { tipo: 'corte', combo: [1.0, 1.1, 1.7], alcance: 26, arco: 120, cadencia: 0.34, ventanaCombo: 0.65, empuje: [60, 60, 150], color: '#f4f1e8', sonido: 'golpe' },
  picaro:   { tipo: 'corte', combo: [0.7, 0.7, 0.8, 1.3], alcance: 20, arco: 100, cadencia: 0.19, ventanaCombo: 0.45, empuje: [25, 25, 25, 90], color: '#ffd0d0', sonido: 'golpe' },
  mago:     { tipo: 'proyectil', proyectil: 'chispa', mult: 0.95, cadencia: 0.52, sonido: 'magia' },
  arquero:  { tipo: 'proyectil', proyectil: 'flecha', mult: 0.9, cadencia: 0.4, sonido: 'flecha' }
};

/** Proyectiles: velocidad, alcance (px), radio de impacto, aspecto */
const PROYECTILES = {
  chispa:      { velocidad: 175, alcance: 170, radio: 5, color: '#8fe0ff', nucleo: '#ffffff', estela: '#5b9cf0', luz: true },
  bola_fuego:  { velocidad: 150, alcance: 180, radio: 7, color: '#f08a24', nucleo: '#fff3c4', estela: '#c63d1c', luz: true, explota: 26 },
  flecha:      { velocidad: 270, alcance: 210, radio: 4, color: '#c08a52', punta: '#dfe6f0', forma: 'flecha' },
  flecha_veneno:{ velocidad: 270, alcance: 210, radio: 4, color: '#7dd36a', punta: '#bfffa0', forma: 'flecha', estela: '#3f8a3a' },
  flecha_perforante:{ velocidad: 360, alcance: 260, radio: 5, color: '#ffd85a', punta: '#fff3c4', forma: 'flecha', perfora: true, estela: '#f2c14e', luz: true },
  daga:        { velocidad: 230, alcance: 120, radio: 4, color: '#dfe6f0', punta: '#ffffff', forma: 'flecha', gira: true },
  // Enemigos
  escupitajo:  { velocidad: 110, alcance: 150, radio: 4, color: '#9a6fd6', nucleo: '#d8c0ff', estela: '#4a3270' },
  lava:        { velocidad: 100, alcance: 130, radio: 5, color: '#f0702a', nucleo: '#ffd85a', estela: '#b0381c', luz: true },
  lamento:     { velocidad: 85, alcance: 170, radio: 6, color: '#cfe6ff', nucleo: '#ffffff', estela: '#8fa8d6', luz: true },
  orbe_vacio:  { velocidad: 95, alcance: 260, radio: 6, color: '#7d5cff', nucleo: '#e0d4ff', estela: '#3a2470', luz: true }
};

/**
 * Comportamiento en tiempo real de cada habilidad activa
 * (el daño, coste y estados siguen en datos/habilidades.js).
 * forma:
 *  corte      → golpe en arco grande (alcance, arco)
 *  giro       → golpes alrededor del jugador (radio, golpes)
 *  proyectil  → dispara 'proyectil' (n proyectiles en abanico 'apertura')
 *  rayo       → impacto instantáneo en línea con salto a enemigos cercanos
 *  lluvia     → impactos sobre la zona apuntada (impactos, radio, duracion)
 *  embestida  → el jugador avanza 'distancia' golpeando lo que atraviesa
 *  sombra     → teletransporte tras el enemigo más cercano y golpe
 *  buff / cura
 * enfriamiento: segundos
 */
const HABILIDADES_RT = {
  // Guerrero
  golpe_brutal:    { forma: 'corte', alcance: 34, arco: 150, enfriamiento: 4, empuje: 170, temblor: 4, color: '#ff8a7a' },
  grito_guerra:    { forma: 'buff', duracion: 8, enfriamiento: 16, color: '#f2c14e' },
  golpe_aturdidor: { forma: 'corte', alcance: 28, arco: 110, enfriamiento: 7, empuje: 60, temblor: 5, color: '#ffd85a', aturdeSeg: 1.6 },
  torbellino:      { forma: 'giro', radio: 34, golpes: 3, enfriamiento: 8, color: '#dfe6f0' },
  // Mago
  bola_fuego:      { forma: 'proyectil', proyectil: 'bola_fuego', enfriamiento: 2.5 },
  descarga:        { forma: 'rayo', alcance: 150, saltos: 2, radioSalto: 60, enfriamiento: 5, color: '#9fe3ff', aturdeSeg: 1.2 },
  curacion:        { forma: 'cura', enfriamiento: 12, color: '#7dffa0' },
  meteoros:        { forma: 'lluvia', impactos: 7, radio: 22, duracion: 1.3, dispersion: 34, enfriamiento: 10, color: '#ff7df0', tipo: 'meteoro' },
  // Pícaro
  punalada:        { forma: 'embestida', distancia: 52, enfriamiento: 3, color: '#ff8a7a' },
  hoja_envenenada: { forma: 'corte', alcance: 24, arco: 120, enfriamiento: 5, empuje: 40, color: '#7dd36a' },
  abanico:         { forma: 'proyectil', proyectil: 'daga', n: 8, apertura: 360, enfriamiento: 6 },
  golpe_sombrio:   { forma: 'sombra', alcance: 110, enfriamiento: 8, color: '#a385d6' },
  // Arquero
  disparo_cargado: { forma: 'proyectil', proyectil: 'flecha_perforante', enfriamiento: 3 },
  flecha_venenosa: { forma: 'proyectil', proyectil: 'flecha_veneno', enfriamiento: 4 },
  multidisparo:    { forma: 'proyectil', proyectil: 'flecha', n: 5, apertura: 50, enfriamiento: 5 },
  lluvia_flechas:  { forma: 'lluvia', impactos: 16, radio: 14, duracion: 1.5, dispersion: 32, enfriamiento: 9, color: '#dfe6f0', tipo: 'flechas' }
};

/** Estados alterados en tiempo real: daño cada 'cada' segundos durante turnos × 'segPorTurno' */
const ESTADOS_RT = {
  segPorTurno: 1.6,
  veneno:       { cada: 1, pctVida: 0.025, color: '#7dd36a' },
  quemadura:    { cada: 0.8, pctVida: 0.03, color: '#f08a24' },
  sangrado:     { cada: 1, potencia: 0.35, color: '#e0484f' },
  aturdimiento: { segundos: 1.1, color: '#f2c14e' }
};

/**
 * IA de los monstruos.
 * tipo:
 *  cuerpo     → se acerca y golpea (aviso 'preparacion' antes del golpe)
 *  saltador   → salta hacia ti (slimes)
 *  volador    → revolotea y se lanza en picado (murciélagos)
 *  distancia  → mantiene la distancia y dispara 'proyectil'
 *  embestida  → carga en línea recta (lobos, mímicos)
 *  pesado     → lento; golpe de área que hace temblar el suelo
 *  jefe       → patrón propio (ver Enemigo.iaJefe)
 * velocidad: px/s · alcance: distancia de ataque · cadencia: s entre ataques
 */
const IA_ENEMIGOS = {
  rabano:       { tipo: 'cuerpo', velocidad: 44, alcance: 15, cadencia: 1.3, preparacion: 0.35, radio: 6 },
  slime:        { tipo: 'saltador', velocidad: 34, alcance: 46, cadencia: 1.6, preparacion: 0.45, radio: 6 },
  slime_magma:  { tipo: 'saltador', velocidad: 34, alcance: 50, cadencia: 1.5, preparacion: 0.45, radio: 6, proyectil: 'lava', probDisparo: 0.35 },
  murcielago:   { tipo: 'volador', velocidad: 62, alcance: 52, cadencia: 1.4, preparacion: 0.3, radio: 5 },
  rata:         { tipo: 'cuerpo', velocidad: 52, alcance: 14, cadencia: 1.2, preparacion: 0.3, radio: 6 },
  trasgo:       { tipo: 'cuerpo', velocidad: 48, alcance: 16, cadencia: 1.1, preparacion: 0.35, radio: 6 },
  esqueleto:    { tipo: 'cuerpo', velocidad: 38, alcance: 18, cadencia: 1.4, preparacion: 0.45, radio: 6 },
  arana:        { tipo: 'distancia', velocidad: 50, alcance: 95, cadencia: 1.8, preparacion: 0.4, radio: 6, proyectil: 'escupitajo' },
  fantasma:     { tipo: 'distancia', velocidad: 36, alcance: 110, cadencia: 2.0, preparacion: 0.5, radio: 6, proyectil: 'lamento', atraviesa: true },
  lobo:         { tipo: 'embestida', velocidad: 58, alcance: 70, cadencia: 1.8, preparacion: 0.5, radio: 7, velocidadCarga: 210 },
  golem:        { tipo: 'pesado', velocidad: 24, alcance: 26, cadencia: 2.4, preparacion: 0.9, radio: 8, radioArea: 32 },
  mimico:       { tipo: 'embestida', velocidad: 46, alcance: 64, cadencia: 1.6, preparacion: 0.45, radio: 7, velocidadCarga: 190 },
  esqueleto_veterano: { tipo: 'cuerpo', velocidad: 42, alcance: 18, cadencia: 1.3, preparacion: 0.42, radio: 6 },
  arana_ceniza: { tipo: 'distancia', velocidad: 54, alcance: 100, cadencia: 1.6, preparacion: 0.38, radio: 6, proyectil: 'lava' },
  lobo_ceniza:  { tipo: 'embestida', velocidad: 62, alcance: 74, cadencia: 1.6, preparacion: 0.45, radio: 7, velocidadCarga: 230 },
  espectro_igneo: { tipo: 'distancia', velocidad: 40, alcance: 120, cadencia: 1.8, preparacion: 0.45, radio: 6, proyectil: 'lava', atraviesa: true },
  golem_obsidiana: { tipo: 'pesado', velocidad: 26, alcance: 28, cadencia: 2.2, preparacion: 0.85, radio: 8, radioArea: 36 },
  caballero_sin_rostro: { tipo: 'jefe', velocidad: 40, alcance: 30, cadencia: 1.3, preparacion: 0.5, radio: 10 },
  senor_cenizas: { tipo: 'jefe', velocidad: 44, alcance: 32, cadencia: 1.2, preparacion: 0.48, radio: 10 }
};
