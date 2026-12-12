// Közös végponttábla: a REST-szerződés fő elemeit egy helyen dokumentálja.
#let endpoints(..rows) = text(size: 8.5pt, table(
  columns: (1.5cm, 3.8cm, 4.2cm, 1.9cm, 1.6cm, 2.2cm),
  inset: 3pt,
  table.header(
    [*Metódus*], [*Útvonal*], [*Leírás*], [*Jogosultság*],
    [*Sikeres*], [*Hibás*],
  ),
  ..rows,
))

// 5. feladat: REST API specification
== 5. feladat – REST API specifikáció

=== Végpontok

Minden végpont az `/api/v1` prefix alatt érhető el (többes számú erőforrásnevek).

A kezelések az aggregátum gyökerén, az időponton keresztül érhetők el.

==== Jogosultsági jelölések

#table(
  columns: 2,
  [*Jelölés*], [*Jelentés*],
  [public], [token nélkül hívható],
  [user], [user szerepkörrel hívható; csak a saját adataihoz fér hozzá],
  [admin], [admin szerepkörrel hívható; minden adathoz hozzáfér],
)

Több jelölés vesszővel elválasztva szerepelhet, ilyenkor bármelyik felsorolt szerepkör hívhatja a végpontot.

==== Válaszok és státuszkódok

A sikeres válaszok JSON formátumúak, és a 3. feladatban definiált DTO-kat
követik. A hibás válaszok közös formája az `ErrorResponseDto`, amely az
`error.code` és `error.message` mezőket tartalmazza.

- `400 Bad Request`: hibás szintaxis vagy hiányzó kötelező adat.
- `401 Unauthorized`: hiányzó vagy érvénytelen JWT.
- `403 Forbidden`: érvényes token, de nincs megfelelő szerepkör vagy hozzáférés.
- `404 Not Found`: a kért erőforrás nem található.
- `409 Conflict`: ütköző foglalás vagy érvénytelen állapotátmenet.
- `422 Unprocessable Entity`: DTO-validációs hiba.
- `502 Bad Gateway`: külső fajta API hibája.

==== Teljes JSON kérés–válasz példa

A `POST /api/v1/animals` végpont teljes JSON kommunikációja siker esetén:

```json
// Kérés
{
  "name": "Bodri",
  "species": "dog",
  "breed": "Labrador",
  "birthDate": "2020-05-12"
}

// Válasz – 201 Created
{
  "id": 17,
  "ownerId": 4,
  "name": "Bodri",
  "species": "dog",
  "breed": "Labrador",
  "birthDate": "2020-05-12",
  "notes": null,
  "status": "active",
  "createdAt": "2026-12-01T16:00:00.000Z"
}
```

Minden hibás válasz egységes JSON-formátumot használ:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "A species mező értéke érvénytelen."
  }
}
```

==== Auth végpontok

#endpoints(
  [POST], [/api/v1/auth/register], [regisztráció user szerepkörrel], [public],
  [201], [400, 409, 422],
  [POST], [/api/v1/auth/login], [bejelentkezés, token kiadása], [public],
  [200], [400, 401, 422],
)

==== User végpontok

#endpoints(
  [GET], [/api/v1/users/me], [saját profil], [user, admin], [200], [401],
  [PATCH], [/api/v1/users/me], [saját név és telefon módosítása], [user, admin],
  [200], [400, 401, 422],
  [GET], [/api/v1/users/:id], [gazda adatai, elérhetősége], [admin],
  [200], [401, 403, 404],
)

==== Animal végpontok

#endpoints(
  [POST], [/api/v1/animals], [állat regisztrálása], [user], [201], [400, 401, 422],
  [GET], [/api/v1/animals], [user: saját állatai, admin: összes], [user, admin],
  [200], [401],
  [GET], [/api/v1/animals/:id], [állat adatai], [user, admin],
  [200], [401, 403, 404],
  [PATCH], [/api/v1/animals/:id], [user: alapadatok, admin: jegyzet és státusz],
  [user, admin], [200], [400, 401, 403, 404, 422],
  [DELETE], [/api/v1/animals/:id], [állat logikai törlése (inactive státusz)],
  [user, admin], [204], [401, 403, 404, 409],
)

*Megjegyzés:* az `animals` erőforráshoz a feladat által kért teljes CRUD
tartozik: lista (`GET /api/v1/animals`), egy elem lekérése (`GET /api/v1/animals/:id`),
létrehozás (`POST /api/v1/animals`), módosítás (`PATCH /api/v1/animals/:id`) és törlés
(`DELETE /api/v1/animals/:id`). A törlés logikai, ezért az állat `inactive` státuszú
lesz, az orvosi előzmények pedig megmaradnak. Siker esetén a válasz
`204 No Content` (nincs JSON test); az állapot `GET /api/v1/animals/:id`-del ellenőrizhető.

==== Appointment végpontok

#endpoints(
  [GET], [/api/v1/slots?date=YYYY-MM-DD], [adott nap szabad időpontjai], [user, admin],
  [200], [400, 401, 422],
  [POST], [/api/v1/appointments], [foglalás; user csak saját állatára], [user, admin],
  [201], [400, 401, 403, 404, 409, 422],
  [GET], [/api/v1/appointments?animalId&from&to&status],
  [user: saját időpontjai, admin: összes; animalId-vel egy állat előzményei],
  [user, admin], [200], [400, 401, 422],
  [GET], [/api/v1/appointments/:id], [időpont a kezelésekkel és összköltséggel],
  [user, admin], [200], [401, 403, 404],
  [PATCH], [/api/v1/appointments/:id], [átütemezés (startsAt, reason)], [user, admin],
  [200], [400, 401, 403, 404, 409, 422],
  [POST], [/api/v1/appointments/:id/cancel], [lemondás], [user, admin],
  [200], [401, 403, 404, 409],
  [POST], [/api/v1/appointments/:id/complete], [látogatás lezárása (done)], [admin],
  [200], [401, 403, 404, 409],
)

==== Treatment végpontok

#endpoints(
  [POST], [/api/v1/appointments/:id/treatments], [kezelés rögzítése], [admin],
  [201], [400, 401, 403, 404, 409, 422],
  [PATCH], [/api/v1/appointments/:id/treatments/:treatmentId], [kezelés javítása],
  [admin], [200], [400, 401, 403, 404, 409, 422],
  [DELETE], [/api/v1/appointments/:id/treatments/:treatmentId], [elírt kezelés törlése],
  [admin], [200], [401, 403, 404, 409],
)

A treatment végpontok a frissített AppointmentDto-t adják vissza, mivel az összköltség változik.

==== Breed végpontok

#endpoints(
  [GET], [/api/v1/breeds?species=dog|cat&q=],
  [fajták listája külső API-ból (TheDogAPI / TheCatAPI), Redis cache-elve; külső hiba esetén 502],
  [user, admin], [200], [400, 401, 422, 502],
)

==== Módosítás és törlés indoklása

#table(
  columns: 3,
  [*Tábla*], [*Módosítás*], [*Törlés*],
  [users], [Név és telefon módosítható. Email, role és created_at nem; role-t csak a seed állít.], [Nem törölhető, mert a kórtörténet hozzá kötődik.],
  [animals], [Alapadatok a gazdának, jegyzet és status csak az adminnak. Az owner_id nem módosítható.], [A DELETE logikai törlést végez: status = inactive; az orvosi előzmények megmaradnak.],
  [appointments], [Átütemezés csak booked állapotban, kezelés nélkül. Állapotot csak a cancel és complete végpont, illetve az állat inaktiválása vált.], [Fizikai törlés nincs, helyette lemondás.],
  [treatments], [Elírás javítható, amíg az időpont booked.], [Törölhető, amíg az időpont booked; a done lezárja a számlát.],
)
