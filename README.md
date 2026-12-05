# Vet Clinic API

## Indítás

1. Másold az `.env.example` fájlt `.env` névre, és töltsd ki a változókat.
2. `docker compose up -d`
3. `npm install`
4. `npm run dev`

A szerver a `PORT` környezeti változó szerinti porton indul (alapértelmezés: `3000`).

## Fő erőforrás (animals)

CRUD végpontok: `GET/POST /api/v1/animals`, `GET/PATCH/DELETE /api/v1/animals/:id`.
A válasz mindig `AnimalDto` (mapper), sosem az entitás. A törlés logikai (`status: inactive`).

## Tesztfelhasználó

Indításkor létrejön egy ideiglenes demo gazda (`demo@vet.local`), amíg az auth (JWT) nincs kész.
Bejelentkezés még nincs — a `POST /animals` erre a demo ownerre ír.

## Megjegyzés

A `synchronize: true` csak fejlesztéshez van: a táblákat a TypeORM hozza létre az entitásokból. Élesben migráció kellene.