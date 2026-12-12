== 7. feladat - Autentikáció

=== AUTH és OAuth2, JWT választás

Az AUTH (saját autentikáció) azt jelenti, hogy a rendszer maga azonosítja a felhasználót. Ez e-mail és jelszó alapján történik, a jelszó bcrypt hash-sel van tárolva. 

Az OAuth2 ezzel szemben nem a saját jelszót használja, hanem egy külső
azonosítószolgáltatót (pl. Google).
A böngésző engedélyt ad, a backend a kapott authorization kódot vagy access tokent validálja, majd ehhez köt egy saját `users` sort.

JWT-t választottam szerveroldali session helyett, mert ez egy egyszerű REST
API.

A session előnye viszont a könnyebb visszavonás (kilépéskor törölhető a
session azonosító), míg a JWT-t csak lejáratig vagy kulcscsere után lehet
érvényteleníteni, ezért rövid (1 órás) lejáratot állítok be.

A Bearer fejléc így Bruno-ból és Postmanből is kényelmesen tesztelhető, és a prototípusnak nem célja a külső OAuth2-bejelentkezés.
