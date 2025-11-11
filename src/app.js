import express from 'express'
import cors from 'cors'
import bodyParser from 'body-parser'

import authRoutes from './routes/auth.js'
import dogsRoutes from './routes/dogs.js'
import walkersRoutes from './routes/walkers.js'
import parksRoutes from './routes/parks.js'
import walksRoutes from './routes/walks.js'
import feetRoutes from './routes/feet.js'   // 👈 importar aquí (solo)

// MIGRACIONES AUTOMÁTICAS
import fs from 'fs';
import { pool } from './db.js';

async function runMigrations() {
  try {
    const sql = fs.readFileSync('./migrations.sql', 'utf8');
    const statements = sql.split(';').filter(stmt => stmt.trim());
    
    for (const statement of statements) {
      if (statement.trim()) {
        await pool.query(statement);
      }
    }
    console.log('✅ Migraciones ejecutadas correctamente');
  } catch (error) {
    console.log('ℹ️ Las tablas ya existen:', error.message);
  }
}

runMigrations();

const app = express()                       // 👈 crear app primero

import path from 'path'
import { fileURLToPath } from 'url'

// Necesario para rutas absolutas (Windows)
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// ✅ Hacer pública la carpeta uploads
app.use('/uploads', express.static(path.join(__dirname, '../uploads')))


app.use(cors({ 
  origin: [
    'https://caminacan.desarrollodes1.sg-host.com',
    'http://localhost:5173'
  ],
  credentials: true 
}))
app.use(express.json())
app.use(bodyParser.urlencoded({ extended: true }))

// Rutas
app.use('/api/auth', authRoutes)
app.use('/api/dogs', dogsRoutes)
app.use('/api/walkers', walkersRoutes)
app.use('/api/parks', parksRoutes)
app.use('/api/walks', walksRoutes)
app.use('/api/feet', feetRoutes)             // 👈 usar después de crear app

// Carpeta pública para imágenes
app.use('/uploads', express.static('uploads'))


// Puerto
const PORT = process.env.PORT || 3000
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`))
