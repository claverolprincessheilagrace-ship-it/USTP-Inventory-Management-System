# USTP Jasaan Inventory and Asset Management System

IT213 Platform Technologies | Individual performance task

This local classroom prototype tracks equipment loans and consumable supplies for USTP Jasaan. Administrators record stock movements, manage faculty accounts, review requests and confirm returns. Faculty can request equipment or supplies, report damage and check their own transactions.

## Technologies

| Component | Purpose |
| --- | --- |
| HTML, CSS and JavaScript | Browser interface |
| Node.js 24 | HTTP server, session handling and application logic |
| SQLite via node:sqlite | Persistent inventory, accounts and request history |
| Dockerfile and Docker Compose | Build and run the application on port 3389 |
| Git and GitHub | Version control and source distribution |

## Run a fresh copy on Windows

Install Git and Docker Desktop with Linux containers. Start Docker Desktop. In Command Prompt, run each command in order.

    git clone https://github.com/claverolprincessheilagrace-ship-it/USTP-Inventory-Management-System.git
    cd USTP-Inventory-Management-System
    docker --version
    docker compose version

### First installation only

Use this step only for a new database. Check for an existing volume with the command below.

    docker volume ls --filter name=ustp-inventory_records

If the volume already exists, use your original private .env and existing account. A new clone can reuse the same Docker volume. A new password verifier cannot reset an existing database. Stop any other running copy before switching folders.

For a new installation run this command from the repository folder in Windows CMD.

    docker run --rm -v "%cd%:/app" -w /app node:24-bookworm-slim node init-admin.cjs

With Node.js 24 installed locally, you can instead run the following command.

    node init-admin.cjs

The script generates a salted password verifier in .env and stores the temporary login in .env.first-login. Keep both private. The .gitignore file excludes both. Never show their contents in a recording or commit credentials, databases or deployment ZIPs.

### Build, start and verify

    docker compose config --quiet
    docker compose build
    docker compose up -d --wait
    docker ps
    docker compose logs --tail 20 app

Open [the inventory login page](http://127.0.0.1:3389/). For a fresh installation, open .env.first-login privately. The first line is the employee ID and the second is the temporary password. Change the password at first login, then remove .env.first-login. Keep .env for Compose.

## Test the workflow

1. Sign in as administrator. A fresh inventory contains 20 equipment and furniture records and 9 supply records. Quantities and locations are illustrative. Prices start at zero.
2. Create a test faculty account under Faculty. Sign out and sign in as that user.
3. Open Equipment, select an available item and submit a request with a purpose and return date.
4. As administrator, open Requests and confirm Released. Check that the equipment is marked Borrowed.
5. Request a return as faculty. Confirm the return as administrator and check the updated condition and activity history.
6. Open Reports to export CSV or use Print / Save PDF. Sample records count toward totals.

## Storage and shutdown

Compose stores SQLite data at /data/inventory.db in the ustp-inventory_records volume. Stop the application while retaining the volume with the following command.

    docker compose down

Avoid the -v flag unless you intend to delete stored data. To restart, run docker compose up -d --wait.

## Deployment scope

The current Compose mapping and server host and origin checks are restricted to 127.0.0.1:3389. A remote deployment needs an approved server, network configuration and matching host and origin settings. Publishing this repository alone does not make the application accessible over the internet.
