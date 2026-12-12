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

// 3. feladat: folder structure, class + sequence diagrams, DTOs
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
  [AnimalDto], [id, ownerId, name, species, breed, birthDate, notes, status, createdAt], [GET /animals és GET /animals/:id válasza],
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
==== Breed DTO-k

#table(
  columns: 3,
  [*DTO*], [*Mezők*], [*Használat*],
  [BreedQueryDto], [species, q?], [GET /breeds query paraméterei],
  [BreedDto], [name], [GET /breeds válasza (lista)],
)

==== Közös DTO-k

#table(
  columns: 3,
  [*DTO*], [*Mezők*], [*Használat*],
  [ErrorResponseDto], [error.code, error.message], [minden hibás válasz],
)

=== Mapperek

A `src/communication/mappers/` mappában találhatók. A repository `*Record`
típusokat alakítják API DTO-kká (dátumok ISO stringre).

#table(
  columns: 4,
  [*Fájl / függvény*], [*Bemenet*], [*Kimenet*], [*Mezők / logika*],
  [`animal.mapper.ts` \ `toAnimalDto`],
  [AnimalRecord],
  [AnimalDto],
  [id, ownerId, name, species, breed, birthDate, notes, status; createdAt → ISO string],
  [`animal.mapper.ts` \ `toAnimalDtoList`],
  [AnimalRecord\[\]],
  [AnimalDto\[\]],
  [`toAnimalDto` minden elemre],
  [`user.mapper.ts` \ `toUserDto`],
  [UserRecord],
  [UserDto],
  [id, email, name, phone, role; createdAt → ISO string],
  [`user.mapper.ts` \ `toAuthResponseDto`],
  [accessToken + UserRecord],
  [AuthResponseDto],
  [accessToken; user = `toUserDto(user)`],
  [`appointment.mapper.ts` \ `toAppointmentDto`],
  [AppointmentRecord],
  [AppointmentDto],
  [id, animalId, startsAt, reason, status, createdAt; treatments → TreatmentDto\[\] (id sorrend); totalCostHuf = kezelések costHuf összege],
  [`appointment-slots.mapper.ts` \ `toAppointmentSlotsDto`],
  [date: string + Date\[\] slotok],
  [AppointmentSlotsDto],
  [date; slots: minden slot → ISO string],
)
