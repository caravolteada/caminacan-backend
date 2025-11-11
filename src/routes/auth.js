import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db.js';
import { authRequired } from '../middleware/auth.js'


const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!['client','walker'].includes(role)) {
      return res.status(400).json({ error: 'Rol inválido' });
    }
    const { rows: exists } = await pool.query('SELECT id FROM users WHERE email=$1', [email]);
    if (exists.length) return res.status(400).json({ error: 'Email ya registrado' });
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO users (name,email,password_hash,role) VALUES ($1,$2,$3,$4) RETURNING id,name,role`,
      [name, email, hash, role]
    );
    const user = rows[0];
    const token = jwt.sign({ id: user.id, name: user.name, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error registrando usuario' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const { rows } = await pool.query('SELECT id,name,role,password_hash FROM users WHERE email=$1', [email]);
    if (!rows.length) return res.status(400).json({ error: 'Credenciales inválidas' });
    const u = rows[0];
    const ok = await bcrypt.compare(password, u.password_hash);
    if (!ok) return res.status(400).json({ error: 'Credenciales inválidas' });
    const token = jwt.sign({ id: u.id, name: u.name, role: u.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: u.id, name: u.name, role: u.role } });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
});

import multer from 'multer'
import path from 'path'

// Configuración multer para imagen de perfil
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) =>
    cb(null, 'profile_' + Date.now() + path.extname(file.originalname))
})
const upload = multer({ storage })

// 🔹 Obtener perfil actual
router.get('/profile', authRequired, async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, name, email, role, profile_image FROM users WHERE id = $1',
    [req.user.id]
  )
  res.json(rows[0])
})

// 🔹 Actualizar perfil (nombre o imagen)
router.put('/profile', authRequired, upload.single('image'), async (req, res) => {
  const { name } = req.body
  const imageUrl = req.file
    ? `http://localhost:4000/uploads/${req.file.filename}`
    : null

  await pool.query(
    'UPDATE users SET name = COALESCE($1, name), profile_image = COALESCE($2, profile_image) WHERE id = $3',
    [name || null, imageUrl, req.user.id]
  )
  res.json({ ok: true })
})


export default router;
