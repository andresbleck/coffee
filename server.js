'use strict';

const path = require('path');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { DatabaseSync } = require('node:sqlite');

const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'kohi-dev-secret-cambiar-en-produccion';
const JWT_EXPIRES_IN = '7d';
const BCRYPT_ROUNDS = 10;

// --- Base de datos (SQLite directo, sin ORM) ---
// Nota: en este entorno WDAC bloquea los addons nativos (better-sqlite3),
// así que usamos el módulo integrado node:sqlite, con la misma API síncrona
// de prepare/run/get. SQL crudo, sin ORM.
const db = new DatabaseSync(path.join(__dirname, 'kohi.db'));

// Esquema: se crea al vuelo si la base de datos aún no existe,
// para que el proyecto arranque de cero sin ficheros previos.
db.exec(`
  CREATE TABLE IF NOT EXISTS waitlist (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    position INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

const insertUser = db.prepare(
  'INSERT INTO waitlist (name, email, password_hash, position) VALUES (?, ?, ?, ?)'
);
const findByEmail = db.prepare('SELECT * FROM waitlist WHERE email = ?');
const findById = db.prepare(
  'SELECT id, name, email, position FROM waitlist WHERE id = ?'
);
const maxPosition = db.prepare(
  'SELECT COALESCE(MAX(position), 0) AS maxPos FROM waitlist'
);
const countAll = db.prepare('SELECT COUNT(*) AS total FROM waitlist');

// --- App ---
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Middleware de autenticación JWT
function authRequired(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Token no proporcionado' });
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
}

// POST /api/register
app.post('/api/register', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) {
    return res
      .status(400)
      .json({ error: 'Faltan campos: name, email y password son obligatorios' });
  }

  try {
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const nextPosition = maxPosition.get().maxPos + 1;
    const info = insertUser.run(name, email, passwordHash, nextPosition);

    return res.status(201).json({
      success: true,
      message: '¡Estás en la lista de espera!',
      id: Number(info.lastInsertRowid),
      position: nextPosition,
    });
  } catch (err) {
    if (String(err.message).includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'Ese email ya está registrado' });
    }
    console.error('Error en /api/register:', err);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// POST /api/login
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res
      .status(400)
      .json({ error: 'Faltan campos: email y password son obligatorios' });
  }

  try {
    const user = findByEmail.get(email);
    if (!user) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );
    return res.json({ success: true, token });
  } catch (err) {
    console.error('Error en /api/login:', err);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /api/me (protegido)
app.get('/api/me', authRequired, (req, res) => {
  try {
    const user = findById.get(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    const total = countAll.get().total;
    return res.json({
      name: user.name,
      email: user.email,
      position: user.position,
      total,
    });
  } catch (err) {
    console.error('Error en /api/me:', err);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.listen(PORT, () => {
  console.log(`Kōhi backend escuchando en http://localhost:${PORT}`);
});
