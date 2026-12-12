# Vet Clinic API

Sajnos csak a 8. feladatig jutottam idő hiányában. A 9. feladat csak részben van megvalósítva. A breeds végpontok még nincsenek implementálva.

## Indítás

1. Másold az `.env.example` fájlt `.env` névre.
2. `docker compose up -d`
3. `npm install`
4. `npm run dev`

## Tesztelés

Futtasd az API-t (`npm run dev`). Kezelés-tesztekhez: `DEMO=true` a `.env`-ben.

**Tesztfelhasználó (seed):** `admin@example.com` / `AdminPass123!`

A Postman/Bruno collection változói mentik a tokeneket; futtasd **sorrendben**. A regisztráció timestamp alapján egyedi usert hoz, így a kollekció ismételhető. A `03-breeds` kérések várhatóan hibáznak (végpont nincs).

Regisztráció után az üdvözlő e-mail Ethereal preview URL-je a szerver naplójában (pino) jelenik meg.

Ha nem látsz logot, ellenőrizd, hogy az alkalmazás a `.env`-ben megadott porton fut-e (Nekem volt ilyen probléma).

### Postman

1. Importáld a `vet-clinic.postman_collection.json` fájlt.
2. A Collection Runnerben futtasd a teljes collectiont egyszerre, vagy a teszteket egyesével sorrendben.

### Bruno

`bruno-vet-clinic/Vet Clinic Bruno Repeatable`, `dev` környezet, számozott mappák sorrendben.

## Commit előzmények

A haladásomat számos kisebb committal dokumentáltam, nagyjából követve a Conventional Commits szabályait, hogy bizonyítsam, hogy nem az AI oldotta meg helyettem a feladatot.

![Commit előzmények](docs/images/commit-history.png)

## Prototípus vs terv

A tervi rendszerdiagram Resendet említ, mert ezzel terveztem megcsinálni, mivel ezt már használtam a múltban. 

Végül mégis a prototípus Nodemailerrel SMTP-n (Ethereal/Mailtrap) küld üdvözlő levelet.

Az állat törlése a specifikációban 204-et ad vissza test nélkül, ez változott a korábbi 200 as státuszkód és minden mezőt tartalmazó DTO vázlatról.

A 9. feladathoz tervezett Redis lista-cache és a `/api/v1/breeds` külső API hívás jelenleg hiányzik. (a README elején is jelezve).

## Megjegyzés

A `synchronize: true` csak fejlesztéshez van. A táblákat a TypeORM hozza létre az entitásokból. Élesben migráció kellene.

