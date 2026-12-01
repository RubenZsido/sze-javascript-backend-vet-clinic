// 1. feladat: requirements, user stories, entities, aggregate, business rules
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
