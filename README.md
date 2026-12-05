# ngundangtamu-api

Backend API untuk **ngundangtamu.com** dibangun dengan [NestJS](https://nestjs.com/) (TypeScript strict mode).

## Persiapan

1. Salin file environment contoh jika belum ada:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies:
   ```bash
   npm install
   ```

## Menjalankan Aplikasi

```bash
# development
npm run start

# watch mode (development)
npm run start:dev

# production build & start
npm run build
npm run start:prod
```

Secara default API berjalan di `http://localhost:3000/api`:
- `GET /api` — Informasi dasar API
- `GET /api/health` — Health check endpoint

## Pengujian & Linting

```bash
# unit tests
npm run test

# e2e tests
npm run test:e2e

# lint
npm run lint
```
