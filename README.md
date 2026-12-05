# Vet Clinic API

## Indítás

1. Másold az `.env.example` fájlt `.env` névre, és töltsd ki a változókat.
2. `docker compose up -d`
3. `npm install`
4. `npm run dev`

A szerver a `PORT` környezeti változó szerinti porton indul (alapértelmezés: `3000`).

## Tesztfelhasználó

Még nincs seedelt tesztfelhasználó (auth a későbbi prototípusban).

## Megjegyzés

A `synchronize: true` csak fejlesztéshez van: a táblákat a TypeORM hozza létre az entitásokból. Élesben migráció kellene.
