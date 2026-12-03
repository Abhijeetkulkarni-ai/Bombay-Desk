# Bombay Desk

**A modern restaurant management and point-of-sale platform.**

Bombay Desk brings restaurant operations together in one platform, combining point-of-sale workflows, order management, kitchen operations, reporting, and connected printer support.

## Project Overview

The repository contains four main applications:

| Component | Description | Technology |
|---|---|---|
| `frontend/` | Restaurant management web application | Next.js, React, TypeScript |
| `backend/` | REST API and real-time services | Node.js, Fastify, TypeScript |
| `bombay_app/` | Mobile application | Flutter, Dart |
| `print-agent/` | Local printer integration service | Node.js, TypeScript |

## Features

- **Point of Sale:** Restaurant billing and order workflows.
- **Order Management:** Manage and track restaurant orders.
- **Table Management:** Organize restaurant tables and operations.
- **Kitchen Management:** Support kitchen order workflows.
- **Menu Management:** Manage restaurant menu operations.
- **Customer Management:** Customer-related workflows.
- **Dashboard and Reports:** Access operational insights and reports.
- **Restaurant Settings:** Manage restaurant configuration and onboarding.
- **Printer Integration:** Connect local printers through a dedicated print agent.
- **Real-time Communication:** WebSocket-based communication for connected services.

## Architecture

```text
                   ┌──────────────────────┐
                   │      Supabase        │
                   │ Authentication/Data │
                   └──────────┬───────────┘
                              │
              ┌───────────────┴───────────────┐
              │                               │
    ┌─────────▼─────────┐          ┌──────────▼─────────┐
    │   Next.js Web     │          │   Flutter Mobile   │
    │    Frontend       │          │        App         │
    └─────────┬─────────┘          └──────────┬─────────┘
              │                               │
              └───────────────┬───────────────┘
                              │
                    ┌─────────▼─────────┐
                    │   Fastify API     │
                    │   HTTP/WebSocket  │
                    └─────────┬─────────┘
                              │
                    ┌─────────▼─────────┐
                    │    Print Agent    │
                    │   Local Service   │
                    └─────────┬─────────┘
                              │
                    ┌─────────▼─────────┐
                    │ Physical Printers │
                    └───────────────────┘
```

## Technology Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- Supabase SSR
- React Hook Form
- Zod
- TanStack Table
- Recharts
- Motion

### Backend
- Node.js
- TypeScript
- Fastify
- Supabase JavaScript Client
- WebSockets
- Pino
- dotenv

### Mobile
- Flutter
- Dart
- Riverpod
- GoRouter
- Supabase Flutter
- HTTP
- WebSocket Channel
- Shared Preferences

### Print Agent
- Node.js
- TypeScript
- WebSocket
- Local printer discovery and printing

## Requirements
- Node.js
- pnpm
- Flutter SDK
- Supabase project
- Configured local printer

## Environment Variables

### Frontend (`frontend/.env.local`)
```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

### Backend (`backend/.env`)
```env
PORT=4000
FRONTEND_URL=http://localhost:3000
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
PRINT_AGENT_API_URL=http://localhost:4000
```

### Print Agent (`print-agent/.env`)
```env
RESTOPOS_API_URL=http://localhost:4000
RESTOPOS_PRINT_WS_URL=ws://localhost:4000/ws/print-agent
RESTOPOS_AGENT_NAME=Bombay Desk Print Agent
```

Never commit secrets or `.env` files.

## Local Development

Each application has its own dependencies and package scripts.

### Backend
```bash
cd backend
pnpm install
```
Use the development script defined in `backend/package.json`. Default API port: `4000`.

Health check: `GET /api/v1/health`

### Frontend
```bash
cd frontend
pnpm install
```
Use the development script defined in `frontend/package.json`. Local development port: `3000`.

### Flutter App
```bash
cd bombay_app
flutter pub get
flutter run
```

### Print Agent
```bash
cd print-agent
pnpm install
```
Use the development script defined in `print-agent/package.json`.

## Printing Workflow

The local print agent pairs with the backend using a temporary pairing code and establishes a WebSocket connection. It reports available printers and receives print-related messages. Printer discovery uses system utilities where supported. Actual local printing currently uses `lp` on macOS and Linux.

## API Modules

- Authentication
- Onboarding
- Dashboard
- Settings
- Point of Sale
- Tables
- Menu
- Kitchen
- Orders
- Reports
- Print-agent pairing
- Realtime communication

## Security

- Keep service-role credentials on the server.
- Never expose private environment variables to the frontend.
- Keep `.env` files out of version control.
- Protect restaurant operations and printer pairing with authentication.

## Project Status

Bombay Desk is under active development. Features, APIs, and workflows may evolve.

## License

**Proprietary – All Rights Reserved.**

Copyright © 2026 Bombay Desk.

This repository and its contents are proprietary. Unauthorized copying,
reproduction, modification, distribution, sublicensing, or commercial use
of any part of this software is prohibited without prior written permission
from the copyright owner.

Third-party dependencies remain subject to their respective licenses.
