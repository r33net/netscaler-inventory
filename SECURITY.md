# Security

## Reporting a vulnerability

Report security problems in private: open the **Security** tab of this
repository and choose **Report a vulnerability**. Do not open a public issue
for anything that puts users at risk.

Include what you found, how to reproduce it, and which version or commit you
tested. You get a first answer within a week.

## What counts

- Running commands on an appliance without signing in, without the
  confirmation, or with commands outside the allowed list
- Reaching an appliance whose SSH host key does not match the pinned one
- Reading appliance passwords, users or stored configurations without
  signing in
- A read-only user who fetches, runs changes, or sees an appliance outside
  their `appliances` list
- Any secret of the configuration (password, key, community) reaching the
  browser unblanked
- Using the default password admin / r33net for anything other than
  changing it, or getting around the forced password change
- Appliance credentials from the administration reaching the browser, or
  being readable from /data without the key
- Running changes while NSI_MODE is not write, or any outbound connection
  with NSI_MODE=browser
- Script injection into the page through a configuration file
- A way around the check that the configuration did not change between
  planning and execution

## How it is built

- The page loads nothing from outside; the Content Security Policy allows
  scripts from the page itself only.
- Passwords for appliances come from environment variables or files, never
  from `config.json`, and are never sent to the browser.
- Users from `config.json` have a scrypt hash and the role `read` or
  `admin`; the server checks the role and the allowed appliances on every
  request and blanks secrets in every configuration it sends.
- Users from the administration are stored in /data/users.json with a
  scrypt hash; the start user admin / r33net has to change the password
  before any other request works. Changes in the administration need the
  admin's own password once more and end the sessions of the user changed.
- Appliance credentials entered in the administration are encrypted with
  AES-256-GCM; the key comes from NSI_KEY_FILE or /data/secret.key.
- Sessions are random tokens in an `HttpOnly`, `SameSite=Strict` cookie;
  every change request also needs the header `X-NSI: 1`.
- Five failed logins per address within ten minutes block further attempts.
- The image runs as user `node`, can run with a read-only file system and
  keeps data only in `/data`.
