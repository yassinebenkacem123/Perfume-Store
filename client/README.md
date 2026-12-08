# ParfumStore frontend

The React client reads perfumes, brands, and categories from the Spring Boot API. Sign-in and registration use a server-side session. The shopping bag and saved perfumes are stored in the browser and use live product IDs and stock. The newsletter form saves a local preference.

## Run locally

Start PostgreSQL and Spring Boot using the [backend setup](../server/README.md#local-postgresql-and-spring-boot). Then from the repository root:

```sh
cd client
npm ci
npm run dev
```

Vite proxies `/api` to `http://localhost:8080`. If Spring Boot is on another port, set `VITE_API_PROXY_TARGET` before starting Vite. For example, in PowerShell, use `$env:VITE_API_PROXY_TARGET = 'http://localhost:8081'`.

Register at `/register` or sign in at `/login`. To manage products, sign in with a [provisioned administrator account](../server/README.md#administrator-account), then choose **Manage products** or open `/admin`.

The dashboard supports creating, editing, and deleting products. It accepts an existing asset path such as `/images/golden-elixir.webp` or a hosted image URL. The featured checkbox controls eligibility for the home page's featured selection.

Use `npm run lint` and `npm run build` to validate the client. In deployment, serve the app and proxy `/api` from the same origin. Configure history fallback for direct visits to client routes and enable secure session cookies on the HTTPS backend deployment.

## Design reference

The requested [Figma frame 36:14](https://www.figma.com/design/3PL4C8wDyKVcm6tGviSZrp/Local-Face-%7C-Perfume-store-web-UI--Community-?node-id=36-14) requires authenticated MCP access. The home page uses the designer’s [published desktop preview](https://dribbble.com/shots/22964584-Local-Face-Perfume-store-web-UI) as its visual reference. Typography and spacing were estimated visually. The project name is a text wordmark, and nine locally hosted WebP images use generated photography.
