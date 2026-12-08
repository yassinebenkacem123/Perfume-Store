# ParfumStore frontend

The storefront runs on typed mock data. Its shopping bag, saved perfumes, and newsletter preference are stored in the browser.

## Run locally

From the repository root:

```sh
cd client
npm ci
npm run dev
```

Run `npm run lint` for ESLint and `npm run build` for the TypeScript and production bundle checks. Use `npm run preview` to serve the production build locally.

## Design reference

The requested [Figma frame 36:14](https://www.figma.com/design/3PL4C8wDyKVcm6tGviSZrp/Local-Face-%7C-Perfume-store-web-UI--Community-?node-id=36-14) requires authenticated MCP access. The home page uses the designer’s [published desktop preview](https://dribbble.com/shots/22964584-Local-Face-Perfume-store-web-UI) as its visual reference. Typography and spacing were estimated visually. The supplied project name is rendered as a text wordmark, and nine locally hosted WebP images use generated photography. The responsive layouts, catalog, product details, shopping bag, saved items, and article pages are adaptations that support storefront navigation.

## Spring Boot integration

`src/services/catalogApi.ts` exposes the requested perfume CRUD endpoints and the brand and category lists. The Axios client defaults to `/api`. Set `VITE_API_BASE_URL` only if an environment needs a different base path.

Once the backend is available, connect the catalog and product routes to the service, add loading and error states, and confirm the create and update request shapes against the Spring Boot DTOs. Newsletter delivery, authenticated accounts, and checkout require services beyond the mock storefront. Configure an SPA history fallback when deploying the client so direct visits to storefront routes load the app.
