<img src="docs/logo.svg" width="96" height="96" alt="NetScaler Inventory Logo">

# NetScaler Inventory

**DE:** Eine `ns.conf` durchsuchen, prüfen und Änderungen als CLI-Befehle samt Rückweg planen: jeder Weg vom Content Switch über den Load Balancer bis zum Server, mit IPs, Ports, Monitoren, Zertifikaten und Policies. Die Docker-Fassung holt die Konfiguration selbst von deinen Appliances und spielt geplante Änderungen per SSH ein.

**EN:** Search an `ns.conf`, check it and plan changes as CLI commands with rollback: every path from content switch through load balancer to server, with IPs, ports, monitors, certificates and policies. The Docker version fetches the configuration from your appliances itself and runs planned changes over SSH.

> ### ▶ [Im Browser testen · Try it in your browser](https://www.r33net.de/projekte/netscaler-inventar/)
> **[r33net.de/projekte/netscaler-inventar](https://www.r33net.de/projekte/netscaler-inventar/)** – ohne Installation, die `ns.conf` bleibt in deinem Browser, „Beispiel laden“ zeigt alle Funktionen. · No install, the `ns.conf` stays in your browser, "Load sample" shows every feature.

Version 0.1.1 · [Releases](https://github.com/r33net/netscaler-inventory/releases) · [Docker Hub](https://hub.docker.com/r/r33net/netscaler-inventory) · [Deutsch](#deutsch) · [English](#english) · [Docker-Anleitung · Docker guide](docker/README.md) · [Security](SECURITY.md)

Siehe auch · See also: [NetScaler Syntax](https://github.com/r33net/netscaler-syntax) – Hervorhebung, Gliederung und Prüfungen für ns.conf in VS Code und Notepad++ · highlighting, outline and checks for ns.conf in VS Code and Notepad++

---

## Deutsch

<img src="docs/paths-de.png" alt="Pfade aus der Beispiel-ns.conf: Content Switch, VIP, Bedingung, LB vServer, Service Group, Server, IP und Port je Zeile" width="820">

### Schnellstart

- **Im Browser ausprobieren:** [r33net.de/projekte/netscaler-inventar](https://www.r33net.de/projekte/netscaler-inventar/) öffnen, „Beispiel laden“ oder deine `ns.conf` hineinziehen. Die Datei bleibt im Browser.
- **Selbst betreiben, zum Ausprobieren:**
  ```sh
  docker run -d --name netscaler-inventory -p 127.0.0.1:8080:8080 \
    -v nsi-data:/data r33net/netscaler-inventory
  ```
  Danach `http://localhost:8080` öffnen und mit **`admin` / `r33net`** anmelden. Beim ersten Anmelden legst du ein eigenes Passwort fest, vorher geht nichts. Appliances und weitere Benutzer richtest du unter **Verwaltung** ein. Für den Betrieb mit HTTPS siehe [Installation mit Docker](#installation-mit-docker).

Inhalt: [Was es zeigt](#was-es-zeigt) · [Änderungen planen](#änderungen-planen) · [Installation mit Docker](#installation-mit-docker) · [Betriebsarten](#betriebsarten) · [Verwaltung](#verwaltung) · [Appliances einrichten](#appliances-einrichten) · [Ausführen](#ausführen) · [Benutzer und Rollen](#benutzer-und-rollen) · [Sicherheit](#sicherheit) · [Entwicklung](#entwicklung) · [Lizenz](#lizenz)

### Was es zeigt

- **Pfade:** Content Switch → Policy → LB vServer → Service Group oder Service → Server, mit VIP, Monitor, Zertifikat, Methode und Persistenz. Jede Zeile ist als CS, LB oder GSLB gekennzeichnet.
- **GSLB:** Domain → GSLB vServer → GSLB-Service je Site → bei der lokalen Site der vServer dieser Appliance, mit Methode, Persistenz und Backup-vServer. Das Werkzeug prüft: GSLB vServer ohne Domain oder ohne Services, Service ohne oder mit unbekannter Site, lokaler Service ohne passenden vServer, entfernter Service ohne Monitor (bei MEP aus ein Fehler), kein ADNS-Service. Baust du einen vServer ab, auf den ein GSLB-Service zeigt, warnt das Werkzeug.
- **Objekte, Zertifikate, Policies, DNS:** Volltextsuche über alles, auch in den Konfigurationszeilen. Mehrere Begriffe gelten als UND. Eine vollständige IP wie `10.10.20.1` trifft genau (nicht `10.10.20.11`), ein Teil wie `10.10.20.` findet alle Adressen darunter.
- **Probleme:** fehlende Objekte (mit „meintest du“ bei Tippfehlern), ungenutzte und doppelte Objekte, schwache Cipher, SSLv3/TLS 1.0/1.1, LBs ohne Server, Service Groups ohne Monitor, SSL-vServer ohne Zertifikat. Die Prüfungen kommen aus [NetScaler Syntax](https://github.com/r33net/netscaler-syntax).
- **Konfiguration:** die ganze Datei mit Hervorhebung, Problemzeilen markiert, ungenutzte Objekte ausgegraut, Geheimnisse ausgeblendet.
- **Vergleich:** Original gegen geplanten Stand oder zwei Konfigurationen, zum Beispiel zwei gespeicherte Stände.

### Änderungen planen

<img src="docs/changes-de.png" alt="Änderungsliste mit zwei geplanten Änderungen, je mit CLI-Befehlen und aufgeklapptem Rückweg" width="820">

Server entfernen (beim letzten Server auf Wunsch der ganze LB), LB oder Content Switch mit allem abbauen, was nur dazu gehört, Server hinzufügen, Zertifikat tauschen, Server in Wartung nehmen, IP eines Servers ändern oder eine neue Anwendung anlegen (eigene VIP oder hinter einem Content Switch, mit Monitor, Zertifikat, Umleitung von Port 80 und DNS-Eintrag).

Jede Änderung liefert Befehle, Rückweg und Hinweise. Die Änderungsliste spielt alle Änderungen nacheinander gegen die Konfiguration durch. Alle Ansichten zeigen den geplanten Stand, und was nicht mehr passt, steht rot darunter. „Ticket-Text kopieren“ gibt Befehle, Warnungen und Rückweg in einem Block.

### Installation mit Docker

Das Image [`r33net/netscaler-inventory`](https://hub.docker.com/r/r33net/netscaler-inventory) liegt auf Docker Hub und als `ghcr.io/r33net/netscaler-inventory` bei GitHub (amd64 und arm64, Alpine, Node.js). Die Docker-Fassung kann zusätzlich zur Browser-Fassung:

- **Abrufen:** die laufende Konfiguration über die NITRO-API (oder SSH) holen, auf Knopfdruck oder nach Zeitplan
- **Stände:** jede geänderte Konfiguration speichern, später laden oder vergleichen
- **Ausführen:** geplante Änderungen per SSH einspielen, nachdem geprüft ist, dass zwischendurch niemand etwas geändert hat

Für den Betrieb übernimmt ein Reverse Proxy davor HTTPS. Drei Compose-Dateien liegen bei:

| Datei | Für |
|---|---|
| [`docker/compose.traefik.yml`](docker/compose.traefik.yml) | Server mit freien Ports 80/443, Traefik holt das Let's-Encrypt-Zertifikat und lässt nur deine Netze durch |
| [`docker/compose.nginx.yml`](docker/compose.nginx.yml) | dasselbe mit nginx-proxy und acme-companion |
| [`docker/compose.proxy.yml`](docker/compose.proxy.yml) | hinter einem vorhandenen Proxy (nginx, NPM, Caddy, Cloudflare Tunnel), lauscht auf 127.0.0.1:8080 |

```sh
mkdir nsi && cd nsi
base=https://raw.githubusercontent.com/r33net/netscaler-inventory/main
curl -fsSLO $base/docker/compose.traefik.yml
curl -fsSL -o .env $base/docker/.env.example
nano .env                       # NSI_DOMAIN, ACME_EMAIL und NSI_ALLOW setzen
docker compose -f compose.traefik.yml up -d
```

Danach `https://<deine Domain>` öffnen, mit `admin` / `r33net` anmelden und ein eigenes Passwort festlegen. Schritt für Schritt, alle Einstellungen und Fehlersuche: [`docker/README.md`](docker/README.md).

### Betriebsarten

`NSI_MODE` legt beim Start fest, was der Container darf. Auf der Seite lässt sich das nicht umstellen.

| `NSI_MODE` | Was geht | Verbindung zum NetScaler |
|---|---|---|
| `browser` | wie die Webseite: ns.conf öffnen, auswerten, Änderungen planen. Keine Anmeldung, auf dem Server wird nichts gespeichert. | keine, der Server baut keine Verbindung nach außen auf |
| `read` (Standard) | dazu Appliances, Abrufen, gespeicherte Stände, Benutzer mit Rollen, Verwaltung | nur lesend (NITRO oder SSH) |
| `write` | dazu Änderungen per SSH ausführen | lesend und schreibend |

Ausführen braucht drei Dinge zugleich: `NSI_MODE=write`, „Ausführen erlauben“ an der Appliance und einen Benutzer mit Rolle Admin. `browser` ist für Teams, die das Werkzeug intern betreiben wollen, aber keine feste Verbindung zum NetScaler.

> [!WARNING]
> **Achtung bei `write`:** Das Werkzeug spielt Befehle direkt auf der Appliance ein. Prüfe geplante Änderungen und den Rückweg vorher im Lab, bevor du `write` an Produktivsystemen nutzt. **Empfehlung: `read`.** Die geplanten Befehle kannst du kopieren und selbst per SSH im Terminal einfügen, so behältst du jeden Schritt in der Hand.

### Verwaltung

Oben rechts öffnet ein Klick auf deinen Namen das Benutzermenü: Es zeigt Rolle und Betriebsart und führt zu „Passwort ändern“, „Abmelden“ und, für Admins, zur **Verwaltung** mit zwei Bereichen:

- **Benutzer:** anlegen, Rolle Lesen oder Admin, auf Appliances beschränken, sperren, Passwort zurücksetzen, löschen. Ein neuer oder zurückgesetzter Benutzer muss sein Passwort beim ersten Anmelden ändern. Mindestens ein Admin bleibt immer, und dich selbst kannst du nicht sperren.
- Im Alltag wählst du im Kasten mit „ns.conf öffnen“ unter **Von Appliance** die Appliance, rufst ab oder lädst einen gespeicherten Stand. Mit **Alle Appliances durchsuchen …** suchst du in den letzten Ständen aller Appliances, die du sehen darfst, nach IP, Name, Zertifikat oder Kommentar; „Öffnen“ lädt die passende Appliance mit diesem Suchbegriff.
- **Appliances:** Host, Abrufen über NITRO oder SSH, Intervall, Zugangsdaten, CA-Zertifikat, „Ausführen erlauben“. **Verbindung testen** ruft die Konfiguration einmal ab, ohne sie zu speichern. **Host-Key holen** liest den SSH-Fingerprint, den du vor dem Speichern mit der Appliance vergleichst.
- **Passwörter und Schlüssel** gibt die Seite nie wieder heraus, sie zeigt nur „gesetzt“. Ein leeres Feld behält den gespeicherten Wert.
- Jede Änderung braucht dein eigenes Passwort zur Bestätigung und landet im `audit.log`.
- Die Zugangsdaten liegen mit AES-256-GCM verschlüsselt in `/data/appliances.json`. Den Schlüssel legt der Server beim ersten Start in `/data/secret.key` an. Dann schützt die Verschlüsselung nur vor versehentlichem Mitlesen, nicht vor jemandem mit Zugriff auf das Volume. Besser: einen eigenen Schlüssel als Datei mitgeben (`NSI_KEY_FILE`, z. B. als Docker-Secret aus `openssl rand -base64 32`). Ein Backup von `/data` allein verrät die Passwörter dann nicht.
- Was in `config.json` oder `NSI_PASSWORD` steht, zeigt die Verwaltung nur an. Ändern lässt es sich dort, wo es herkommt.
- `NSI_CONFIG_LOCKED=true` sperrt die Verwaltung ganz, für alle, die Benutzer und Appliances nur als Datei pflegen wollen. Das eigene Passwort lässt sich weiter ändern.

### Appliances einrichten

Am einfachsten unter **Verwaltung → Appliances** (siehe oben). Wer seine Konfiguration lieber als Datei pflegt, trägt die Appliances in `config/config.json` ein ([Vorlage](config.example.json)):

```json
{
  "keep_snapshots": 200,
  "appliances": [
    {
      "id": "ns-prod",
      "name": "NetScaler Prod",
      "host": "ns-prod.example.com",
      "fetch": "nitro",
      "fetch_every_minutes": 60,
      "nitro": { "user": "nsi_read", "password_file": "/secrets/ns-prod-nitro", "ca_file": "/config/ns-ca.pem" },
      "execute": true,
      "ssh": { "user": "nsi_change", "key_file": "/config/ns-prod_ed25519", "host_key": "SHA256:…" }
    }
  ]
}
```

| Feld | Bedeutung |
|---|---|
| `id` | Kurzname aus Kleinbuchstaben, Ziffern und `-`. Du tippst ihn zum Bestätigen einer Ausführung. |
| `fetch` | `nitro` (HTTPS, `GET /nitro/v1/config/nsrunningconfig`) oder `ssh` (`show ns runningconfig`). |
| `fetch_every_minutes` | Abruf nach Zeitplan, `0` = nur auf Knopfdruck. Ein neuer Stand wird nur gespeichert, wenn sich die Konfiguration geändert hat. |
| `nitro.tls` | `verify` (Standard) oder `insecure` für ein Labor mit selbst signiertem Zertifikat. Besser: die CA als `ca_file`. |
| `password_file` / `password_env` | Datei (zum Beispiel in `secrets/`) oder Umgebungsvariable mit dem Passwort. Passwörter direkt in `config.json` lehnt der Server ab. |
| `execute` | `true` erlaubt das Ausführen per SSH. Standard: aus. |
| `ssh.host_key` | Fingerprint des SSH-Host-Keys der Appliance. Ohne passenden Key baut der Server keine Verbindung auf. Holen mit `ssh-keyscan -t ed25519 <host> \| ssh-keygen -lf -`. |
| `ssh.key_file` | Privater Schlüssel; mit `password_file` dient das Passwort als Passphrase. Ohne Schlüssel meldet sich der Server mit dem Passwort an. |

**Benutzer auf dem NetScaler:** Zum Lesen reicht ein Benutzer mit einer Command Policy, die nur `show`-Befehle erlaubt; NITRO liest mit denselben Rechten. Zum Ausführen ein eigener Benutzer mit genau den Rechten, die du abgeben willst. Wo du nur schauen willst, bleibt `execute` aus.

### Ausführen

Der Knopf „Auf … ausführen“ erscheint in der Änderungsliste, wenn die Konfiguration von einer Appliance mit `execute: true` geladen ist. Du bestätigst mit der Kennung der Appliance. Der Server

1. holt die aktuelle Konfiguration und bricht ab, wenn sie nicht mehr der entspricht, gegen die du geplant hast,
2. führt die Befehle einzeln per SSH aus und hört beim ersten `ERROR:` auf,
3. schreibt jeden Befehl mit Ausgabe in `/data/audit.log`,
4. holt danach die neue Konfiguration und lädt sie.

Erlaubt sind `add`, `rm`, `set`, `unset`, `bind`, `unbind`, `link`, `unlink`, `enable`, `disable`, `update` und `save ns config`. `shell`, `batch` und Änderungen an Systembenutzern lehnt der Server ab.

### Benutzer und Rollen

Für den Zugriff anderer Teams, etwa des Service Desks oder einer Fachabteilung, legst du unter **Verwaltung → Benutzer** Benutzer mit einer von zwei Rollen an:

| | `read` | `admin` |
|---|---|---|
| Pfade, Objekte, Zertifikate, Probleme, Vergleich | ja | ja |
| Gespeicherte Stände laden und vergleichen | ja | ja |
| Änderungen planen, Befehle und Ticket-Text kopieren | ja (bleibt im Browser) | ja |
| Neu abrufen | nein | ja |
| Auf der Appliance ausführen | nein | ja |

Als Datei geht es auch, in `config.json`:

```json
"users": [
  { "name": "netzwerk", "password_hash": "scrypt$32768$8$1$…", "role": "admin" },
  { "name": "service-desk", "password_hash": "scrypt$32768$8$1$…", "role": "read", "appliances": ["ns-prod"] }
]
```

- `password_hash` erzeugst du mit `docker run --rm -it r33net/netscaler-inventory node server/hash-password.js`. Der Befehl fragt das Passwort zweimal ohne Anzeige ab. Klartext-Passwörter in `config.json` lehnt der Server ab.
- `appliances` beschränkt einen Benutzer auf diese Appliances. Andere sieht er nicht, sie gibt es für ihn nicht. Ohne `appliances` sieht er alle.
- Groß- und Kleinschreibung im Namen spielt keine Rolle.
- `NSI_PASSWORD` bzw. `NSI_PASSWORD_FILE` bleibt als Admin-Zugang mit dem Namen `admin` (Benutzerfeld leer lassen). Gibt es weder Benutzer noch dieses Passwort, legt der Server beim ersten Start `admin` / `r33net` an.
- **Geheimnisse sieht niemand.** Der Server schwärzt die Konfiguration, bevor sie den Server verlässt, für alle Rollen und in jeder Ansicht: verschlüsselte Passwörter, RADIUS-, TACACS- und LDAP-Kennwörter, Pre-Shared Keys, `-passcrypt`, `-keyValue`, SNMP-Communities, das Passwort von Systembenutzern und weitere Parameter aus dem NITRO SDK. Auf der Platte liegen die Stände ungeschwärzt, nur so lässt sich vor dem Ausführen vergleichen.
- Befehle, die einen geschwärzten Wert enthalten, führt der Server nicht aus. Solche Befehle gibst du auf dem NetScaler selbst ein.
- Im Container-Log und im `audit.log` steht bei jedem Abruf und jeder Ausführung der Benutzer.

### Sicherheit

- Die Seite lädt nichts von außen: kein CDN, keine Schriften, keine Statistik. Nur Links zu anderen Tools auf r33net.de führen hinaus, und nur wenn du sie anklickst.
- Anmeldung mit Benutzer und Passwort (mindestens 12 Zeichen), nach 5 Fehlversuchen 10 Minuten Sperre je Adresse. Das Startpasswort `r33net` muss beim ersten Anmelden geändert werden, vorher ist nichts freigeschaltet, und das Log warnt bei jedem Start, solange es gilt.
- Ausführen ist ab Werk aus (`NSI_MODE=read`), Zugangsdaten aus der Verwaltung liegen verschlüsselt in `/data`.
- Die Seite kann deine Load Balancer ändern: Stell sie nicht offen ins Internet. Die Traefik-Datei lässt nur die Netze aus `NSI_ALLOW` durch, für nginx liegt eine Allow-Liste bei.
- Die gespeicherten Stände enthalten die ganze Konfiguration samt verschlüsselter Geheimnisse. Das Volume `/data` gehört geschützt wie ein Backup der Appliance.

Lücken bitte nicht öffentlich melden, siehe [SECURITY.md](SECURITY.md).

### Entwicklung

```sh
npm install
npm test            # Modell, Rückweg jeder Änderungsart, API gegen nachgebaute NITRO- und SSH-Server
npm run dev         # http://localhost:8080 ohne Anmeldung, Daten in ./.data, Appliances in ./config.json
```

Ohne lokales Node.js laufen die Tests auch in Docker; `-u` sorgt dafür, dass `node_modules` dir gehört und nicht root:

```sh
docker run --rm -u "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD:/src" -w /src node:24-alpine sh -c "npm ci && npm test"
```

Die Prüfungen in `web/ns-analyze.js` erzeugt `node scripts/sync-analyze.mjs ../netscaler-syntax` aus NetScaler Syntax.

### Lizenz

MIT, siehe [LICENSE](LICENSE). NetScaler und Citrix ADC sind Marken der Cloud Software Group; dieses Projekt gehört nicht dazu.

---

## English

<img src="docs/paths-en.png" alt="Paths from the sample ns.conf: content switch, VIP, condition, LB vServer, service group, server, IP and port per row" width="820">

### Quick start

- **Try it in the browser:** open [r33net.de/projekte/netscaler-inventar](https://www.r33net.de/projekte/netscaler-inventar/), click "Load sample" or drop your `ns.conf`. The file stays in your browser.
- **Run it yourself, for a try:**
  ```sh
  docker run -d --name netscaler-inventory -p 127.0.0.1:8080:8080 \
    -v nsi-data:/data r33net/netscaler-inventory
  ```
  Then open `http://localhost:8080` and sign in with **`admin` / `r33net`**. At the first login you set your own password; nothing works before that. Add appliances and more users under **Administration**. For a setup with HTTPS see [Install with Docker](#install-with-docker).

Contents: [What it shows](#what-it-shows) · [Planning changes](#planning-changes) · [Install with Docker](#install-with-docker) · [Modes](#modes) · [Administration](#administration) · [Appliances](#appliances) · [Running changes](#running-changes) · [Users and roles](#users-and-roles) · [Security](#security) · [Development](#development) · [License](#license)

### What it shows

- **Paths:** content switch → policy → LB vServer → service group or service → server, with VIP, monitor, certificate, method and persistence. Each row is marked CS, LB or GSLB.
- **GSLB:** domain → GSLB vServer → GSLB service per site → for the local site the vServer on this appliance, with method, persistence and backup vServer. Checks: GSLB vServer without domain or services, service without or with an unknown site, local service without a matching vServer, remote service without a monitor (an error with MEP off), no ADNS service. If you remove a vServer that a GSLB service points to, the tool warns you.
- **Objects, certificates, policies, DNS:** full text search across everything, also inside the configuration lines. Several terms are combined with AND. A full IP such as `10.10.20.1` matches exactly (not `10.10.20.11`); a part such as `10.10.20.` finds every address below it.
- **Problems:** missing objects (with a "did you mean" for typos), unused and duplicate objects, weak ciphers, SSLv3/TLS 1.0/1.1, LBs without servers, service groups without monitor, SSL vServers without certificate. The checks come from [NetScaler Syntax](https://github.com/r33net/netscaler-syntax).
- **Configuration:** the whole file with highlighting, problem lines marked, unused objects greyed out, secrets hidden.
- **Compare:** original against the planned state, or two configurations, for example two snapshots.

### Planning changes

<img src="docs/changes-en.png" alt="Change list with two planned changes, each with its CLI commands and the rollback opened" width="820">

Remove a server (with the option to tear down the whole LB when it is the last one), remove an LB or a content switch with everything that only belongs to it, add a server, replace a certificate, put a server into maintenance, change a server's IP, or add a new application (own VIP or behind a content switch, with monitor, certificate, redirect from port 80 and DNS record).

Each change gives the commands, the rollback and notes. The change list replays all changes one after another against the configuration. Every view shows the planned state, and anything that no longer fits is marked red. "Copy ticket text" gives commands, warnings and rollback in one block.

### Install with Docker

The image [`r33net/netscaler-inventory`](https://hub.docker.com/r/r33net/netscaler-inventory) is on Docker Hub and on GitHub as `ghcr.io/r33net/netscaler-inventory` (amd64 and arm64, Alpine, Node.js). On top of the browser version it can:

- **Fetch** the running configuration through the NITRO API (or SSH), on demand or on a schedule
- **Snapshots:** store every configuration that changed, to load or compare later
- **Run** planned changes over SSH, after a check that nobody changed the configuration in between

In production a reverse proxy in front handles HTTPS. Three compose files are included:

| File | For |
|---|---|
| [`docker/compose.traefik.yml`](docker/compose.traefik.yml) | a server with ports 80/443 free; Traefik fetches the Let's Encrypt certificate and lets only your networks in |
| [`docker/compose.nginx.yml`](docker/compose.nginx.yml) | the same with nginx-proxy and acme-companion |
| [`docker/compose.proxy.yml`](docker/compose.proxy.yml) | behind a proxy you already run (nginx, NPM, Caddy, Cloudflare Tunnel), listens on 127.0.0.1:8080 |

```sh
mkdir nsi && cd nsi
base=https://raw.githubusercontent.com/r33net/netscaler-inventory/main
curl -fsSLO $base/docker/compose.traefik.yml
curl -fsSL -o .env $base/docker/.env.example
nano .env                       # set NSI_DOMAIN, ACME_EMAIL and NSI_ALLOW
docker compose -f compose.traefik.yml up -d
```

Then open `https://<your domain>`, sign in with `admin` / `r33net` and set your own password. Step by step, all settings and troubleshooting: [`docker/README.md`](docker/README.md).

### Modes

`NSI_MODE` decides at start what the container may do. The page cannot change it.

| `NSI_MODE` | What works | Connection to NetScaler |
|---|---|---|
| `browser` | like the website: open an ns.conf, analyse it, plan changes. No login, nothing stored on the server. | none, the server makes no outbound connection |
| `read` (default) | plus appliances, fetching, snapshots, users with roles, administration | read only (NITRO or SSH) |
| `write` | plus running changes over SSH | read and write |

Running changes needs three things at once: `NSI_MODE=write`, "Allow execution" on the appliance and a user with the admin role. `browser` is for teams that want the tool inside their network but no standing connection to NetScaler.

> [!WARNING]
> **Careful with `write`:** the tool runs commands directly on the appliance. Test planned changes and the rollback in a lab first, before you use `write` on production systems. **Recommendation: `read`.** Copy the planned commands and paste them into your own SSH session in a terminal, so you stay in control of every step.

### Administration

Your name in the top right opens the user menu: it shows your role and the mode and leads to "Change password", "Sign out" and, for admins, the **Administration** with two parts:

- **Users:** add, role read or admin, limit to appliances, lock, reset the password, delete. A new or reset user has to change the password at the first login. At least one admin always stays, and you cannot lock yourself out.
- Day to day you pick the appliance under **From appliance** in the box with "Open ns.conf", fetch, or load a stored snapshot. **Search all appliances …** searches the latest snapshots of every appliance you may see for an IP, name, certificate or comment; "Open" loads the matching appliance with that search.
- **Appliances:** host, fetching through NITRO or SSH, interval, credentials, CA certificate, "Allow execution". **Test connection** fetches the configuration once without storing it. **Get host key** reads the SSH fingerprint, which you compare with the appliance before saving.
- **Passwords and keys** never come back to the page, it only shows "set". An empty field keeps the stored value.
- Every change needs your own password to confirm and goes to `audit.log`.
- Credentials are stored encrypted with AES-256-GCM in `/data/appliances.json`. On first start the server creates the key in `/data/secret.key`; then the encryption only protects against accidental reading, not against someone with access to the volume. Better: pass your own key as a file (`NSI_KEY_FILE`, e.g. a Docker secret from `openssl rand -base64 32`). A backup of `/data` alone then does not reveal the passwords.
- Whatever comes from `config.json` or `NSI_PASSWORD` is shown, not changed. Change it where it comes from.
- `NSI_CONFIG_LOCKED=true` locks the administration completely, for those who keep users and appliances as files only. Changing your own password still works.

### Appliances

Easiest under **Administration → Appliances** (see above). If you prefer to keep the configuration as a file, list the appliances in `config/config.json` ([template](config.example.json)); the example is in the German part above.

| Field | Meaning |
|---|---|
| `id` | Short name, lower case letters, digits and `-`. You type it to confirm an execution. |
| `fetch` | `nitro` (HTTPS, `GET /nitro/v1/config/nsrunningconfig`) or `ssh` (`show ns runningconfig`). |
| `fetch_every_minutes` | Fetch on a schedule, `0` = only on demand. A new snapshot is stored only if the configuration changed. |
| `nitro.tls` | `verify` (default) or `insecure` for a lab with a self-signed certificate. Better: the CA as `ca_file`. |
| `password_file` / `password_env` | File (for example in `secrets/`) or environment variable with the password. Passwords inside `config.json` are refused. |
| `execute` | `true` allows running changes over SSH. Off by default. |
| `ssh.host_key` | Fingerprint of the appliance's SSH host key. Without a matching key no connection is made. Get it with `ssh-keyscan -t ed25519 <host> \| ssh-keygen -lf -`. |
| `ssh.key_file` | Private key; with `password_file` the password is used as its passphrase. Without a key the password is used for login. |

**Users on NetScaler:** for reading, a user with a command policy that only allows `show` commands (NITRO reads with the same rights). For running changes, a separate user with the rights you want to hand over; leave `execute` off where you only want to look.

### Running changes

The button "Run on …" appears in the change list when the configuration was loaded from an appliance with `execute: true`. You confirm by typing the appliance id. The server then:

1. fetches the current configuration and stops if it differs from the one you planned against,
2. runs the commands one by one over SSH and stops at the first `ERROR:`,
3. writes every command and its output to `/data/audit.log`,
4. fetches the configuration again and loads it.

The commands allowed are `add`, `rm`, `set`, `unset`, `bind`, `unbind`, `link`, `unlink`, `enable`, `disable`, `update` and `save ns config`. `shell`, `batch` and changes to system users are refused.

### Users and roles

To give other teams access, for example the service desk or an application team, add users with one of two roles under **Administration → Users**:

| | `read` | `admin` |
|---|---|---|
| Paths, objects, certificates, problems, compare | yes | yes |
| Load and compare stored snapshots | yes | yes |
| Plan changes, copy commands and ticket text | yes (stays in the browser) | yes |
| Fetch again | no | yes |
| Run on the appliance | no | yes |

As a file it works too, in `config.json`; the JSON looks like the example in the German part above.

- Create `password_hash` with `docker run --rm -it r33net/netscaler-inventory node server/hash-password.js`. It asks for the password twice without echo. Plain passwords in `config.json` are refused.
- `appliances` limits a user to these appliances. Others do not exist for them. Without `appliances` they see all.
- User names are case-insensitive.
- `NSI_PASSWORD` or `NSI_PASSWORD_FILE` stays as the admin login named `admin` (leave the user field empty). With neither users nor that password the server creates `admin` / `r33net` on first start.
- **Nobody sees secrets.** The server blanks them out before the configuration leaves it, for every role and in every view: encrypted passwords, RADIUS, TACACS and LDAP secrets, pre-shared keys, `-passcrypt`, `-keyValue`, SNMP communities, the password of system users and more parameters from the NITRO SDK. On disk the snapshots stay unblanked, which the comparison before running changes needs.
- The server refuses to run commands that carry a blanked value. Type such commands on the NetScaler yourself.
- The container log and `audit.log` name the user of every fetch and run.

### Security

- The page makes no external request: no CDN, no fonts, no analytics. Only links to other r33net.de tools leave it, and only when you click them.
- Login with user and password (at least 12 characters), 10 minutes lockout per address after 5 failed attempts. The start password `r33net` has to be changed at the first login; nothing works before that, and the log warns at every start while it is still set.
- Running changes is off out of the box (`NSI_MODE=read`); credentials from the administration are stored encrypted in `/data`.
- The page can change your load balancers: do not expose it to the whole internet. The Traefik file lets only the networks in `NSI_ALLOW` in; for nginx an allow list is included.
- Snapshots contain your full configuration including encrypted secrets. Protect the `/data` volume like a backup of the appliance.

Please report vulnerabilities privately, see [SECURITY.md](SECURITY.md).

### Development

```sh
npm install
npm test            # model, rollback of every change type, API against stand-ins for NITRO and SSH
npm run dev         # http://localhost:8080 without login, data in ./.data, appliances in ./config.json
```

Without a local Node.js the tests also run in Docker; `-u` makes `node_modules` yours instead of root's:

```sh
docker run --rm -u "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD:/src" -w /src node:24-alpine sh -c "npm ci && npm test"
```

The checks in `web/ns-analyze.js` are generated from NetScaler Syntax: `node scripts/sync-analyze.mjs ../netscaler-syntax`.

### License

MIT, see [LICENSE](LICENSE). NetScaler and Citrix ADC are trademarks of Cloud Software Group; this project is not affiliated with them.
