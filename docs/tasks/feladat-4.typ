// Node/edge diagrams, used for the system diagram
#import "@preview/fletcher:0.5.8" as fletcher: diagram, node, edge

// System component box: bold title and a small subtitle
#let comp(pos, title, sub, name) = node(pos, align(center)[*#title* \ #text(size: 8pt, sub)],
  stroke: 0.8pt, corner-radius: 3pt, inset: 7pt, name: name)

// Shared header for the data dictionary tables
#let dict(..rows) = table(
  columns: (3.4cm, 3.2cm, 2cm, 2cm, 1fr),
  // Header repeats on page breaks and is never left orphaned
  table.header([*Oszlop*], [*Típus*], [*Kötelező*], [*Egyedi*], [*Idegen kulcs*]),
  ..rows,
)

// 4. feladat: system design and database description
== 4. feladat – Rendszerterv és adatbázis-leírás

=== Rendszerdiagram


#figure(
  text(size: 9pt, diagram(
    spacing: (30mm, 12mm),
    comp((0, 1.5), "Kliens", [böngésző / Bruno / Postman], <client>),
    comp((1, 1.5), "API szerver", [Node.js, Express, TypeORM], <api>),
    comp((2, 0), "PostgreSQL", [4 tábla], <db>),
    comp((2, 1), "Redis", [slot- és fajta-cache], <redis>),
    comp((2, 2), "Resend", [email szolgáltatás], <mail>),
    comp((2, 3), "TheDogAPI / TheCatAPI", [külső fajta API], <ext>),
    edge(<client>, <api>, "<|-|>", [HTTPS, JSON \ CORS, JWT]),
    edge(<api>, <db>, "-|>", [TypeORM / SQL], label-side: left),
    edge(<api>, <redis>, "-|>", [cache, TTL], label-side: left),
    edge(<api>, <mail>, "-|>", [HTTPS], label-side: right),
    edge(<api>, <ext>, "-|>", [HTTPS, x-api-key], label-side: right),
  )),
  caption: [A Vet Assistant rendszer komponensei],
)

- *Kliens – API:* a kommunikáció HTTPS-en, JSON formátumban zajlik. A JWT a
  `Authorization: Bearer` fejlécben utazik. A CORS csak az `ALLOWED_ORIGIN`
  címről engedi a böngészős kéréseket.
- *PostgreSQL:* az adatokat a TypeORM ORM kezeli; az entitások és a
  repository-k az Infrastructure rétegben vannak.
- *Redis:* a szabad slotok és a fajtalista rövid TTL-lel cache-elve van. Foglalás,
  átütemezés és lemondás az adott nap slot-cache-ét törli.
- *Resend:* foglaláskor és lemondáskor értesítő emailt küld a gazdának.
- *TheDogAPI / TheCatAPI:* a GET /breeds végpont innen kéri le a fajtákat;
  hiba esetén 502 a válasz.

=== ER-diagram

Négy tábla, 1:N kapcsolatokkal: users → animals → appointments → treatments.
A diagram forrása a `docs/db/schema.dbml` (DBML, dbdiagram.io-ba is beilleszthető).

// Path is relative to this file, hence the ../ prefix
#figure(
  image("../images/er-diagram.svg", width: 100%),
  caption: [Az adatmodell diagramja],
)

*Megjegyzés:* a dbdiagram.io az enumokat nem renderelte megfelelően, ezért az
ER-diagramot a `@softwaretechnik/dbml-renderer` csomaggal készítettem.

=== Adatszótár

==== users

#dict(
  [id], [serial], [igen], [igen (PK)], [-],
  [email], [varchar(255)], [igen], [igen], [-],
  [password_hash], [varchar(255)], [igen], [nem], [-],
  [name], [varchar(120)], [igen], [nem], [-],
  [phone], [varchar(40)], [nem], [nem], [-],
  [role], [enum (user, admin)], [igen], [nem], [-],
  [created_at], [timestamptz], [igen], [nem], [-],
)

==== animals

#dict(
  [id], [serial], [igen], [igen (PK)], [-],
  [owner_id], [integer], [igen], [nem], [users.id],
  [name], [varchar(120)], [igen], [nem], [-],
  [species], [enum (dog, cat, other)], [igen], [nem], [-],
  [breed], [varchar(120)], [nem], [nem], [-],
  [birth_date], [date], [nem], [nem], [-],
  [notes], [varchar(2000)], [nem], [nem], [-],
  [status], [enum (active, inactive, deceased)], [igen], [nem], [-],
  [created_at], [timestamptz], [igen], [nem], [-],
)

==== appointments

#dict(
  [id], [serial], [igen], [igen (PK)], [-],
  [animal_id], [integer], [igen], [nem], [animals.id],
  [starts_at], [timestamptz], [igen], [booked állapotban igen], [-],
  [reason], [varchar(500)], [igen], [nem], [-],
  [status], [enum (booked, done, cancelled)], [igen], [nem], [-],
  [created_at], [timestamptz], [igen], [nem], [-],
)

==== treatments

#dict(
  [id], [serial], [igen], [igen (PK)], [-],
  [appointment_id], [integer], [igen], [nem], [appointments.id],
  [description], [varchar(500)], [igen], [nem], [-],
  [medication], [varchar(200)], [nem], [nem], [-],
  [cost_huf], [integer, CHECK >= 0], [igen], [nem], [-],
  [created_at], [timestamptz], [igen], [nem], [-],
)

=== Indexek

#table(
  columns: 3,
  [*Index*], [*Típus*], [*Cél*],
  [users(email)], [UNIQUE], [bejelentkezés, egy fiók címenként],
  [animals(owner_id)], [B-tree], [gazda állatainak listázása],
  [appointments(animal_id)], [B-tree], [állat előzményei],
  [appointments(starts_at) WHERE status = 'booked'], [részleges UNIQUE], [egy slot, egy foglalás; napi slot-lekérdezés],
  [treatments(appointment_id)], [B-tree], [időpont kezelései, összköltség],
)

=== Törlési viselkedés

#table(
  columns: 3,
  [*Idegen kulcs*], [*ON DELETE*], [*Indoklás*],
  [animals.owner_id], [RESTRICT], [gazda nem törölhető, amíg állata van],
  [appointments.animal_id], [RESTRICT], [a kórtörténet megőrzendő, állat helyett státuszváltás],
  [treatments.appointment_id], [CASCADE], [az aggregátum része, árva kezelés nem maradhat],
)

A users, animals és appointments sorokat az API nem törli fizikailag (lásd 5.
feladat), ezért a RESTRICT csak védőháló; fizikailag csak kezelés törölhető.

=== Környezeti változók

A repository csak a `.env.example` fájlt tartalmazza, értékek nélkül; a valódi
`.env` és a titkok nem kerülnek verziókezelésbe.

// Keep in sync with vet clinic/.env.example
```dotenv
PORT=
NODE_ENV=
DATABASE_URL=
REDIS_URL=
CACHE_TTL_SECONDS=
JWT_SECRET=
JWT_EXPIRES_IN=
ALLOWED_ORIGIN=
RESEND_API_KEY=
MAIL_FROM=
DOG_API_URL=
DOG_API_KEY=
CAT_API_URL=
CAT_API_KEY=
```
