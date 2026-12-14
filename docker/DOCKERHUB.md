![NetScaler Inventory](https://raw.githubusercontent.com/r33net/netscaler-inventory/main/docs/logo-128.png)

# NetScaler Inventory

Search an `ns.conf`, check it and plan changes as CLI commands with rollback: every path from
content switch through load balancer to server, with IPs, ports, monitors, certificates and
policies. Finds missing, unused and duplicate objects, weak ciphers and old TLS versions.

This image runs your own instance and can fetch the configuration from your appliances (NITRO
or SSH), keep snapshots, give other teams read access with blanked secrets and, if you allow it,
run planned changes over SSH. Alpine and Node.js, for `linux/amd64` and `linux/arm64`.

- Source code, documentation and issues: [github.com/r33net/netscaler-inventory](https://github.com/r33net/netscaler-inventory)
- Without a server, in the browser: [r33net.de/projekte/netscaler-inventar](https://www.r33net.de/projekte/netscaler-inventar/)
- Also on GHCR: `ghcr.io/r33net/netscaler-inventory`
- License: MIT

## Try it

```sh
docker run -d --name netscaler-inventory -p 127.0.0.1:8080:8080 \
  -v nsi-data:/data r33net/netscaler-inventory
```

Open `http://localhost:8080` and sign in with **admin / r33net**. You set your own password at
the first login; nothing works before that. Then add appliances and users under
**Administration**.

## Modes

| `NSI_MODE` | What works | Connection to NetScaler |
|---|---|---|
| `browser` | only the page, like the website: no login, nothing stored | none |
| `read` (default) | appliances, fetching, snapshots, users with roles | read only |
| `write` | plus running changes over SSH | read and write |

**Careful with `write`:** the tool runs commands directly on the appliance. Test planned changes and the rollback in a lab first. Recommended: `read` – copy the planned commands and paste them into your own SSH session.

```sh
docker run -d -p 127.0.0.1:8080:8080 -e NSI_MODE=browser r33net/netscaler-inventory
```

## Run it with HTTPS

The container speaks plain HTTP on port 8080; a reverse proxy in front handles HTTPS. The
repository has three compose files; you need one of them and the `.env` file, no clone:

| You have | Use | File |
|---|---|---|
| a server with ports 80 and 443 free | Traefik with Let's Encrypt and an IP allow list | `compose.traefik.yml` |
| the same, but you prefer nginx | nginx-proxy with acme-companion | `compose.nginx.yml` |
| a reverse proxy already | NetScaler Inventory only, on `127.0.0.1:8080` | `compose.proxy.yml` |

```sh
mkdir nsi && cd nsi
base=https://raw.githubusercontent.com/r33net/netscaler-inventory/main
curl -fsSLO $base/docker/compose.traefik.yml
curl -fsSL -o .env $base/docker/.env.example
nano .env        # NSI_DOMAIN, ACME_EMAIL, NSI_ALLOW
docker compose -f compose.traefik.yml up -d
```

The page can change your load balancers: do not open it to the whole internet. Step by step:
[docker/README.md](https://github.com/r33net/netscaler-inventory/blob/main/docker/README.md).

## Settings

| Variable | Default | Meaning |
|---|---|---|
| `NSI_MODE` | `read` | `browser`, `read` or `write` (see above) |
| `NSI_CONFIG_LOCKED` | `false` | `true`: the administration only shows users and appliances |
| `NSI_KEY_FILE` | – | key for the stored appliance credentials (e.g. a Docker secret); without it the key is kept in `/data/secret.key` |
| `NSI_PASSWORD_FILE` | – | admin password from a file instead of admin / r33net |
| `NSI_SECURE_COOKIE` | `false` | `true` behind HTTPS |
| `NSI_TRUST_PROXY` | `false` | `true` if exactly one proxy in front appends `X-Forwarded-For` and the container is reachable through it alone |
| `TZ` | – | time zone for the schedule and the logs, e.g. `Europe/Berlin` |

Data lives in `/data`: snapshots, users (scrypt hashes), appliances (credentials encrypted with
AES-256-GCM) and `audit.log`. Protect it like a backup of the appliance. Forgot the password?
`docker exec <container> node server/reset-password.js admin`, then restart.

## Security

- Runs as a non-root user, works with a read-only root file system, no outbound requests except
  to the appliances you set up.
- Every configuration leaves the server with secrets blanked (passwords, keys, communities), for
  all roles.
- Running changes needs `NSI_MODE=write`, "Allow execution" on the appliance and the admin role,
  and stops if the configuration changed since it was loaded.
- Report vulnerabilities privately:
  [SECURITY.md](https://github.com/r33net/netscaler-inventory/blob/main/SECURITY.md).

NetScaler and Citrix ADC are trademarks of Cloud Software Group; this project is not affiliated
with them.
