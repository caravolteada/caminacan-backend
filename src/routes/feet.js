import express from 'express'
import multer from 'multer'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'
import { pool } from '../db.js'
import { authRequired } from '../middleware/auth.js'

const router = express.Router()
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// 🧩 Configuración de multer para subir imágenes
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads'))
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname)
    const name = Date.now() + '-' + Math.round(Math.random() * 1e9) + ext
    cb(null, name)
  }
})
const upload = multer({ storage })

// 🟢 Obtener todas las publicaciones
router.get('/', async (req, res) => {
  const { rows } = await pool.query(`
    SELECT p.*, u.name 
    FROM feet_posts p
    JOIN users u ON p.user_id = u.id
    ORDER BY p.created_at DESC
  `)
  res.json(rows)
})

// 🟢 Crear nueva publicación
router.post('/', authRequired, upload.single('image'), async (req, res) => {
  const text = req.body.text || ''
  const url = req.file ? `http://localhost:4000/uploads/${req.file.filename}` : null

  await pool.query(`
    INSERT INTO feet_posts (user_id, text, image_url)
    VALUES ($1, $2, $3)
  `, [req.user.id, text, url])

  res.json({ ok: true })
})

// 🟢 Dar like a una publicación
router.post('/:id/like', authRequired, async (req, res) => {
  const { id } = req.params
  await pool.query(`UPDATE feet_posts SET likes = likes + 1 WHERE id = $1`, [id])
  res.json({ ok: true })
})

// 🟢 Obtener comentarios de un post
router.get('/:id/comments', async (req, res) => {
  const postId = req.params.id
  const { rows } = await pool.query(`
    SELECT c.id, c.text, c.created_at, u.name
    FROM feet_comments c
    JOIN users u ON c.user_id = u.id
    WHERE c.post_id = $1
    ORDER BY c.created_at ASC
  `, [postId])
  res.json(rows)
})

// 🟢 Agregar comentario
router.post('/:id/comments', authRequired, async (req, res) => {
  const postId = req.params.id
  const { text } = req.body
  if (!text?.trim()) return res.status(400).json({ error: 'Comentario vacío' })

  await pool.query(`
    INSERT INTO feet_comments (post_id, user_id, text)
    VALUES ($1, $2, $3)
  `, [postId, req.user.id, text])

  res.json({ ok: true })
})

// 🟢 Editar publicación (solo autor)
router.put('/:id', authRequired, async (req, res) => {
  const { id } = req.params
  const { text } = req.body

  const { rows } = await pool.query('SELECT user_id FROM feet_posts WHERE id = $1', [id])
  if (rows.length === 0) return res.status(404).json({ error: 'Publicación no encontrada' })
  if (rows[0].user_id !== req.user.id) return res.status(403).json({ error: 'No autorizado' })

  await pool.query('UPDATE feet_posts SET text = $1 WHERE id = $2', [text, id])
  res.json({ ok: true })
})

// 🔹 Eliminar publicación (solo autor)
router.delete('/:id', authRequired, async (req, res) => {
  const { id } = req.params

  // Verifica que la publicación exista
  const { rows } = await pool.query('SELECT user_id, image_url FROM feet_posts WHERE id = $1', [id])
  if (rows.length === 0) return res.status(404).json({ error: 'Publicación no encontrada' })
  if (rows[0].user_id !== req.user.id) return res.status(403).json({ error: 'No autorizado' })

  // 🧹 Borra los likes y comentarios antes del post
  await pool.query('DELETE FROM feet_likes WHERE post_id = $1', [id])
  await pool.query('DELETE FROM feet_comments WHERE post_id = $1', [id])

  // Borra el post
  await pool.query('DELETE FROM feet_posts WHERE id = $1', [id])

  // Borra la imagen física si existe
  const imagePath = rows[0].image_url?.replace('http://localhost:4000/', '')
  if (imagePath) {
    const fullPath = path.join(process.cwd(), imagePath)
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath)
  }

  res.json({ ok: true })
})

// ✅ Obtener todas las publicaciones con info de usuario
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT 
        f.id,
        f.text,
        f.image_url,
        f.created_at,
        f.user_id,
        u.name AS user_name,
        u.profile_image AS user_image,
        (
          SELECT COUNT(*)::int FROM feet_likes WHERE post_id = f.id
        ) AS likes
      FROM feet_posts f
      JOIN users u ON f.user_id = u.id
      ORDER BY f.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error("❌ Error al obtener publicaciones:", err);
    res.status(500).json({ error: "Error al obtener publicaciones" });
  }
});




export default router
