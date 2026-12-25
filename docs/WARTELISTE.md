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

Verbunden seit dem 25. Dezember 2026. Geprüft gegen das echte Formular: die Feldnamen `EMAIL`,
`email_address_check` und `locale` stimmen, `isAjax=1` liefert `{"success": ...}`, und Brevo
erlaubt den Aufruf von daevo.de. Wird das Formular in Brevo gelöscht und neu angelegt, ändert
sich die Adresse. Ist `action` leer, sagt die Seite "Die Liste öffnet in Kürze" und speichert
nichts. Kommt keine lesbare Antwort zurück, schickt die Seite das Formular ganz normal ab.

Der Datenschutztext steht in Abschnitt 12a von `apps/pwa/rechtliches/datenschutz.html`.
