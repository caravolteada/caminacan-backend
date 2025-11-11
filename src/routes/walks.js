import express from 'express';
import { pool } from '../db.js';
import { authRequired } from '../middleware/auth.js';

const router = express.Router();
router.use(authRequired);

// Precio rápido
router.get('/price', async (req, res) => {
  const minutes = parseInt(req.query.minutes || '30', 10);
  const base = 2.0;      // base USD
  const per15 = 1.5;     // por cada 15 minutos
  const blocks = Math.ceil(minutes / 15);
  const price = +(base + per15 * blocks).toFixed(2);
  res.json({ minutes, price });
});

// Crear solicitud de paseo (cliente)
router.post('/', async (req, res) => {
  try {
    const { walker_id, dog_id, scheduled_at, duration_min, price_usd, location_start, location_notes } = req.body;
    // Verifica que dog pertenezca al cliente
    const { rows: owns } = await pool.query('SELECT id FROM dogs WHERE id=$1 AND owner_id=$2', [dog_id, req.user.id]);
    if (!owns.length) return res.status(400).json({ error: 'Perro no pertenece al cliente' });

    const { rows } = await pool.query(
      `INSERT INTO walks 
       (client_id, walker_id, dog_id, status, scheduled_at, duration_min, price_usd, location_start, location_notes)
       VALUES ($1,$2,$3,'requested',$4,$5,$6,$7,$8)
       RETURNING *`,
      [req.user.id, walker_id, dog_id, scheduled_at, duration_min, price_usd, location_start, location_notes]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error creando paseo' });
  }
});

// Listado “me” (según rol)
router.get('/me', async (req, res) => {
  try {
    if (req.user.role === 'client') {
      const { rows } = await pool.query(
        `SELECT w.*, d.name as dog_name, u.name as walker_name
         FROM walks w
         JOIN dogs d ON w.dog_id=d.id
         JOIN users u ON w.walker_id=u.id
         WHERE w.client_id=$1
         ORDER BY w.created_at DESC`,
        [req.user.id]
      );
      return res.json(rows);
    } else if (req.user.role === 'walker') {
      const { rows } = await pool.query(
        `SELECT w.*, d.name as dog_name, u.name as client_name
         FROM walks w
         JOIN dogs d ON w.dog_id=d.id
         JOIN users u ON w.client_id=u.id
         WHERE w.walker_id=$1
         ORDER BY w.created_at DESC`,
        [req.user.id]
      );
      return res.json(rows);
    }
    res.status(400).json({ error: 'Rol desconocido' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error listando paseos' });
  }
});

// Paseador actualiza estado
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body; // accepted, in_progress, completed, cancelled
    const valid = ['accepted','in_progress','completed','cancelled'];
    if (!valid.includes(status)) return res.status(400).json({ error: 'Estado inválido' });
    const { rows } = await pool.query(
      `UPDATE walks SET status=$1, updated_at=NOW()
       WHERE id=$2 AND walker_id=$3 RETURNING *`,
      [status, req.params.id, req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Paseo no encontrado' });
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error actualizando estado' });
  }
});

export default router;
