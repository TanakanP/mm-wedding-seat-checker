# Wedding seat checker

Read-only seat map for the wedding day. Two modes, saved per device:

- **โต๊ะลงทะเบียน**: search guests, see their seats, and tick arrivals.
- **พาเข้างาน**: search guests and see their seats.

Seat data is static in `src/data/seat-data.json` (exported from the seating planner). Replace that file and redeploy to update it.

## Run locally

```sh
npm install
npm run dev
```

## Deploy on Vercel

Import the repository in Vercel. It detects Vite: build command `npm run build`, output `dist`. Or run `npx vercel` from this folder.

Arrival ticks and the chosen mode are kept in the browser's localStorage. They don't sync between phones, so use one phone at the registration desk.
