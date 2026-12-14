# NetScaler Inventory mit Docker · with Docker

[Deutsch](#deutsch) · [English](#english) · [Zurück zum README · Back to README](../README.md)

---

## Deutsch

### Welche Variante passt?

| Datei | Wann |
|---|---|
| `compose.traefik.yml` | Eigener Server mit freien Ports 80 und 443. Traefik holt das Let's-Encrypt-Zertifikat und lässt nur die Netze aus `NSI_ALLOW` durch. |
| `compose.nginx.yml` | Dasselbe mit nginx-proxy und acme-companion, Allow-Liste über `vhost.d/<domain>`. |
| `compose.proxy.yml` | Du hast schon einen Reverse Proxy (nginx, Nginx Proxy Manager, Caddy, Cloudflare Tunnel) oder willst nur lokal testen. Der Container lauscht auf `127.0.0.1:8080`. |

Die Seite kann deine Load Balancer ändern. Stell sie nicht offen ins Internet: Allow-Liste auf dein Büro- oder VPN-Netz, oder nur im internen Netz betreiben.

### Voraussetzungen

- Docker mit Compose-Plugin (`docker compose version`)
- Für Traefik und nginx: ein DNS-Eintrag (A/AAAA) deiner Domain auf den Server, Ports 80 und 443 von außen erreichbar (Let's Encrypt prüft über Port 443 bzw. 80)
- Vom Server aus erreichbar: die NSIP deiner Appliances, Port 443 (NITRO) und 22 (SSH, nur zum Ausführen)

### Verzeichnis anlegen

```sh
mkdir nsi && cd nsi
base=https://raw.githubusercontent.com/r33net/netscaler-inventory/main
curl -fsSL -o .env $base/docker/.env.example
```

Mehr braucht es nicht. Nach dem Start meldest du dich mit `admin` / `r33net` an, legst ein eigenes Passwort fest und richtest Appliances und Benutzer unter **Verwaltung** ein.

**Optional**, wenn du Benutzer und Appliances lieber als Datei pflegst oder einen eigenen Schlüssel für die gespeicherten Zugangsdaten willst:

```
nsi/
├── .env                    Domain, Mail für Let's Encrypt, erlaubte Netze, NSI_MODE
├── compose.<variante>.yml
├── config/
│   ├── config.json         Appliances und Benutzer als Datei (Vorlage: config.example.json)
│   └── ns-prod_ed25519     SSH-Schlüssel, wenn per Datei
└── secrets/
    ├── nsi_key             Schlüssel für die Zugangsdaten (NSI_KEY_FILE=/secrets/nsi_key)
    ├── nsi_password        Admin-Passwort statt admin / r33net (mindestens 12 Zeichen)
    └── ns-prod-nitro       NITRO-Passwort, wenn per Datei
```

```sh
mkdir -p secrets && openssl rand -base64 32 > secrets/nsi_key   # und in .env: NSI_KEY_FILE=/secrets/nsi_key
sudo chown -R 1000:1000 secrets && chmod 600 secrets/*
```

Fehlen `config/` und `secrets/`, legt Docker sie beim Start als leere Ordner von root an. Das ist harmlos, der Server arbeitet dann ohne sie.

Der Container läuft als Benutzer `node` (UID 1000) und muss die Dateien lesen können. Auf dem Host kann UID 1000 ein anderer Benutzer sein (bei Oracle Cloud zum Beispiel `opc`, während `ubuntu` UID 1001 hat). Die Dateien bearbeitest du danach mit `sudo`. Felder für `config.json`: [README, Appliances einrichten](../README.md#appliances-einrichten) und [Benutzer und Rollen](../README.md#benutzer-und-rollen).

### Schnellstart mit Traefik

```sh
curl -fsSLO $base/docker/compose.traefik.yml
nano .env      # NSI_DOMAIN, ACME_EMAIL, NSI_ALLOW (z. B. 198.51.100.0/24)
docker compose -f compose.traefik.yml up -d
docker compose -f compose.traefik.yml logs -f
```

Nach ein bis zwei Minuten liegt das Zertifikat vor, die Seite ist unter `https://<NSI_DOMAIN>` erreichbar. Wer nicht in `NSI_ALLOW` steht, bekommt 403.

### Schnellstart mit nginx

```sh
curl -fsSLO $base/docker/compose.nginx.yml
curl -fsSL -o nginx-allow.example $base/docker/nginx-allow.example
nano .env      # NSI_DOMAIN, ACME_EMAIL
mkdir -p vhost.d && cp nginx-allow.example vhost.d/nsi.example.org   # Name = NSI_DOMAIN
nano vhost.d/nsi.example.org                                          # eigene Netze
docker compose -f compose.nginx.yml up -d
```

Die Prüfung von Let's Encrypt kommt trotz `deny all` durch: nginx-proxy lässt den Pfad `/.well-known/acme-challenge/` immer zu. Das Access-Log von nginx-proxy ist abgeschaltet (`DISABLE_ACCESS_LOGS`), die nginx-Version steht nicht im Server-Header.

### Hinter einem vorhandenen Reverse Proxy

```sh
curl -fsSLO $base/docker/compose.proxy.yml
docker compose -f compose.proxy.yml up -d     # lauscht auf 127.0.0.1:8080
```

In `.env` dazu `NSI_SECURE_COOKIE=1` (der Proxy spricht HTTPS) und `NSI_TRUST_PROXY=1`, wenn genau ein Proxy davor `X-Forwarded-For` anhängt. **`NSI_TRUST_PROXY` nur setzen, wenn der Container ausschließlich über den Proxy erreichbar ist** (`NSI_BIND=127.0.0.1` oder Firewall). Sonst schickt jeder seinen eigenen `X-Forwarded-For` und umgeht die Login-Sperre. Ohne `NSI_TRUST_PROXY` sieht der Server hinter einem Proxy alle Anfragen von derselben Adresse: Fünf Fehlversuche einer Person sperren dann alle für 10 Minuten. Steht der Proxy auf einem anderen Rechner, setzt du `NSI_BIND` auf die LAN-Adresse dieses Servers. Beispiel für nginx:

```nginx
server {
    listen 443 ssl;
    server_name nsi.example.org;
    # ssl_certificate …; ssl_certificate_key …;
    allow 198.51.100.0/24;
    deny all;
    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto https;
    }
}
```

`X-Forwarded-For $remote_addr` (nicht `$proxy_add_x_forwarded_for`) ersetzt, was der Client mitschickt. Der Server nimmt ohnehin nur den letzten Eintrag.

### Einstellungen

| Variable | Standard | Bedeutung |
|---|---|---|
| `NSI_MODE` | `read` | `browser` (nur die Seite, keine Anmeldung, keine Verbindung zum NetScaler), `read` (Appliances, Abrufen, Benutzer) oder `write` (dazu Ausführen – vorher im Lab testen, empfohlen ist `read` und die Befehle selbst per SSH einfügen). Siehe README, Betriebsarten. |
| `NSI_CONFIG_LOCKED` | `false` | `true`: Die Verwaltung zeigt Benutzer und Appliances nur an. |
| `NSI_KEY_FILE` | – | Datei mit dem Schlüssel für die Zugangsdaten aus der Verwaltung, z. B. `/secrets/nsi_key`. Ohne sie liegt der Schlüssel in `/data/secret.key`. Wer den Schlüssel wechselt, muss die Zugangsdaten neu eingeben. |
| `NSI_PASSWORD_FILE` | `/secrets/nsi_password` | Optional: Admin-Passwort (Benutzer `admin`), mindestens 12 Zeichen. Ohne diese Datei und ohne Benutzer startet der Server mit `admin` / `r33net`. |
| `NSI_AUTH` | – | `none` schaltet die Anmeldung ab. Nur hinter einem Proxy, der selbst anmeldet (z. B. Cloudflare Access). |
| `NSI_SECURE_COOKIE` | aus | `1` hinter HTTPS: Cookie mit `Secure`, dazu HSTS. Bei Traefik und nginx gesetzt. |
| `NSI_TRUST_PROXY` | aus | `1`: Client-Adresse aus dem letzten Eintrag von `X-Forwarded-For` (Login-Sperre, Log). Bei Traefik und nginx gesetzt. Nur, wenn der Container allein über den Proxy erreichbar ist. |
| `NSI_CONFIG` | `/config/config.json` | Appliances und Benutzer als Datei (optional) |
| `NSI_DATA` | `/data` | Stände, Audit-Log, Benutzer und Appliances aus der Verwaltung |
| `NSI_PORT` | `8080` | Port im Container |
| `NSI_IMAGE` | `r33net/netscaler-inventory:latest` | Image, für feste Versionen z. B. `:0.1.0` |
| `TZ` | `Europe/Berlin` | Zeitzone für Zeitplan, Container-Log und `audit.log` (Zeiten mit Versatz, z. B. `+01:00`) |

### Daten, Logs, Backup

Im Volume `data` liegen die gespeicherten Stände (`appliances/<id>/`), Benutzer (`users.json`, Passwörter als scrypt-Hash), Appliances aus der Verwaltung (`appliances.json`, Zugangsdaten verschlüsselt), ohne `NSI_KEY_FILE` auch der Schlüssel (`secret.key`) und das Audit-Log (`audit.log`, eine JSON-Zeile je Vorgang) mit jedem ausgeführten Befehl samt Ausgabe. Die Stände enthalten die ganze Konfiguration samt verschlüsselter Geheimnisse; schütze Backups davon wie ein Backup der Appliance.

```sh
docker compose -f compose.traefik.yml exec netscaler-inventory tail -n 50 /data/audit.log
docker run --rm -v nsi_data:/data -v "$PWD:/b" alpine tar czf /b/nsi-data.tgz -C /data .
```

### Updates

```sh
docker compose -f compose.traefik.yml pull
docker compose -f compose.traefik.yml up -d
```

Anmeldungen und die Login-Sperre hält der Server nur im Speicher. Nach einem Neustart oder Update meldest du dich neu an.

### Sicherheit des Containers

- läuft als `node` (UID 1000), Dateisystem schreibgeschützt bis auf `/data` und `/tmp`
- `cap_drop: ALL`, `no-new-privileges`, Speichergrenze 512 MB
- `config/` und `secrets/` nur lesend eingebunden
- keine Verbindungen nach außen außer zu den eingerichteten Appliances; mit `NSI_MODE=browser` gar keine

### Fehlersuche

| Meldung | Ursache |
|---|---|
| Passwort vergessen | `docker compose exec netscaler-inventory node server/reset-password.js admin`, danach Container neu starten. Der Benutzer meldet sich wieder mit `r33net` an und muss ein neues Passwort festlegen. Ein gesperrter Benutzer wird dabei entsperrt. Ohne Namen listet der Befehl die Benutzer. |
| `stored credential cannot be decrypted` | Der Schlüssel hat sich geändert (`NSI_KEY_FILE` oder `/data/secret.key`). Alten Schlüssel zurück oder Zugangsdaten in der Verwaltung neu eingeben. |
| Ausführen: `NSI_MODE=read` | Ausführen ist im Lesemodus aus. `NSI_MODE=write` in `.env` setzen und neu starten. |
| `cannot read NSI_PASSWORD_FILE: EACCES` oder `cannot read /secrets/…` | Datei fehlt oder ist für UID 1000 nicht lesbar: `sudo chown -R 1000:1000 config secrets` |
| Abruf: `Invalid username or password` | NITRO-Benutzer oder Passwortdatei falsch; Zeilenumbruch am Ende der Datei ist erlaubt. |
| Abruf: `self-signed certificate` | CA in der Verwaltung einfügen (bzw. `nitro.ca_file`), im Labor notfalls „Zertifikat prüfen: nein“. |
| Ausführen: `host key … does not match` | Der hinterlegte Host-Key passt nicht zur Appliance. In der Verwaltung mit „Host-Key holen“ neu lesen und vergleichen (bzw. `ssh-keyscan -t ed25519 <host> \| ssh-keygen -lf -`). |
| Ausführen: 409 | Auf der Appliance hat sich seit dem Laden etwas geändert. Neu abrufen, Änderungen prüfen, erneut ausführen. |
| Traefik/nginx: kein Zertifikat | DNS zeigt nicht auf den Server, oder Port 80/443 ist von außen zu. `docker compose logs traefik` bzw. `acme-companion`. |
| 403 von Traefik | Deine Adresse steht nicht in `NSI_ALLOW`. |

---

## English

### Which variant fits?

| File | When |
|---|---|
| `compose.traefik.yml` | Own server with ports 80 and 443 free. Traefik fetches the Let's Encrypt certificate and lets only the networks in `NSI_ALLOW` in. |
| `compose.nginx.yml` | The same with nginx-proxy and acme-companion, allow list in `vhost.d/<domain>`. |
| `compose.proxy.yml` | You already run a reverse proxy (nginx, Nginx Proxy Manager, Caddy, Cloudflare Tunnel) or just want to test locally. The container listens on `127.0.0.1:8080`. |

The page can change your load balancers. Do not expose it to the whole internet: restrict it to your office or VPN network, or run it on the internal network only.

### Requirements

- Docker with the compose plugin (`docker compose version`)
- For Traefik and nginx: a DNS record (A/AAAA) of your domain pointing to the server, ports 80 and 443 reachable from outside (Let's Encrypt checks over 443 or 80)
- Reachable from the server: the NSIP of your appliances, port 443 (NITRO) and 22 (SSH, only for running changes)

### Create the directory

```sh
mkdir nsi && cd nsi
base=https://raw.githubusercontent.com/r33net/netscaler-inventory/main
curl -fsSL -o .env $base/docker/.env.example
```

That is all. After the start you sign in with `admin` / `r33net`, set your own password and add appliances and users under **Administration**.

**Optional**, if you prefer to keep users and appliances as files or want your own key for the stored credentials: the layout is shown in the German part above (`config/config.json`, `secrets/nsi_key`, `secrets/nsi_password`).

```sh
mkdir -p secrets && openssl rand -base64 32 > secrets/nsi_key   # and in .env: NSI_KEY_FILE=/secrets/nsi_key
sudo chown -R 1000:1000 secrets && chmod 600 secrets/*
```

If `config/` and `secrets/` are missing, Docker creates them as empty folders owned by root at start. That is harmless; the server then works without them.

The container runs as user `node` (UID 1000) and must be able to read the files. On the host, UID 1000 may be another user (on Oracle Cloud for example `opc`, while `ubuntu` is UID 1001); edit the files with `sudo` afterwards. Fields for `config.json`: [README, Appliances](../README.md#appliances) and [Users and roles](../README.md#users-and-roles).

### Quick start with Traefik

```sh
curl -fsSLO $base/docker/compose.traefik.yml
nano .env      # NSI_DOMAIN, ACME_EMAIL, NSI_ALLOW (e.g. 198.51.100.0/24)
docker compose -f compose.traefik.yml up -d
docker compose -f compose.traefik.yml logs -f
```

After a minute or two the certificate is there and the page answers at `https://<NSI_DOMAIN>`. Anyone not in `NSI_ALLOW` gets 403.

### Quick start with nginx

```sh
curl -fsSLO $base/docker/compose.nginx.yml
curl -fsSL -o nginx-allow.example $base/docker/nginx-allow.example
nano .env      # NSI_DOMAIN, ACME_EMAIL
mkdir -p vhost.d && cp nginx-allow.example vhost.d/nsi.example.org   # name = NSI_DOMAIN
nano vhost.d/nsi.example.org                                          # your networks
docker compose -f compose.nginx.yml up -d
```

Let's Encrypt's check gets through despite `deny all`: nginx-proxy always allows the path `/.well-known/acme-challenge/`. The nginx-proxy access log is switched off (`DISABLE_ACCESS_LOGS`), and the nginx version is not shown in the Server header.

### Behind an existing reverse proxy

```sh
curl -fsSLO $base/docker/compose.proxy.yml
docker compose -f compose.proxy.yml up -d     # listens on 127.0.0.1:8080
```

Set `NSI_SECURE_COOKIE=1` in `.env` (the proxy speaks HTTPS) and `NSI_TRUST_PROXY=1` if exactly one proxy in front appends `X-Forwarded-For`. **Only set `NSI_TRUST_PROXY` if the container can be reached through the proxy alone** (`NSI_BIND=127.0.0.1` or a firewall). Otherwise anyone can send their own `X-Forwarded-For` and get around the login limit. Without `NSI_TRUST_PROXY`, behind a proxy the server sees every request from the same address: five failed attempts by one person lock everyone out for 10 minutes. If the proxy runs on another machine, set `NSI_BIND` to this server's LAN address. The nginx example in the German part above works as it is; `X-Forwarded-For $remote_addr` (not `$proxy_add_x_forwarded_for`) replaces whatever the client sent. The server only takes the last entry anyway.

### Settings

| Variable | Default | Meaning |
|---|---|---|
| `NSI_MODE` | `read` | `browser` (only the page, no login, no connection to NetScaler), `read` (appliances, fetching, users) or `write` (plus running changes – test in a lab first; `read` is recommended, paste the commands into your own SSH session). See README, Modes. |
| `NSI_CONFIG_LOCKED` | `false` | `true`: the administration only shows users and appliances. |
| `NSI_KEY_FILE` | – | File with the key for the credentials from the administration, e.g. `/secrets/nsi_key`. Without it the key is in `/data/secret.key`. After changing the key, enter the credentials again. |
| `NSI_PASSWORD_FILE` | `/secrets/nsi_password` | Optional: admin password (user `admin`), at least 12 characters. Without this file and without users the server starts with `admin` / `r33net`. |
| `NSI_AUTH` | – | `none` switches the login off. Only behind a proxy that signs users in itself (e.g. Cloudflare Access). |
| `NSI_SECURE_COOKIE` | off | `1` behind HTTPS: cookie with `Secure`, plus HSTS. Set for Traefik and nginx. |
| `NSI_TRUST_PROXY` | off | `1`: client address from the last entry of `X-Forwarded-For` (login limit, log). Set for Traefik and nginx. Only if the container is reachable through the proxy alone. |
| `NSI_CONFIG` | `/config/config.json` | Appliances and users as a file (optional) |
| `NSI_DATA` | `/data` | Snapshots, audit log, users and appliances from the administration |
| `NSI_PORT` | `8080` | Port inside the container |
| `NSI_IMAGE` | `r33net/netscaler-inventory:latest` | Image; pin a version such as `:0.1.0` |
| `TZ` | `Europe/Berlin` | Time zone for the schedule, the container log and `audit.log` (times with offset, e.g. `+01:00`) |

### Data, logs, backup

The `data` volume holds the snapshots (`appliances/<id>/`), users (`users.json`, passwords as scrypt hashes), appliances from the administration (`appliances.json`, credentials encrypted), without `NSI_KEY_FILE` also the key (`secret.key`), and the audit log (`audit.log`, one JSON line per action) with every command run and its output. Snapshots contain the whole configuration including encrypted secrets; protect backups of them like a backup of the appliance.

```sh
docker compose -f compose.traefik.yml exec netscaler-inventory tail -n 50 /data/audit.log
docker run --rm -v nsi_data:/data -v "$PWD:/b" alpine tar czf /b/nsi-data.tgz -C /data .
```

### Updates

```sh
docker compose -f compose.traefik.yml pull
docker compose -f compose.traefik.yml up -d
```

Sessions and the login limit live in memory only. After a restart or update you sign in again.

### Container security

- runs as `node` (UID 1000), read-only file system except `/data` and `/tmp`
- `cap_drop: ALL`, `no-new-privileges`, memory limit 512 MB
- `config/` and `secrets/` mounted read-only
- no outbound connections except to the appliances set up; none at all with `NSI_MODE=browser`

### Troubleshooting

| Message | Cause |
|---|---|
| Forgot the password | `docker compose exec netscaler-inventory node server/reset-password.js admin`, then restart the container. The user signs in with `r33net` again and has to set a new password. A locked user is unlocked as well. Without a name the command lists the users. |
| `stored credential cannot be decrypted` | The key changed (`NSI_KEY_FILE` or `/data/secret.key`). Put the old key back or enter the credentials again in the administration. |
| Run: `NSI_MODE=read` | Running changes is off in read mode. Set `NSI_MODE=write` in `.env` and restart. |
| `cannot read NSI_PASSWORD_FILE: EACCES` or `cannot read /secrets/…` | File missing or not readable for UID 1000: `sudo chown -R 1000:1000 config secrets` |
| Fetch: `Invalid username or password` | Wrong NITRO user or password file; a trailing newline in the file is fine. |
| Fetch: `self-signed certificate` | Paste the CA in the administration (or `nitro.ca_file`); in a lab "Check certificate: no" if you must. |
| Run: `host key … does not match` | The stored host key does not match the appliance. Read it again with "Get host key" in the administration and compare (or `ssh-keyscan -t ed25519 <host> \| ssh-keygen -lf -`). |
| Run: 409 | The appliance changed since you loaded it. Fetch again, check your changes, run again. |
| Traefik/nginx: no certificate | DNS does not point to the server, or port 80/443 is closed from outside. `docker compose logs traefik` or `acme-companion`. |
| 403 from Traefik | Your address is not in `NSI_ALLOW`. |
