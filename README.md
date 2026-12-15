[![Api CI/CD](https://github.com/phall168k/inventory-warehouse/actions/workflows/api-deploy.yml/badge.svg)](https://github.com/phall168k/inventory-warehouse/actions/workflows/api-deploy.yml)

[![Web CI/CD](https://github.com/phall168k/inventory-warehouse/actions/workflows/web-deploy.yml/badge.svg)](https://github.com/phall168k/inventory-warehouse/actions/workflows/web-deploy.yml)

# 📦 Inventory Warehouse — Inventory Management System

**Inventory Warehouse** is a modern, full-stack inventory management system designed to manage products, warehouses, stock transactions, and inventory movements with secure role-based access control.

## 🚀 Technology Stack

| Layer | Technologies |
|---|---|
| Backend | NestJS, TypeScript, TypeORM |
| Frontend | Nuxt 4, Vue 3, Element Plus, Tailwind CSS |
| Database | PostgreSQL |
| Caching | Redis |
| Object Storage | MinIO |
| Authentication | JWT, Refresh Token Rotation |
| Authorization | RBAC |
| API Documentation | Swagger / OpenAPI |
| DevOps | Docker, Docker Compose, Nginx, GitHub Actions |

## ✨ Key Features

- Authentication & Authorization
- User, Role & Permission Management
- Warehouse Management
- Product, Category & UOM Management
- Stock Opening Balance
- Stock Receipt & Stock Issue
- Stock Transfer & Stock Adjustment
- Stock Balance & Movement History
- Low-Stock & Out-of-Stock Monitoring
- Role-Based Dashboards

## 👥 User Roles

- **System Administrator** — System administration, user management, and access control.
- **Inventory Manager** — Warehouse supervision and inventory monitoring.
- **Inventory Officer** — Daily inventory operations and stock transactions.

## 🏗️ System Architecture

```text
                   Client Browser
                         │
                        Nginx
                         │
              ┌──────────┴──────────┐
              │                     │
            Nuxt 4               NestJS
           Frontend              REST API
                                    │
                       ┌────────────┼────────────┐
                       │            │            │
                   PostgreSQL     Redis        MinIO
```

## ⚙️ Getting Started

1. Clone the repository.
2. Configure environment variables.
3. Install project dependencies.
4. Run database migrations and seeders.
5. Start the application.

## 🐳 Deployment

### 1. Start Docker Services

```bash
docker compose -f docker-compose.prod.yml up -d
```

### 2. Run Database Migrations

```bash
docker exec -it api-prod npm run migration:run:prod
```

### 3. Seed Database

```bash
docker exec -it api-prod npm run seed:prod
```

### 4. Check Container Status

```bash
docker compose -f docker-compose.prod.yml ps
```

### 5. View Application Logs

```bash
docker compose -f docker-compose.prod.yml logs -f api-prod
```

### 6. Stop Docker Services

```bash
docker compose -f docker-compose.prod.yml down
```

## 🗄️ Database Reset (Optional)

> **Warning:** This operation may permanently delete existing database data. Only execute it when intentionally resetting the database. Always create a backup before proceeding.

### Drop Database Schema

```bash
docker exec -it api-prod npm run migration:drop:prod
```

### Recreate Database Schema

```bash
docker exec -it api-prod npm run migration:run:prod
```

### Seed Initial Data

```bash
docker exec -it api-prod npm run seed:prod
```

## 🔄 CI/CD Pipeline

Automated integration and deployment using GitHub Actions, Docker Hub, and Ubuntu Server.

- Install dependencies.
- Run lint and build checks.
- Build Docker images.
- Push images to Docker Hub.
- Deploy to Ubuntu Server.
- Verify container health.

## 👨‍💻 Author

**Phall**

Full-Stack Developer | DevOps Enthusiast

---

**Inventory Warehouse — Simplifying inventory management through modern technology.**