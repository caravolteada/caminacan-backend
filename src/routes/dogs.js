import express from 'express';
import { pool } from '../db.js';
import { authRequired } from '../middleware/auth.js';

const router = express.Router();

// Dueño crea/lista/borra sus perros
router.use(authRequired);

router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM dogs WHERE owner_id=$1 ORDER BY created_at DESC', [req.user.id]);
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error listando perros' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, breed, weight_kg, notes } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO dogs (owner_id,name,breed,weight_kg,notes) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [req.user.id, name, breed, weight_kg, notes]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error creando perro' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM dogs WHERE id=$1 AND owner_id=$2', [req.params.id, req.user.id]);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error eliminando perro' });
  }
});

export default router;
