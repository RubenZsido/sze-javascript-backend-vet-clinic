// Native Typst sequence diagrams (no external export step)
#import "@preview/chronos:0.2.1"
// Node/edge diagrams, used for the UML class diagram
#import "@preview/fletcher:0.5.8" as fletcher: diagram, node, edge

// UML class box: name, attribute list and method list separated by lines
#let uml(name, attrs, methods) = table(
  columns: 1, align: left, inset: 5pt, fill: (x, y) => if y == 0 { luma(235) },
  align(center, strong(name)), attrs.join(linebreak()),
  ..if methods.len() > 0 { (methods.join(linebreak()),) },
)

// UML association with a multiplicity label at each end (two overlaid edges)
#let assoc(a, b, m1, m2, ..style) = (
  edge(a, b, ..style, label: m1, label-pos: 0.2, label-side: left),
  edge(a, b, "-", label: m2, label-pos: 0.8, label-side: left),
)

= Állatorvosi rendelő

== 1. feladat – Követelmények és domain modell

=== Követelmények és rendszerleírás

Rendszerleírás: A Vet Assistant egy kis rendelői háttérrendszer.

A gazda és az állatorvos telefonos időpont egyeztetését, és a kezelések lassú és papíros rögzítését digitális, modern rendszer helyettesíti.

A rendszer dokumentálja a látogatások időpontját, okát, a kezeléseket, a használt gyógyszereket, és a költségeket.

Az állatokhoz az orvos tud jegyzetet írni.



=== User story

*Vendég*

- Vendégként szeretnék regisztrálni, hogy időpontot foglalhassak.
- Vendégként szeretnék bejelentkezni a fiókomba.

*Felhasználó (gazda)*

- Felhasználóként szeretném megnézni és módosítani a nevemet és a telefonszámomat.
- Felhasználóként szeretnék egy állatomat regisztrálni.
- Felhasználóként szeretném listázni az állataimat, és megnézni egy állat adatait.
- Felhasználóként szeretném módosítani az állatom adatait (pl. fajta, születési dátum).
- Felhasználóként le szeretném kérdezni, mikorra van lefoglalt időpontom az állatomhoz, és milyen kezeléseket kapott korábban.
- Felhasználóként szeretném látni egy adott nap szabad időpontjait.
- Felhasználóként szeretnék látogatást foglalni.
- Felhasználóként szeretném átütemezni a látogatást.
- Felhasználóként szeretném lemondani a látogatást.

*Admin (orvos)*

- Adminként szeretném listázni egy nap vagy időszak időpontjait.
- Adminként szeretném megnézni a gazda elérhetőségét.
- Adminként szeretnék jegyzetet írni egy állathoz.
- Adminként szeretném módosítani egy állat státuszát (pl. elhunyt).
- Adminként szeretnék kezelést rögzíteni egy időponthoz.
- Adminként szeretném javítani vagy törölni egy elírt kezelést.
- Adminként szeretném lezárni a látogatást.
- Adminként szeretnék lemondani egy időpontot.


=== Entitások

Négy tábla. Aggregátum: időpont + kezelései. Gyökér az időpont.

#table(
  columns: 3,
  [*Tábla*], [*Oszlopok*], [*Kapcsolat*],
  [users], [id, email UK, password_hash, name, phone?, role, created_at], [1:N animals],
  [animals], [id, owner_id FK, name, species, breed?, birth_date?, notes?, status, created_at], [1:N appointments],
  [appointments], [id, animal_id FK, starts_at, reason, status, created_at], [1:N treatments],
  [treatments], [id, appointment_id FK, description, medication?, cost_huf, created_at], [tétel],
)

#figure(
  image("images/dbdiagram.svg", width: 100%),
  caption: [Az adatmodell diagramja],
)

=== Aggregátum

Az Appointment aggregátum az Appointment és a hozzá tartozó Treatment rekordok együttese. Az aggregátum gyökere az Appointment, ezért a kezeléseket időponton keresztül lehet létrehozni vagy módosítani. Árva kezelés nem maradhat az adatbázisban.

- Az email nem ismétlődhet, így egy címhez egy fiók tartozik.
- Az állat a gazdához, az időpont az állathoz, a kezelés az időponthoz kötött, árva sor nem marad.
- Születési dátum, jegyzet és gyógyszer foglaláskor gyakran még nincs meg, ezért opcionálisak.
- role: user vagy admin. Regisztrálni csak user tud.
- species: dog, cat, other. 
- animal status: active, inactive, deceased.
- appointment status: booked, done, cancelled.

=== Üzleti szabályok

- A rendelőben egy orvos dolgozik, ezért egy slothoz legfeljebb egy booked időpont tartozhat; a lemondott időpont nem foglalja a slotot (adatbázisban részleges egyedi index: `UNIQUE (starts_at) WHERE status = 'booked'`).
- A foglalás fix 30 perces slotokban történik, hétfőtől péntekig 8:00 és 16:00 között (utolsó slot 15:30).
- Csak jövőbeli időpontra lehet foglalni vagy átütemezni.
- Új állat active státusszal jön létre, és csak active állathoz lehet időpontot foglalni.
- Ha az állat inactive vagy deceased lesz, a kezelés nélküli booked időpontjai automatikusan cancelled állapotba kerülnek.
- Átütemezni és lemondani csak booked állapotú, kezelés nélküli időpontot lehet; user csak jövőbeli időpontot mondhat le.
- Kezelést rögzíteni, javítani vagy törölni csak booked állapotú, már elkezdődött időponthoz lehet.
- Lezárni (done) csak legalább egy kezeléssel rendelkező booked időpontot lehet.

#pagebreak()

== 2. feladat – Architektúra-terv

=== Architektúra

#figure(
  image("diagrams/5layersCQRS.png", width: 100%),
  caption: [Az ötrétegű CQRS architektúra diagramja],
)

#figure(
  image("diagrams/5layerswithoutCQRS.drawio.png", width: 100%),
  caption: [Az ötrétegű CQRS nélküli architektúra diagramja],
)

Az architektúra rétegei csak a közvetlenül alattuk elhelyezkedő réteggel
kommunikálnak. Ez csökkenti a rétegek közötti függőséget, ezért például az
adatbázis cseréje elsősorban az Infrastructure réteget érinti.

=== Rétegek és felelősségek

- *API / Controller:* fogadja és validálja a HTTP-kéréseket, meghívja az
  Application réteget, majd HTTP-válasszá alakítja az eredményt.
- *Application:* a use case-eket hangolja össze: ellenőrzi a jogosultságot,
  és meghívja a Domain réteg megfelelő műveletét.
- *Domain:* az állatorvosi rendelő üzleti modelljét és szabályait tartalmazza;
  az adatokat az alatta lévő rétegeken keresztül éri el, a HTTP-ről nem tud.
- *Communication:* a rétegek és a külső rendszerek közötti adat-szerződéseket
  biztosítja DTO-k és mapperek segítségével.
- *Infrastructure:* a konkrét technikai megvalósításért felel, például az
  adatbázis és gyorsítótárért.

=== CQRS

A módosító műveletek commandok, például a foglalás, a lemondás és a kezelés
rögzítése. A csak adatot lekérő műveletek queryk, például a saját időpontok és az állatok lekérdezése; ezeket
query handlerek kezelik. 

==== Miért nem fogom használni a CQRS-t?

Ebben a rendszerben a command és query oldalt logikailag nem választom szét, mert a commandok és queryk száma nem lesz drasztikusan eltérő és a rendszer mérete ezt nem indokolja.

#pagebreak()

== 3. feladat – Szoftverterv

=== Mappastruktúra

A projekt TypeScript és Express alapú. A mappák a felelősségek szerint
választják szét az API-, alkalmazási-, domain-, kommunikációs- és
infrastruktúra-kódot.

```text
src/
├── api/
├── application/
├── domain/
├── communication/
└── infrastructure/
```

=== Osztálydiagram

A domain osztályai és kapcsolataik. Az Appointment az aggregátum gyökere, a
Treatment csak rajta keresztül módosítható (kompozíció).

// 2x2 grid: owner chain on top-left to bottom-left, aggregate on the bottom row
#figure(
  text(size: 8.5pt, diagram(
    spacing: (24mm, 14mm),
    // Rect, zero-inset nodes so edges touch the table borders (default may pick a circle)
    node-shape: rect, node-inset: 0pt,
    node((0, 0), uml("User",
      ("id: number", "email: string", "passwordHash: string", "name: string",
       "phone?: string", "role: Role", "createdAt: Date"),
      ("updateProfile(name?, phone?)",)), name: <user>),
    node((1, 0), uml("Animal",
      ("id: number", "ownerId: number", "name: string", "species: Species",
       "breed?: string", "birthDate?: Date", "notes?: string",
       "status: AnimalStatus", "createdAt: Date"),
      ("updateDetails(dto)", "setStatus(status)", "isActive(): boolean")), name: <animal>),
    node((1, 1), uml("Appointment «aggregate root»",
      ("id: number", "animalId: number", "startsAt: Date", "reason: string",
       "status: AppointmentStatus", "treatments: Treatment[]", "createdAt: Date"),
      ("reschedule(startsAt, reason?)", "cancel()", "complete()",
       "addTreatment(dto)", "updateTreatment(id, dto)", "removeTreatment(id)",
       "totalCostHuf(): number")), name: <appt>),
    node((0, 1), uml("Treatment",
      ("id: number", "appointmentId: number", "description: string",
       "medication?: string", "costHuf: number", "createdAt: Date"),
      ()), name: <treat>),
    // Filled diamond on the whole (Appointment) side marks composition
    ..assoc(<user>, <animal>, [1], [0..\*], "-"),
    ..assoc(<animal>, <appt>, [1], [0..\*], "-"),
    ..assoc(<appt>, <treat>, [1], [0..\*], marks: ((inherit: "diamond", fill: black, size: 14), none)),
  )),
  caption: [A domain osztálydiagramja],
)

=== Szekvenciadiagram – létrehozó (POST) kérés

Egy foglalás (POST /appointments) útja: middleware → controller → service →
repository → adatbázis, majd az eredmény AppointmentDto-ként tér vissza.

// Request path goes down the layers, the response returns as a DTO (dashed)
#figure(
  // Scaled down with reflow so the six lifelines fit the page width
  scale(80%, reflow: true, chronos.diagram({
    import chronos: *
    _par("C", display-name: "Kliens", shape: "actor")
    _par("MW", display-name: "Middleware")
    _par("CT", display-name: "Controller")
    _par("SV", display-name: "Service")
    _par("RP", display-name: "Repository")
    _par("DB", display-name: "Adatbázis", shape: "database")

    _seq("C", "MW", comment: [POST /appointments \ AppointmentCreateDto])
    _seq("MW", "CT", comment: [JWT + DTO \ validálás OK])
    _seq("CT", "SV", comment: "create(dto, user)")
    _note("right", [szabad slot, active állat], pos: "SV")
    _seq("SV", "RP", comment: "insert(appointment)")
    _seq("RP", "DB", comment: [INSERT INTO \ appointments])
    _seq("DB", "RP", comment: "új sor", dashed: true)
    _seq("RP", "SV", comment: "Appointment entitás", dashed: true)
    _seq("SV", "CT", comment: [mapper → \ AppointmentDto], dashed: true)
    _seq("CT", "C", comment: [201 Created \ AppointmentDto], dashed: true)
  })),
  caption: [Szekvenciadiagram egy létrehozó (POST) kérésre],
)

=== Szekvenciadiagram – bejelentkezés

A POST /auth/login nyilvános végpont: a middleware csak a LoginDto-t
validálja, a service ellenőrzi a jelszót és JWT tokent ad ki.

// Login flow with success and failure branches
#figure(
  scale(80%, reflow: true, chronos.diagram({
    import chronos: *
    _par("C", display-name: "Kliens", shape: "actor")
    _par("MW", display-name: "Middleware")
    _par("CT", display-name: "AuthController")
    _par("SV", display-name: "AuthService")
    _par("RP", display-name: "UserRepository")
    _par("DB", display-name: "Adatbázis", shape: "database")

    _seq("C", "MW", comment: [POST /auth/login \ LoginDto])
    _seq("MW", "CT", comment: [DTO validálás OK])
    _seq("CT", "SV", comment: "login(email, password)")
    _seq("SV", "RP", comment: "findByEmail(email)")
    _seq("RP", "DB", comment: [SELECT \* FROM users \ WHERE email = ?])
    _seq("DB", "RP", comment: "sor / nincs", dashed: true)
    _seq("RP", "SV", comment: "User | null", dashed: true)
    _alt(
      "user létezik és a jelszó egyezik",
      {
        _seq("SV", "SV", comment: [bcrypt.compare \ jwt.sign(id, role)])
        _seq("SV", "CT", comment: [accessToken + \ UserDto], dashed: true)
        _seq("CT", "C", comment: [200 OK \ AuthResponseDto], dashed: true)
      },
      "hibás email vagy jelszó",
      {
        _seq("SV", "CT", comment: "UnauthorizedError", dashed: true)
        _seq("CT", "C", comment: [401 \ ErrorResponseDto], dashed: true)
      },
    )
  })),
  caption: [Szekvenciadiagram a bejelentkezésre],
)

=== Végpontok

A kezelések az aggregátum gyökerén, az időponton keresztül érhetők el.

// Közös fejléc a végpont-táblázatokhoz
#let endpoints(..rows) = table(
  columns: 4,
  [*Metódus*], [*Útvonal*], [*Jogosultság*], [*Leírás*],
  ..rows,
)

==== Jogosultsági jelölések

#table(
  columns: 2,
  [*Jelölés*], [*Jelentés*],
  [public], [token nélkül hívható],
  [user], [user szerepkörrel hívható; csak a saját adataihoz fér hozzá],
  [admin], [admin szerepkörrel hívható; minden adathoz hozzáfér],
)

Több jelölés vesszővel elválasztva szerepelhet, ilyenkor bármelyik felsorolt szerepkör hívhatja a végpontot.

==== Auth végpontok

#endpoints(
  [POST], [/auth/register], [public], [regisztráció user szerepkörrel],
  [POST], [/auth/login], [public], [bejelentkezés, token kiadása],
)

==== User végpontok

#endpoints(
  [GET], [/users/me], [user, admin], [saját profil],
  [PATCH], [/users/me], [user, admin], [saját név és telefon módosítása],
  [GET], [/users/:id], [admin], [gazda adatai, elérhetősége],
)

==== Animal végpontok

#endpoints(
  [POST], [/animals], [user], [állat regisztrálása],
  [GET], [/animals], [user, admin], [user: saját állatai, admin: összes],
  [GET], [/animals/:id], [user, admin], [állat adatai],
  [PATCH], [/animals/:id], [user, admin], [user: alapadatok, admin: jegyzet és státusz],
)

==== Appointment végpontok

#endpoints(
  [GET], [/slots?date=YYYY-MM-DD], [user, admin], [adott nap szabad időpontjai],
  [POST], [/appointments], [user, admin], [foglalás; user csak saját állatára],
  [GET], [/appointments?animalId&from&to&status], [user, admin], [user: saját időpontjai, admin: összes; animalId-vel egy állat előzményei],
  [GET], [/appointments/:id], [user, admin], [időpont a kezelésekkel és összköltséggel],
  [PATCH], [/appointments/:id], [user, admin], [átütemezés (startsAt, reason)],
  [POST], [/appointments/:id/cancel], [user, admin], [lemondás],
  [POST], [/appointments/:id/complete], [admin], [látogatás lezárása (done)],
)

==== Treatment végpontok

#endpoints(
  [POST], [/appointments/:id/treatments], [admin], [kezelés rögzítése],
  [PATCH], [/appointments/:id/treatments/:treatmentId], [admin], [kezelés javítása],
  [DELETE], [/appointments/:id/treatments/:treatmentId], [admin], [elírt kezelés törlése],
)

A treatment végpontok a frissített AppointmentDto-t adják vissza, mivel az összköltség változik.

==== Módosítás és törlés indoklása

#table(
  columns: 3,
  [*Tábla*], [*Módosítás*], [*Törlés*],
  [users], [Név és telefon módosítható. Email, role és created_at nem; role-t csak a seed állít.], [Nem törölhető, mert a kórtörténet hozzá kötődik.],
  [animals], [Alapadatok a gazdának, jegyzet és status csak az adminnak. Az owner_id nem módosítható.], [Nem törölhető, az orvosi előzményeket meg kell őrizni; helyette inactive vagy deceased státusz.],
  [appointments], [Átütemezés csak booked állapotban, kezelés nélkül. Állapotot csak a cancel és complete végpont, illetve az állat inaktiválása vált.], [Fizikai törlés nincs, helyette lemondás.],
  [treatments], [Elírás javítható, amíg az időpont booked.], [Törölhető, amíg az időpont booked; a done lezárja a számlát.],
)

=== DTO-k entitásonként

==== Auth DTO-k

#table(
  columns: 3,
  [*DTO*], [*Mezők*], [*Használat*],
  [RegisterDto], [email, password, name, phone?], [POST /auth/register],
  [LoginDto], [email, password], [POST /auth/login],
  [AuthResponseDto], [accessToken, user], [regisztráció és bejelentkezés válasza],
)

==== User DTO-k

#table(
  columns: 3,
  [*DTO*], [*Mezők*], [*Használat*],
  [UserUpdateDto], [name?, phone?], [PATCH /users/me],
  [UserDto], [id, email, name, phone, role, createdAt], [GET /users/me, GET /users/:id és AuthResponseDto],
)

==== Animal DTO-k

#table(
  columns: 3,
  [*DTO*], [*Mezők*], [*Használat*],
  [AnimalCreateDto], [name, species, breed?, birthDate?], [POST /animals],
  [AnimalUpdateDto], [name?, species?, breed?, birthDate? (user); notes?, status? (admin)], [PATCH /animals/:id],
  [AnimalDto], [id, ownerId, name, species, breed, birthDate, notes, status, createdAt], [GET /animals és GET /animals/:id],
)

==== Appointment DTO-k

#table(
  columns: 3,
  [*DTO*], [*Mezők*], [*Használat*],
  [AppointmentCreateDto], [animalId, startsAt, reason], [POST /appointments],
  [AppointmentUpdateDto], [startsAt?, reason?], [PATCH /appointments/:id],
  [AppointmentQueryDto], [animalId?, from?, to?, status?], [GET /appointments query paraméterei],
  [SlotDto], [startsAt], [GET /slots válasza (lista)],
  [AppointmentDto], [id, animalId, startsAt, reason, status, treatments: TreatmentDto[], totalCostHuf, createdAt], [minden appointment és treatment végpont válasza],
)

==== Treatment DTO-k

#table(
  columns: 3,
  [*DTO*], [*Mezők*], [*Használat*],
  [TreatmentCreateDto], [description, medication?, costHuf], [POST /appointments/:id/treatments],
  [TreatmentUpdateDto], [description?, medication?, costHuf?], [PATCH /appointments/:id/treatments/:treatmentId],
  [TreatmentDto], [id, description, medication, costHuf, createdAt], [AppointmentDto.treatments eleme],
)



==== Közös DTO-k

#table(
  columns: 3,
  [*DTO*], [*Mezők*], [*Használat*],
  [ErrorResponseDto], [error.code, error.message], [minden hibás válasz],
)
