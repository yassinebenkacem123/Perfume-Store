# ParfumStore backend

The `com.app.server` application uses Java 17, Spring Boot 4.2.0, Maven, and PostgreSQL. The Maven wrapper pins Maven 3.9.11.

## Local PostgreSQL and Spring Boot

The local development setup uses `parfumstore-db`, the `postgres:17` image, and the `parfumstore_pgdata` named volume. PostgreSQL is published on `127.0.0.1:5432`. The database and application role are both named `parfumstore`.

Start the existing container from PowerShell in `server`:

```powershell
docker --context desktop-linux start parfumstore-db
docker --context desktop-linux exec parfumstore-db pg_isready -U parfumstore -d parfumstore
```

On a fresh machine, set `DB_PASSWORD` from your local secret store, then create the container once. This command passes the password through the shell environment:

```powershell
$env:POSTGRES_PASSWORD = $env:DB_PASSWORD
try {
    docker --context desktop-linux run -d --name parfumstore-db -p 127.0.0.1:5432:5432 --mount type=volume,source=parfumstore_pgdata,target=/var/lib/postgresql/data -e POSTGRES_DB=parfumstore -e POSTGRES_USER=parfumstore -e POSTGRES_PASSWORD postgres:17
} finally {
    Remove-Item Env:POSTGRES_PASSWORD
}
```

Once PostgreSQL is ready, apply the schema and sample data to the development database:

```powershell
$OutputEncoding = [Text.UTF8Encoding]::new($false)
Get-Content -Raw -Encoding UTF8 database/init.sql | docker --context desktop-linux exec -i parfumstore-db psql -X -v ON_ERROR_STOP=1 -U parfumstore -d parfumstore
```

The script creates the catalog and customer-account tables and seeds four featured fragrances. Reapply it when upgrading an existing development database. It preserves existing rows and skips matching sample records. Hibernate validates the schema at startup. Use the same password that initialized the database volume.

Export the connection variables using your shell or IDE run configuration. Spring Boot reads the process environment. For the local container provisioned with a generated password, load the ignored `.env.local` credential file explicitly:

```powershell
$env:DB_PASSWORD = ((Get-Content -LiteralPath .env.local -TotalCount 1) -split '=', 2)[1]
$env:SERVER_PORT = '8081'   # Use this if 8080 is occupied.
.\mvnw.cmd spring-boot:run
```

| Variable | Local default |
| --- | --- |
| `DB_HOST` | `localhost` |
| `DB_PORT` | `5432` |
| `DB_NAME` | `parfumstore` |
| `DB_USER` | `parfumstore` |
| `DB_PASSWORD` | Required |
| `SERVER_PORT` | `8080` |
| `DDL_AUTO` | `validate` |
| `SHOW_SQL` | `false` |
| `SESSION_COOKIE_SECURE` | `false` locally. Use `true` when serving over HTTPS. |
| `VITE_ALLOWED_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` |

```powershell
.\mvnw.cmd test
.\mvnw.cmd clean package
```

The tests run without PostgreSQL. The account and product authorization integration tests use an in-memory database.

## Administrator account

After applying the SQL schema, set a dedicated admin email and password before the first server startup. In PowerShell in `server`, after setting `DB_PASSWORD` as above:

```powershell
$env:ADMIN_EMAIL = Read-Host 'Admin email'
$env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Admin password' -AsSecureString)).Password
try {
    .\mvnw.cmd spring-boot:run
} finally {
    Remove-Item Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD
}
```

Use a 12–128 character admin password. Startup creates the admin only if the address is unused. An existing customer account cannot be promoted through these variables. The account is persisted, so later starts can omit both variables. Sign in at `/login` in the Vite app and open **Manage products**.

## Account API

Use `GET /api/auth/csrf` to obtain the CSRF header name and value before a write. Keep the session cookie between requests. `POST /api/auth/register` creates a customer and signs them in. `POST /api/auth/login` signs in an existing user. `GET /api/auth/session` returns the signed-in profile, and `POST /api/auth/logout` ends the session. The API rotates the session ID and CSRF token at sign-in.

## REST API

Catalog reads are public. Creating, updating, and deleting catalog records require an administrator session and a valid CSRF token.

| Resource | Collection | Individual resource |
| --- | --- | --- |
| Perfumes | `GET /api/perfumes`, `POST /api/perfumes` | `GET`, `PUT`, `DELETE /api/perfumes/{id}` |
| Brands | `GET /api/brands`, `POST /api/brands` | `GET`, `PUT`, `DELETE /api/brands/{id}` |
| Categories | `GET /api/categories`, `POST /api/categories` | `GET`, `PUT`, `DELETE /api/categories/{id}` |
| Application liveness | `GET /api/health` | Returns `{"status":"UP"}`. A catalog read also exercises PostgreSQL. |

Perfume filters combine with AND. `search` matches text across the name, fragrance family, and description case-insensitively, and `minPrice` and `maxPrice` are inclusive. `featured=true` selects featured products. `sort` accepts `featured` (the default), `price-low`, or `price-high` with ID as the tie breaker. For example, `GET /api/perfumes?search=saffron&featured=true&minPrice=100&maxPrice=150&sort=price-low`.

Look up the actual IDs from `GET /api/brands` and `GET /api/categories` before submitting requests. A perfume create or full replacement request looks like this:

```json
{
  "name": "Azure Bloom Travel",
  "description": "Bright citrus and sea salt with a drydown of driftwood and musk.",
  "price": 45.00,
  "stock": 20,
  "volume": 30,
  "imageUrl": "/images/azure-bloom.webp",
  "brandId": 1,
  "categoryId": 4,
  "featured": false
}
```

Creation returns `201 Created`, a relative `Location` header, and the persisted perfume:

```json
{
  "id": 5,
  "name": "Azure Bloom Travel",
  "description": "Bright citrus and sea salt with a drydown of driftwood and musk.",
  "price": 45.00,
  "stock": 20,
  "volume": 30,
  "imageUrl": "/images/azure-bloom.webp",
  "featured": false,
  "brand": {"id": 1, "name": "ParfumStore"},
  "category": {"id": 4, "name": "Fresh"},
  "createdAt": "2026-12-08T12:00:00",
  "updatedAt": "2026-12-08T12:00:00"
}
```

For brands and categories, create and replace requests take a required `name` and an optional `description`. Their responses include `id`, `name`, and a description when provided. `PUT` returns `200 OK`. For a perfume, `stock` is the new total and `volume` is in milliliters. `featured` defaults to false on creation and keeps its current value on update when omitted. Deletion returns `204 No Content`.

Errors include `status`, `error`, `message`, `path`, `timestamp`, and `fieldErrors` when fields fail validation. Invalid requests return `400`, missing records and references return `404`, and duplicate brand/category names or attempts to delete a referenced record return `409`.

## Frontend and future Docker integration

- Vite proxies `/api` to port 8080 by default. Set `VITE_API_PROXY_TARGET=http://localhost:8081` before starting Vite if Spring Boot runs on 8081. In production, forward the same `/api` path to Spring Boot from the frontend origin.
- The client uses API product IDs, prices, and stock. Earlier saved items and bag entries based on mock IDs use separate browser storage keys.
- For Docker Compose, set `DB_HOST=db`, `DB_PORT=5432`, and provide the database credentials via environment configuration. Mount `database/init.sql` under `/docker-entrypoint-initdb.d/` for a new PostgreSQL volume. Start the app after PostgreSQL and schema initialization, keeping `DDL_AUTO=validate`. Dockerfiles, Compose, and Nginx configuration are separate deployment work.
