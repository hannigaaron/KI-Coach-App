# Die E-Mail-Liste zum Start

Seite: `landing/liste/index.html`, Adresse `daevo.de/liste/`. Sie braucht `landing/schrift`
und `landing/img`, hochgeladen wird also der ganze Ordner `landing`.

Die Adressen liegen bei Brevo. Kostenlos sind 300 Mails am Tag (brevo.com/pricing, geprüft am
25. Dezember 2026), das Konto wird vor dem ersten Versand von Brevo freigeschaltet. Stehen
mehr als 300 Leute auf der Liste, geht die Startmail über mehrere Tage raus oder braucht einen
bezahlten Monat.

## Verbinden

1. Konto bei brevo.com anlegen, Absender `daevo` mit eigener Adresse bestätigen.
2. Liste "daevo Start" anlegen.
3. Anmeldeformular mit **doppelter Bestätigung (Double-Opt-in)** anlegen, einziges Feld: E-Mail.
   Kein Captcha, sonst lehnt Brevo unser eigenes Feld ab.
4. Als Seite nach der Bestätigung `https://daevo.de/liste/#bestaetigt` eintragen.
5. Beim Teilen des Formulars den HTML Code öffnen und die Adresse aus `<form action="...">`
   in `landing/liste/index.html` bei `action=""` einsetzen.
6. Mit einer eigenen Adresse testen: eintragen, Mail bestätigen, in der Liste nachsehen.

Solange `action` leer ist, sagt die Seite "Die Liste öffnet in Kürze" und speichert nichts. Die
Feldnamen `EMAIL`, `email_address_check` und `locale` sowie `isAjax=1` sind die, die Brevo
Formulare nach unserem Wissen benutzen. Die Hilfeseiten waren nicht abrufbar, beim Verbinden
gegen den echten HTML Code prüfen. Kommt keine lesbare Antwort zurück, schickt die Seite das
Formular ganz normal ab, und Brevo zeigt seine eigene Bestätigung.

Der Datenschutztext steht in Abschnitt 12a von `apps/pwa/rechtliches/datenschutz.html`.
