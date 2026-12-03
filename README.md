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
