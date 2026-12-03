 <div align="center">

# BOMBAY DESK

### Restaurant Management Platform

**Run your restaurant without the chaos.**

A modern restaurant management and point-of-sale platform bringing billing, tables, kitchen operations, inventory, staff, reporting and printer connectivity together in one place.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Fastify](https://img.shields.io/badge/Fastify-000000?style=flat-square&logo=fastify)](https://fastify.dev/)
[![Flutter](https://img.shields.io/badge/Flutter-02569B?style=flat-square&logo=flutter)](https://flutter.dev/)
[![License](https://img.shields.io/badge/License-Proprietary-06432F?style=flat-square)](LICENSE)

---

**POS · Orders · Kitchen · Tables · Customers · Reports · Printing**

</div>

## Overview

Bombay Desk is a unified restaurant management platform designed to simplify day-to-day restaurant operations.

The platform combines a web-based management application, a mobile application, a backend API and a dedicated local print agent to connect restaurant workflows.

## Platform Components

| Component              | Directory      | Description                     | Technology                   |
| :--------------------- | :------------- | :------------------------------ | :--------------------------- |
| **Web Application**    | `frontend/`    | Restaurant management dashboard | Next.js, React, TypeScript   |
| **Backend API**        | `backend/`     | REST API and real-time services | Node.js, Fastify, TypeScript |
| **Mobile Application** | `bombay_app/`  | Mobile restaurant application   | Flutter, Dart                |
| **Print Agent**        | `print-agent/` | Local printer integration       | Node.js, TypeScript          |

## Features

| Module                      | Capabilities                                             |
| :-------------------------- | :------------------------------------------------------- |
| **Point of Sale**           | Restaurant billing and order workflows                   |
| **Order Management**        | Manage and track restaurant orders                       |
| **Table Management**        | Organize restaurant tables and operations                |
| **Kitchen Management**      | Support kitchen order workflows                          |
| **Menu Management**         | Manage restaurant menu operations                        |
| **Customer Management**     | Customer-related workflows                               |
| **Dashboard & Reports**     | Access operational insights and reports                  |
| **Restaurant Settings**     | Manage configuration and onboarding                      |
| **Printer Integration**     | Connect local printers through a dedicated print agent   |
| **Real-time Communication** | WebSocket-based communication between connected services |

## Architecture

Bombay Desk uses a multi-application architecture connecting web and mobile clients to backend services, with Supabase integration and a dedicated local printing service.

```text
                       ┌──────────────────────┐
                       │      Supabase        │
                       │ Authentication/Data │
                       └──────────┬───────────┘
                                  │
                 ┌────────────────┴────────────────┐
                 │                                 │
       ┌─────────▼─────────┐             ┌─────────▼─────────┐
       │   Next.js Web     │             │   Flutter Mobile  │
       │    Frontend       │             │        App        │
       └─────────┬─────────┘             └─────────┬─────────┘
                 │                                 │
                 └────────────────┬────────────────┘
                                  │
                        ┌─────────▼─────────┐
                        │    Fastify API    │
                        │  HTTP / WebSocket │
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

### Web Frontend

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

### Mobile Application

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

## Project Structure

```text
bombay-desk/
│
├── frontend/          # Next.js web application
│
├── backend/           # Fastify backend API
│
├── bombay_app/        # Flutter mobile application
│
├── print-agent/       # Local printer integration service
│
├── README.md
└── LICENSE
```

## Getting Started

### Requirements

Make sure you have the following installed:

- Node.js
- pnpm
- Flutter SDK
- A Supabase project
- A configured local printer (for printing functionality)

### 1. Backend

```bash
cd backend
pnpm install
```

Use the development script defined in `backend/package.json`.

Default API port: `4000`

Health check:

```http
GET /api/v1/health
```

### 2. Frontend

```bash
cd frontend
pnpm install
```

Use the development script defined in `frontend/package.json`.

Local development port: `3000`

### 3. Flutter Application

```bash
cd bombay_app
flutter pub get
flutter run
```

### 4. Print Agent

```bash
cd print-agent
pnpm install
```

Use the development script defined in `print-agent/package.json`.

## Environment Configuration

Configure the following environment variables for local development.

### Frontend

File: `frontend/.env.local`

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

### Backend

File: `backend/.env`

```env
PORT=4000
FRONTEND_URL=http://localhost:3000

SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY

PRINT_AGENT_API_URL=http://localhost:4000
```

### Print Agent

File: `print-agent/.env`

```env
RESTOPOS_API_URL=http://localhost:4000
RESTOPOS_PRINT_WS_URL=ws://localhost:4000/ws/print-agent
RESTOPOS_AGENT_NAME=Bombay Desk Print Agent
```

> **Security:** Never commit secrets, service-role credentials or `.env` files to version control.

## Printing System

Bombay Desk includes a dedicated local print agent for connecting restaurant printers to the backend.

### Printing Workflow

1. The print agent starts as a local service.
2. It pairs with the backend using a temporary pairing code.
3. A WebSocket connection is established.
4. The agent reports available printers.
5. It receives print-related messages from connected services.

### Printer Support

- Printer discovery uses system utilities where supported.
- macOS and Linux printer discovery uses `lpstat`.
- Actual local printing currently uses `lp` on macOS and Linux.

## API Modules

The backend provides functionality across the following modules:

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
- Real-time communication

## Security

Security considerations for the platform include:

- Keep service-role credentials on the server.
- Never expose private environment variables to the frontend.
- Keep `.env` files out of version control.
- Protect restaurant operations and printer pairing with authentication.

## Project Status

**Active Development**

Bombay Desk is under active development. Features, APIs and workflows may evolve as the platform progresses.

## License

**Proprietary – All Rights Reserved.**

Copyright © 2026 Abhijeet Kulkarni.  
Copyright © 2026 Creonox Technologies.

Bombay Desk and its associated source code, documentation, designs, assets and related materials are proprietary and confidential.

Unauthorized copying, reproduction, modification, distribution, sublicensing or commercial use of any part of this software is prohibited without prior written permission from the copyright holders.

Third-party dependencies remain subject to their respective licenses.

See [LICENSE](LICENSE) for the complete license terms.

<div align="center">

**BOMBAY DESK**

_Run your restaurant without the chaos._

Built for modern restaurant operations.

</div>
