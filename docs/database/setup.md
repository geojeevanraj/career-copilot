# Local Database Setup & Operations

This guide maps out the instructions to initialize, monitor, and restore the local database and caching infrastructure for Career Copilot.

---

## 1. Prerequisites

Ensure **Docker** and **Docker Compose** are installed and running on your system.

---

## 2. Docker Compose Commands

### Start Database & Caching Services
To build and start the PostgreSQL 16 and Redis containers in detached mode:
```bash
docker compose -f docker/docker-compose.yml up -d
```

### Stop Active Containers
To stop the database containers without destroying volume data:
```bash
docker compose -f docker/docker-compose.yml stop
```

### Destroy Stack (Hard Reset)
To stop the containers, delete network paths, and completely wipe persistent volume directories (this deletes all database contents):
```bash
docker compose -f docker/docker-compose.yml down -v
```

### Check Container Status
To check status and verify health checks:
```bash
docker compose -f docker/docker-compose.yml ps
```

---

## 3. Connection Configurations

### PostgreSQL
*   **Host**: `localhost`
*   **Port**: `5432`
*   **User**: `postgres`
*   **Password**: `postgres`
*   **Database**: `career_copilot`
*   **URL**: `postgresql://postgres:postgres@localhost:5432/career_copilot?schema=public`

### Redis
*   **Host**: `localhost`
*   **Port**: `6379`
*   **URL**: `redis://localhost:6379/0`

---

## 4. Database Reset & Recovery

If you need to perform a clean database reset:
1.  Destroy the docker volumes:
    ```bash
    docker compose -f docker/docker-compose.yml down -v
    ```
2.  Bring the docker containers back up:
    ```bash
    docker compose -f docker/docker-compose.yml up -d
    ```

---

## 5. Troubleshooting Port Conflicts

If port `5432` or `6379` is already in use by a local installation:
1.  Create or update your local `.env` file at the root.
2.  Override the host ports:
    ```env
    POSTGRES_PORT=5433
    REDIS_PORT=6380
    ```
3.  Re-run:
    ```bash
    docker compose -f docker/docker-compose.yml up -d
    ```
