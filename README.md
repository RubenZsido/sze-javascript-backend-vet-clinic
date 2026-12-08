# Vet Clinic API

## Indítás

1. Másold az `.env.example` fájlt `.env` névre, és töltsd ki a változókat (`JWT_SECRET`, `JWT_EXPIRES_IN=1h`).
2. `docker compose up -d`
3. `npm install`
4. `npm run dev`

A szerver a `PORT` környezeti változó szerinti porton indul (alapértelmezés: `3000`).
Böngészős hívás csak az `ALLOWED_ORIGIN` originről engedélyezett (példa: `http://localhost:5173`).
A napló pino. Jelszó, token és az `Authorization` fejléc nem kerül bele.

## Auth

- `POST /api/v1/auth/register` és `POST /api/v1/auth/login` → `{ accessToken, user }`
- Védett végpontok: `Authorization: Bearer <accessToken>`
- Indításkor seed admin: `admin@example.com` / `AdminPass123!`

## E-mail

A sikeres regisztráció (`POST /api/v1/auth/register`) üdvözlő e-mailt küld.
Üres `SMTP_HOST` esetén Ethereal fut, a preview URL a szerver logban jelenik meg.
Mailtraphez ugyanazokat az SMTP változókat töltsd ki a sandboxból.

## Fő erőforrás (animals)

CRUD végpontok: `GET/POST /api/v1/animals`, `GET/PATCH/DELETE /api/v1/animals/:id` (JWT kötelező).
A válasz mindig `AnimalDto` (mapper), sosem az entitás. A törlés logikai (`status: inactive`).

## Megjegyzés

A `synchronize: true` csak fejlesztéshez van: a táblákat a TypeORM hozza létre az entitásokból. Élesben migráció kellene.
