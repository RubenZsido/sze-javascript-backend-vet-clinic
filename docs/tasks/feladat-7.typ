== 7. feladat - Autentikáció

=== AUTH és OAuth2, JWT választás

Az AUTH (saját autentikáció) azt jelenti, hogy a rendszer maga azonosítja a
felhasználót. Ez e-mail és jelszó alapján történik, a jelszó bcrypt hash-sel van tárolva. 

Az OAuth2 ezzel szemben külső azonosítószolgáltatóra bízza a beléptetést: a kliens engedélyt kér, a backend pedig a kapott tokent vagy
kódot ellenőrzi, és saját felhasználói rekordot köt hozzá.

JWT-t választottam session helyett, mert az API állapottalan marad: nem kell
szerveroldali session-tároló.

A Bearer fejléc könnyen tesztelhető Bruno/Postmanből.
