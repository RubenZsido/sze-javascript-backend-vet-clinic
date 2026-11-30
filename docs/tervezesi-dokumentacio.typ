= Állatorvosi rendelő

Rendszerleírás: A Vet Assistant egy kis rendelői háttérrendszer.

A gazda és az állatorvos telefonos időpont egyeztetését, és a kezelések lassú és papíros rögzítését digitális, modern rendszer helyettesíti.

A rendszer dokumentálja a látogatások időpontját, okát, a kezeléseket, a használt gyógyszereket, és a költségeket.

Az állatokhoz az orvos tud jegyzetet írni.

== User story

Felhasználóként szeretnék látogatást foglalni.
Felhasználóként szeretnék egy állatomat regisztrálni.
Felhasználóként le szeretném kérdezni mikorra van lefoglalt időpontom az állatomhoz.
Felhasználóként szeretném lemondani a látogatást.
Adminként szeretnék kezelést rögzíteni egy időponthoz


== Entitások

Négy tábla. Aggregátum: időpont + kezelései. Gyökér az időpont.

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
