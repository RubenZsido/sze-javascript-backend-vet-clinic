== 9. feladat – Prototípus IV: Redis, külső API, leadás

=== Prototípus vs terv

A tervi rendszerdiagram Resendet említ, mert ezzel terveztem megcsinálni, mivel ezt már használtam a múltban. 

Végül mégis a prototípus Nodemailerrel SMTP-n (Ethereal/Mailtrap) küld üdvözlő levelet.

Az állat törlése a specifikációban 204-et ad vissza test nélkül, ez változott a korábbi 200 as státuszkód és minden mezőt tartalmazó DTO vázlatról.

A 9. feladathoz tervezett Redis lista-cache és a `/api/v1/breeds` külső API hívás jelenleg hiányzik. (a README elején is jelezve).