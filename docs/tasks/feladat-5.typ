// Közös fejléc a végpont-táblázatokhoz
#let endpoints(..rows) = table(
  columns: 4,
  [*Metódus*], [*Útvonal*], [*Jogosultság*], [*Leírás*],
  ..rows,
)

// 5. feladat: REST API specification
== 5. feladat – REST API specifikáció

=== Végpontok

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

==== Breed végpontok

#endpoints(
  [GET], [/breeds?species=dog|cat&q=], [user, admin], [fajták listája külső API-ból (TheDogAPI / TheCatAPI), Redis cache-elve; külső hiba esetén 502],
)

==== Módosítás és törlés indoklása

#table(
  columns: 3,
  [*Tábla*], [*Módosítás*], [*Törlés*],
  [users], [Név és telefon módosítható. Email, role és created_at nem; role-t csak a seed állít.], [Nem törölhető, mert a kórtörténet hozzá kötődik.],
  [animals], [Alapadatok a gazdának, jegyzet és status csak az adminnak. Az owner_id nem módosítható.], [Nem törölhető, az orvosi előzményeket meg kell őrizni; helyette inactive vagy deceased státusz.],
  [appointments], [Átütemezés csak booked állapotban, kezelés nélkül. Állapotot csak a cancel és complete végpont, illetve az állat inaktiválása vált.], [Fizikai törlés nincs, helyette lemondás.],
  [treatments], [Elírás javítható, amíg az időpont booked.], [Törölhető, amíg az időpont booked; a done lezárja a számlát.],
)
