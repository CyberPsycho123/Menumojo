# MenuMojo

MenuMojo is a food discovery and ordering project made up of four apps: a customer website, a restaurant dashboard, a delivery dashboard, and an API backend.

## Apps

| Folder | Purpose | Local URL |
| --- | --- | --- |
| `frontend/` | Customer-facing site for discovering restaurants and dishes, placing and viewing orders, managing a profile, and leaving reviews. | http://localhost:3000 |
| `restaurants/` | Restaurant owner signup and dashboard for menu items, orders, delivery staff, reviews, and restaurant settings. | http://localhost:4000 |
| `delivery/` | Delivery-person sign-in and order dashboard, including delivery verification. | http://localhost:7000 |
| `backend/` | Express API for accounts, restaurants, menu items, orders, reviews, and delivery operations. | http://localhost:5000 |

## Main technologies

- Next.js and React for the three web apps.
- Express and Node.js for the backend API.
- MongoDB for application data.
- Appwrite for email verification.
- Cloudinary for restaurant image uploads.
- Three.js with React Three Fiber for the customer landing-page food scene.

## Run locally with Docker Compose

Install Docker with the Compose plugin. Create local environment files from the examples:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
cp restaurants/.env.example restaurants/.env
cp delivery/.env.example delivery/.env
```

Fill in the required values in each `.env` file. The backend needs a MongoDB connection string, a JWT secret, and Cloudinary credentials. The web apps need the Appwrite project settings; the frontend and restaurant app also need Google Maps settings for their map features.

Start all four apps from the project root:

```bash
docker compose up --build
```

Stop them with:

```bash
docker compose down
```

The Compose configuration connects the apps to the backend and publishes their local ports shown above. It also mounts the three Next.js app folders so code changes are available during development.

## Folder guide

```text
backend/
  config/       Database and Cloudinary configuration
  controllers/  API request handlers
  middleware/   Authentication and image upload middleware
  models/       MongoDB models
  routes/       API route definitions
  server.ts     Express server, CORS, and request-origin checks

frontend/
  app/          Customer pages, components, hooks, data, and configuration
  public/       Static assets

restaurants/
  app/          Owner dashboard pages, components, data, and configuration

delivery/
  app/          Delivery dashboard pages, components, and configuration
```

## Notes

- Keep real credentials in local `.env` files. Do not commit those files.
- The backend allows browser origins configured with `FRONTEND_ORIGIN`, `RESTAURANT_ORIGIN`, and `DELIVERY_ORIGIN`. Set these to the exact deployed origins in production.
- Auth cookies are `HttpOnly`, `Secure`, and `SameSite=None`. The backend checks request origins on state-changing requests.
- The project has separate `package.json` files, so dependencies and scripts belong to each app folder.
