# CaminaCan – Server (Express + Postgres)
Scripts:
- `npm run dev` – nodemon
- `npm start` – node

Rutas clave (prefijo /api):
- POST   /auth/register
- POST   /auth/login
- GET    /walkers             (listado de paseadores)
- GET    /parks               (parques cercanos – demo)
- CRUD   /dogs                (perros del cliente)
- POST   /walks               (crear solicitud de paseo)
- GET    /walks/me            (según rol: cliente ve sus pedidos, paseador ve solicitudes e historial)
- PATCH  /walks/:id/status    (paseador acepta / completa / cancela)
- GET    /walks/price?minutes=30  (cálculo rápido de precio)
