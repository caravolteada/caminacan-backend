import express from "express";
import { pool } from "../db.js";

const router = express.Router();

// ✅ Obtener todos los paseadores con imagen y stats
router.get("/", async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT 
        u.id,
        u.name,
        u.profile_image AS avatar_url,
        COALESCE(w.bio, 'Paseador disponible') AS bio,
        COALESCE(w.rating_avg, 0) AS rating_avg,
        COALESCE(w.total_walks, 0) AS total_walks
      FROM users u
      LEFT JOIN walkers w ON w.user_id = u.id
      WHERE u.role = 'walker'
      ORDER BY u.name
    `);
    res.json(rows || []);
  } catch (err) {
    console.error("❌ Error en /api/walkers:", err);
    res.status(500).json({ error: "Error al obtener paseadores" });
  }
});

export default router;
