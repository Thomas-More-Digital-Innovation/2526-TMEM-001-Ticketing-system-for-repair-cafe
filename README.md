# Repair Café Ticketing System

Ticketing system for the Repair Café events at Thomas More, built by Digital Innovation (project 2526-TMEM-001).

Visitors bring in a broken item, the counter registers it and prints a ticket, and students follow up the repair until the item is picked up again. The application itself is in Dutch.

## Features

- **Counter (Balie):** register items and customers, print tickets, and hand over repaired items with a receipt.
- **Students:** log in with a QR code, scan a ticket, record the materials used, and finish the repair with advice.
- **Customer display:** shows the status of items on the active café day, with live updates.
- **Admin:** manage café days, users, departments, materials and items, and export items with their customer information to CSV.

## Repository structure

| Path | Contents |
| --- | --- |
| [`code/rc-app`](code/rc-app) | Web application: Next.js, Prisma and PostgreSQL, with Socket.IO for live updates |
| [`code/rc-app/helm/repaircafe`](code/rc-app/helm/repaircafe) | Helm chart for deployment on Kubernetes |
| [`code/print-client`](code/print-client) | Python client that receives print jobs and drives the ticket printer |
| [`documents`](documents) | Project documents |

## Local development

You need Node.js 24 and a PostgreSQL 16 database.

```bash
cd code/rc-app
npm ci
cp .env.example .env   # fill in DATABASE_URL and SESSION_SECRET
npm run db:generate
npm run db:migrate:deploy
npm run db:seed
npm run dev
```

The app runs on <http://localhost:3000>. The seed creates demo accounts with default passwords, listed in [`prisma/seed.ts`](code/rc-app/prisma/seed.ts). Use these for local development only.

Scanning QR codes with a camera on another device requires HTTPS: run `npm run dev:https`, which needs [mkcert](https://github.com/FiloSottile/mkcert).

To connect a ticket printer, copy `code/print-client/.env.example` to `.env`, set the server URL and printer details, and run:

```bash
cd code/print-client
pip install -r requirements.txt
python printer_client.py
```

## Releases

Pushing to `main` builds the application image and publishes it to the GitHub Container Registry. The Helm chart is published when its files change and the version in `Chart.yaml` is new.

## License

[MIT](LICENSE)
