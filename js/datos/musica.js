/* =====================================================================
   DATOS: MÚSICA Y SONIDOS (sintetizados con Web Audio, sin archivos)
   ---------------------------------------------------------------------
   Pistas: notas separadas por espacios (una por semicorchea).
   '.' = silencio. Melodía y bajo se repiten en bucle por separado.
   Sonidos: listas de [frecuencia, duración] o barridos/ruido.
   ===================================================================== */
const MUSICA = {
  pueblo: {
    bpm: 92, ondaMelodia: 'triangle', ondaBajo: 'triangle', volumen: 0.5,
    melodia: 'E5 . G5 . A5 . G5 E5 D5 . E5 . . . . . C5 . D5 . E5 . G5 . A5 . . . G5 . . . E5 . G5 . A5 . C6 . B5 . A5 . G5 . . . A5 . G5 . E5 . D5 . C5 . . . . . . .',
    bajo: 'C3 . . . G3 . . . A2 . . . E3 . . . F2 . . . C3 . . . G2 . . . G3 . . .'
  },
  gremio: {
    bpm: 104, ondaMelodia: 'square', ondaBajo: 'triangle', volumen: 0.32,
    melodia: 'D5 . F5 . A5 . F5 . G5 . E5 . C5 . . . D5 . F5 . A5 . D6 . C6 . A5 . F5 . . . G5 . A5 . F5 . D5 . E5 . C5 . A4 . . . D5 . . . . . . . . . . . . . . .',
    bajo: 'D3 . A3 . D3 . A3 . C3 . G3 . C3 . G3 . A2 . E3 . A2 . E3 . D3 . A3 . D3 . . .'
  },
  torre: {
    bpm: 72, ondaMelodia: 'triangle', ondaBajo: 'sine', volumen: 0.5,
    melodia: 'A4 . . . C5 . . . B4 . . . E4 . . . A4 . . . C5 . . . D5 . . . E5 . . . F5 . . . E5 . . . D5 . . . B4 . . . C5 . . . B4 . . . A4 . . . . . . .',
    bajo: 'A2 . . . . . . . E2 . . . . . . . F2 . . . . . . . E2 . . . . . . .'
  },
  combate: {
    bpm: 150, ondaMelodia: 'square', ondaBajo: 'triangle', volumen: 0.3,
    melodia: 'E5 E5 . G5 . E5 . B4 . E5 . G5 A5 . G5 . E5 E5 . G5 . E5 . D5 . C5 . B4 . . . . E5 E5 . G5 . E5 . B4 . E5 . A5 B5 . A5 . G5 . F#5 . G5 . A5 . B5 . . . . . . .',
    bajo: 'E2 E3 E2 E3 E2 E3 E2 E3 C2 C3 C2 C3 D2 D3 D2 D3'
  },
  jefe: {
    bpm: 160, ondaMelodia: 'sawtooth', ondaBajo: 'square', volumen: 0.22,
    melodia: 'D5 . D5 F5 . D5 A5 . G#5 . G5 . F5 . E5 . D5 . D5 F5 . D5 A5 . C6 . A#5 . A5 . G5 . F5 . F5 G5 . F5 E5 . D5 . C#5 . D5 . E5 . A5 . . . G5 . F5 . E5 . C#5 . . . . . . .',
    bajo: 'D2 D2 D3 D2 A#1 A#1 A#2 A#1 G1 G1 G2 G1 A1 A1 A2 A#1'
  }
};

const SONIDOS = {
  click:     { onda: 'square', notas: [[880, 0.03]], vol: 0.12 },
  abrir:     { onda: 'triangle', notas: [[660, 0.05], [880, 0.07]], vol: 0.25 },
  error:     { onda: 'square', notas: [[220, 0.07], [175, 0.1]], vol: 0.18 },
  moneda:    { onda: 'square', notas: [[988, 0.05], [1319, 0.12]], vol: 0.15 },
  equipar:   { ruido: 0.05, onda: 'triangle', notas: [[440, 0.05], [660, 0.06]], vol: 0.2 },
  curar:     { onda: 'triangle', notas: [[523, 0.06], [659, 0.06], [784, 0.06], [1047, 0.14]], vol: 0.25 },
  nivel:     { onda: 'square', notas: [[523, 0.08], [659, 0.08], [784, 0.08], [1047, 0.25]], vol: 0.18 },
  raro:      { onda: 'triangle', notas: [[784, 0.06], [988, 0.06], [1175, 0.14]], vol: 0.25 },
  epico:     { onda: 'square', notas: [[523, 0.08], [784, 0.08], [1047, 0.08], [1568, 0.35]], vol: 0.18 },
  golpe:     { ruido: 0.08, filtro: 1400, barrido: [220, 90, 0.08], vol: 0.3 },
  critico:   { ruido: 0.14, filtro: 2200, barrido: [330, 70, 0.14], vol: 0.35 },
  recibir:   { ruido: 0.1, filtro: 700, barrido: [160, 60, 0.1], vol: 0.3 },
  magia:     { barrido: [300, 1100, 0.18], onda: 'sawtooth', vol: 0.14 },
  muerte:    { barrido: [420, 70, 0.35], onda: 'square', vol: 0.15 },
  victoria:  { onda: 'square', notas: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.25], [784, 0.1], [1047, 0.4]], vol: 0.16 },
  derrota:   { onda: 'triangle', notas: [[392, 0.22], [349, 0.22], [311, 0.22], [262, 0.6]], vol: 0.25 },
  encuentro: { onda: 'square', notas: [[220, 0.05], [330, 0.05], [440, 0.05], [660, 0.12]], vol: 0.15 },
  huir:      { barrido: [200, 900, 0.25], onda: 'triangle', vol: 0.2 },
  carga:     { barrido: [90, 420, 0.7], onda: 'sawtooth', vol: 0.12 },
  cofre:     { onda: 'triangle', notas: [[659, 0.06], [784, 0.06], [988, 0.06], [1319, 0.16]], vol: 0.25 },
  carta:     { onda: 'triangle', notas: [[1047, 0.05], [1319, 0.09]], vol: 0.2 },
  martillo:  { ruido: 0.05, filtro: 3000, notas: [[1200, 0.04]], onda: 'square', vol: 0.15 },
  puerta:    { ruido: 0.12, filtro: 500, vol: 0.2 },
  // Combate en tiempo real
  tajo:      { ruido: 0.06, filtro: 3200, barrido: [900, 300, 0.06], onda: 'triangle', vol: 0.12 },
  flecha:    { ruido: 0.05, filtro: 4200, barrido: [1400, 600, 0.05], onda: 'triangle', vol: 0.1 },
  esquiva:   { ruido: 0.12, filtro: 1800, vol: 0.12 },
  explosion: { ruido: 0.3, filtro: 600, barrido: [180, 40, 0.3], onda: 'square', vol: 0.3 },
  recoger:   { onda: 'triangle', notas: [[1175, 0.04], [1568, 0.07]], vol: 0.13 },
  rayo:      { ruido: 0.18, filtro: 5000, barrido: [1800, 200, 0.18], onda: 'sawtooth', vol: 0.16 },
  aviso:     { onda: 'square', notas: [[392, 0.06], [392, 0.06]], vol: 0.1 },
  fase:      { barrido: [80, 600, 0.9], onda: 'sawtooth', vol: 0.18 }
};
