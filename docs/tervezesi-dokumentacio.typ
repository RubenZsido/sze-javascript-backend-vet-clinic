= Állatorvosi rendelő

A gazda felveszi az állatot és foglal, az admin kezelést ír az időponthoz.

Minimum követelmények minden témánál: 4 entitás (több nem kell); legalább egy 1:N kapcsolat; egy aggregátum gyökérentitással (pl. Rendelés + tételei); két szerepkör( user , admin ). N:M kapcsolat opcionális.  

== Adatmodell

Négy tábla. Aggregátum: időpont + kezelései.

#table(
  columns: 3,
  [*Tábla*], [*Oszlopok*], [*Kapcsolat*],
  [users], [id, email UK, password_hash, name, phone? role, created_at], [1:N animals],
  [animals], [id, owner_id FK, name, species, breed, birth_date?, notes?, created_at], [1:N appointments],
  [appointments], [id, animal_id FK, starts_at, reason, status, created_at], [1:N treatments],
  [treatments], [id, appointment_id FK, description, medication?, cost_huf, created_at], [tétel],
)

== Jelölés és döntés

- Az email nem ismétlődhet, így egy címhez egy fiók tartozik.
- Az állat a gazdához, az időpont az állathoz, a kezelés az időponthoz kötött, árva sor nem marad.
- Születési dátum, jegyzet és gyógyszer foglaláskor gyakran még nincs meg, ezért opcionálisak.
- role: user vagy admin. Regisztrálni csak user tud.
- species: dog, cat, other. 
- status: booked, done, cancelled.
