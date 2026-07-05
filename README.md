# Kōhi ☕ — Waitlist

Landing de una cafetería de especialidad con lista de espera. Los visitantes
se registran, reciben una posición en la cola y acceden a un panel privado
donde ven su lugar y un pase de acceso anticipado.

## Qué incluye

- **Landing** (`public/index.html`): marca, filosofía del café y llamadas a la acción.
- **Registro** (`public/register.html`): alta en la waitlist con la posición asignada.
- **Login** (`public/login.html`): autenticación con JWT.
- **Dashboard** (`public/dashboard.html`): saludo, posición `#N de M`, barra de
  progreso y QR ficticio.

## Stack

- **Backend**: Node.js + Express.
- **Base de datos**: SQLite mediante el módulo integrado `node:sqlite`
  (SQL crudo, sin ORM). El esquema se crea al vuelo si la base no existe.
- **Auth**: contraseñas con `bcryptjs`, sesión con `jsonwebtoken` (JWT).
- **Frontend**: HTML y CSS vanilla, sin frameworks. Paleta oscura con acento
  dorado y tipografía de aire japonés minimalista.

## Cómo ejecutar

```bash
npm install
npm start
# http://localhost:3000
```

## Endpoints

| Método | Ruta            | Descripción                                              |
|--------|-----------------|----------------------------------------------------------|
| POST   | `/api/register` | Alta en la waitlist. Devuelve la posición asignada.      |
| POST   | `/api/login`    | Verifica credenciales y devuelve un JWT.                 |
| GET    | `/api/me`       | (Protegido) Nombre, email, posición y total en la cola.  |
