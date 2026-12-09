/* =====================================================================
   SERVIDOR MULTIJUGADOR — La Torre de los Cien Pisos
   ---------------------------------------------------------------------
   Node.js + Express + Socket.IO. Hace dos cosas:
     1. Sirve el juego (index.html, css/, js/) en http://localhost:3000
     2. Gestiona el mundo compartido: todos los que entran juegan juntos
        (máximo 8). También admite salas con código.

   El servidor NO simula el combate (así es muy ligero y gratis de
   alojar). En cada zona del mundo manda un jugador: la "autoridad",
   que es quien lleva más tiempo en esa zona. Su juego mueve a los
   monstruos y reparte los golpes; los demás reciben su estado y le
   envían el daño que hacen. Si la autoridad se va, el siguiente toma
   el relevo automáticamente.

   Arranque:  cd servidor  →  npm install  →  npm start
   ===================================================================== */
const http = require('http');
const os = require('os');
const path = require('path');
const express = require('express');
const { Server } = require('socket.io');

const PUERTO = process.env.PORT || 3000;
const MAX_JUGADORES = 8;
const RAIZ = path.join(__dirname, '..');

/* ------------------------------ Archivos del juego ------------------------------ */
const app = express();
app.get('/', (req, res) => res.sendFile(path.join(RAIZ, 'index.html')));
app.use('/css', express.static(path.join(RAIZ, 'css')));
app.use('/js', express.static(path.join(RAIZ, 'js')));
app.get('/estado', (req, res) => res.json({ ok: true, salas: salas.size, jugadores: [...salas.values()].reduce((s, x) => s + x.jugadores.size, 0) }));

const servidor = http.createServer(app);
const io = new Server(servidor, { cors: { origin: '*' } });

/* ------------------------------ Salas ------------------------------ */
/** codigo → { codigo, anfitrion, contador, jugadores: Map(id → jugador) } */
const salas = new Map();
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // sin O/0 ni I/1 para no confundirse

function nuevoCodigo() {
  let c;
  do { c = Array.from({ length: 5 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join(''); } while (salas.has(c));
  return c;
}

/** Datos públicos de un jugador (lo que ven los demás) */
function publico(j) {
  return { id: j.id, perfil: j.perfil, zona: j.zona, estado: j.estado };
}

/** En cada zona manda el jugador que lleva más tiempo en ella */
function autoridades(sala) {
  const res = {};
  for (const j of sala.jugadores.values()) {
    if (!j.zona) continue;
    const actual = res[j.zona] && sala.jugadores.get(res[j.zona]);
    if (!actual || j.desde < actual.desde) res[j.zona] = j.id;
  }
  return res;
}

function avisarAutoridades(sala) {
  io.to(sala.codigo).emit('autoridades', autoridades(sala));
}

function salirDeSala(socket) {
  const codigo = socket.data.sala;
  if (!codigo || !salas.has(codigo)) return;
  const sala = salas.get(codigo);
  sala.jugadores.delete(socket.id);
  socket.leave(codigo);
  socket.data.sala = null;
  if (sala.jugadores.size === 0) { salas.delete(codigo); console.log(`[sala ${codigo}] cerrada`); return; }
  if (sala.anfitrion === socket.id) sala.anfitrion = sala.jugadores.keys().next().value;
  io.to(codigo).emit('jugadorSale', { id: socket.id, anfitrion: sala.anfitrion });
  avisarAutoridades(sala);
  console.log(`[sala ${codigo}] sale un jugador (${sala.jugadores.size}/${MAX_JUGADORES})`);
}

function entrarEnSala(socket, sala, perfil) {
  const j = { id: socket.id, perfil, zona: null, estado: null, desde: Date.now() };
  sala.jugadores.set(socket.id, j);
  socket.join(sala.codigo);
  socket.data.sala = sala.codigo;
  socket.to(sala.codigo).emit('jugadorEntra', publico(j));
  console.log(`[sala ${sala.codigo}] entra ${perfil && perfil.nombre} (${sala.jugadores.size}/${MAX_JUGADORES})`);
  return {
    ok: true, codigo: sala.codigo, yo: socket.id, anfitrion: sala.anfitrion,
    jugadores: [...sala.jugadores.values()].filter(x => x.id !== socket.id).map(publico),
    autoridades: autoridades(sala)
  };
}

/* ------------------------------ Conexiones ------------------------------ */
io.on('connection', (socket) => {
  const sala = () => salas.get(socket.data.sala);

  socket.on('crear', (perfil, responder) => {
    salirDeSala(socket);
    const s = { codigo: nuevoCodigo(), anfitrion: socket.id, jugadores: new Map() };
    salas.set(s.codigo, s);
    console.log(`[sala ${s.codigo}] creada por ${perfil && perfil.nombre}`);
    responder && responder(entrarEnSala(socket, s, perfil));
  });

  socket.on('unirse', ({ codigo, perfil } = {}, responder) => {
    const s = salas.get(String(codigo || '').toUpperCase().trim());
    if (!s) return responder && responder({ error: 'No existe ninguna sala con ese código.' });
    if (s.jugadores.size >= MAX_JUGADORES) return responder && responder({ error: 'La sala está llena (máximo ' + MAX_JUGADORES + ' jugadores).' });
    salirDeSala(socket);
    responder && responder(entrarEnSala(socket, s, perfil));
  });

  // Mundo compartido: todos los que se conectan entran en la misma sala ("MUNDO")
  socket.on('mundo', (perfil, responder) => {
    let s = salas.get('MUNDO');
    if (!s) { s = { codigo: 'MUNDO', anfitrion: socket.id, jugadores: new Map() }; salas.set('MUNDO', s); }
    if (s.jugadores.size >= MAX_JUGADORES) return responder && responder({ error: 'El mundo está lleno (máximo ' + MAX_JUGADORES + ' jugadores).' });
    salirDeSala(socket);
    if (!salas.has('MUNDO')) salas.set('MUNDO', s);
    if (!s.jugadores.size) s.anfitrion = socket.id;
    responder && responder(entrarEnSala(socket, s, perfil));
  });

  socket.on('salir', () => salirDeSala(socket));

  // Perfil (nombre, clase, aspecto, equipo visible)
  socket.on('perfil', (perfil) => {
    const s = sala(); if (!s) return;
    const j = s.jugadores.get(socket.id); if (!j) return;
    j.perfil = perfil;
    socket.to(s.codigo).emit('perfil', { id: socket.id, perfil });
  });

  // Posición, zona y vida (unas 12 veces por segundo)
  socket.on('estado', (estado) => {
    const s = sala(); if (!s || !estado) return;
    const j = s.jugadores.get(socket.id); if (!j) return;
    const cambioZona = j.zona !== estado.zona;
    if (cambioZona) { j.zona = estado.zona; j.desde = Date.now(); }
    j.estado = estado;
    socket.to(s.codigo).volatile.emit('estado', { id: socket.id, ...estado });
    if (cambioZona) avisarAutoridades(s);
  });

  // ¿Quién manda en esta zona? (antes de entrar en un piso de la Torre)
  socket.on('consultar', (zona, responder) => {
    const s = sala(); if (!s) return responder && responder(null);
    const a = autoridades(s)[zona];
    responder && responder(a && a !== socket.id ? a : null);
  });

  // Mensajes de juego: a = 'zona' (los de mi zona), 'sala' (todos) o el id de un jugador
  socket.on('msg', ({ a, tipo, datos } = {}) => {
    const s = sala(); if (!s || !tipo) return;
    const yo = s.jugadores.get(socket.id); if (!yo) return;
    const paquete = { de: socket.id, tipo, datos };
    if (a === 'sala') socket.to(s.codigo).emit('msg', paquete);
    else if (a === 'zona') { for (const j of s.jugadores.values()) if (j.id !== socket.id && j.zona === yo.zona) io.to(j.id).emit('msg', paquete); }
    else if (s.jugadores.has(a)) io.to(a).emit('msg', paquete);
  });

  socket.on('disconnect', () => salirDeSala(socket));
});

/* ------------------------------ Arranque ------------------------------ */
servidor.listen(PUERTO, () => {
  console.log('\n  ╔══════════════════════════════════════════════╗');
  console.log('  ║   La Torre de los Cien Pisos · servidor      ║');
  console.log('  ╚══════════════════════════════════════════════╝\n');
  console.log(`  En este ordenador:   http://localhost:${PUERTO}`);
  for (const lista of Object.values(os.networkInterfaces())) {
    for (const red of lista || []) {
      if (red.family === 'IPv4' && !red.internal) console.log(`  En tu red (Wi-Fi):   http://${red.address}:${PUERTO}`);
    }
  }
  console.log('\n  Pulsa Ctrl + C para apagarlo.\n');
});
