// 2. feladat: five-layer architecture and CQRS decision
== 2. feladat – Architektúra-terv

=== Architektúra

// Paths are relative to this file, hence the ../ prefix
#figure(
  image("../diagrams/5layersCQRS.png", width: 100%),
  caption: [Az ötrétegű CQRS architektúra diagramja],
)

#figure(
  image("../diagrams/5layerswithoutCQRS.drawio.png", width: 100%),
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
