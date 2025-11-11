import jwt from 'jsonwebtoken'

// Middleware que protege las rutas privadas
export function authRequired(req, res, next) {
  const authHeader = req.headers.authorization
  if (!authHeader) {
    return res.status(401).json({ error: 'Token no proporcionado' })
  }

  // El formato esperado es: "Bearer <token>"
  const token = authHeader.split(' ')[1]
  if (!token) {
    return res.status(401).json({ error: 'Token inválido' })
  }

  try {
    const secret = process.env.JWT_SECRET || 'secreto123'
    const decoded = jwt.verify(token, secret)
    req.user = decoded // Guarda los datos del usuario en la request
    next()
  } catch (err) {
    return res.status(403).json({ error: 'Token inválido o expirado' })
  }
}
