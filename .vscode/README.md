# Starten und Bauen in VS Code

Im Menü **Ausführen und Debuggen** stehen unter **01 · Häufig verwendet**:

1. **Build: Alle Projekte** – baut alle elf statischen Projekte inklusive Games
   sowie das JackTools-Backend und erstellt die Deployment-ZIPs.
2. **Run: Company Backend** – startet die lokale Docker-PostgreSQL-Datenbank und
   das gemeinsame Backend für Company, Games und Clock auf Port 4340.
   Ausstehende Migrationen werden beim Backendstart automatisch angewendet.
3. **Run: Company + Backend** – Backend wie oben plus Company/Admin auf Port 4321.
4. **Run: Games + Backend** – Backend wie oben plus Games auf Port 4438.

Die gemeinsamen Starts verwenden denselben Backend-Port. Nicht gleichzeitig mit
einem bereits laufenden Backend starten; in diesem Fall unter **02 · Einzelstarts**
nur das gewünschte Frontend starten. Beenden eines gemeinsamen Starts stoppt beide
Debug-Sitzungen; die Docker-Datenbank und ihr Datenvolume bleiben erhalten.

## Voraussetzungen

- Docker muss für die lokalen Komplettstarts verfügbar sein.
- Eine eingerichtete `backend/.env` ist erforderlich; vorhandene Datei nicht
  überschreiben. Siehe `backend/README.md`.
- Die wichtigsten Start- und Build-Einträge verwenden Node 24.17.0 und npm 11 über
  `npm exec`. Beim ersten Aufruf kann dafür ein Download nötig sein.
- Die Frontends sind auf das lokale Backend `http://127.0.0.1:4340` eingestellt.
  Für die Bestenliste muss Games im Backend aktiviert sein (in Entwicklung
  standardmäßig aktiv; ein explizites `GAMES_ENABLED=false` überschreibt das).

## Weitere Gruppen

Einzelstarts, einzelne Sonder-Builds, Backend-Prüfungen, Datenbankaktionen,
Einrichtung/Recovery und NullTopic-Befehle sind separat gruppiert. Gefährliche
Aktionen behalten ihre Hinweise im Namen und werden nie mit einem normalen Start
oder Gesamtbuild ausgeführt.

Die einzelne Backend-Variante **nur Server, konfigurierte DB** benutzt bewusst
die Datenbankkonfiguration aus der Umgebung, nicht automatisch die lokale
Docker-Datenbank. Für den Alltag stattdessen **Run: Company Backend** verwenden.

MessageDrop (benachbarte Website) und NullTopic (eigene Anwendung) bleiben
absichtlich separate Builds. Der Gesamtbuild erstellt:
- `<projekt>/dist/<projekt>-deploy.zip` für die elf statischen Projekte
- `backend/releases/jacktools-backend.zip` für das Backend

Sortierung und Gruppen verwenden VS Codes native
[`presentation.group` / `presentation.order`](https://code.visualstudio.com/docs/debugtest/debugging-configuration).
