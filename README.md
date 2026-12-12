# Vet Clinic API

Sajnos csak a 8. feladatig jutottam idő hiányában. A 9. feladat csak részben van megvalósítva. A breeds végpontok még nincsenek implementálva.

## Indítás
1. Másold az `.env.example` fájlt és nevezd át `.env` névre.
2. `docker compose up -d`
3. `npm install`
4. `npm run dev`

## Tesztelés

Az API fusson (`npm run dev`), a kezelés-tesztekhez pedig legyen `DEMO=true` a `.env`-ben.

Megjegyzés: a `03-breeds` három kérése várhatóan hibázik, mert a `/breeds` végpont még nincs implementálva.

A tokeneket és azonosítókat a collection változók mentik, hogy a következő tesztek zökkenőmentesen fussanak, ezért fontos a futtatási sorrend.  

A regisztáció jelenlegi timestamp alapján regisztrál egy egyedi demo felhasználót, így a kollekció többször is futtatható.

### Postman

1. Importáld a `vet-clinic.postman_collection.json` fájlt.
2. A Collection Runnerben futtasd a teljes collectiont egyszerre, vagy a teszteket egyesével sorrendben.

### Bruno

1. Nyisd meg csak a `bruno-vet-clinic/Vet Clinic Bruno Repeatable` kollekciót.
2. Válaszd a `dev` környezetet.
3. Futtasd a számozott mappákat sorrendben.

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

## Commit előzmények

A haladásomat számos kisebb committal dokumentáltam, nagyjából követve a Conventional Commits szabályait, hogy bizonyítsam, hogy nem az AI oldotta meg helyettem a feladatot.

![Commit előzmények](docs/images/commit-history.png)
