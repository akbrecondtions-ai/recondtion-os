# ReconditionOS — Frontend starter

A frontend-only Next.js starter for the ReconditionOS inventory screen.

## Requirements
- Node.js 20.9 or newer
- npm

## Run locally
1. Extract this folder.
2. Open a terminal in this folder.
3. Run:

```bash
npm install
npm run dev
```

4. Open http://localhost:3000

## What works
- Responsive inventory dashboard UI
- Add, edit and delete vehicle cards
- Search and category filters
- Vehicle photo preview/upload
- Stock count and total purchase value
- Browser localStorage persistence

## Important limitations
This is deliberately frontend-only. It uses sample data and browser localStorage.
There is no FastAPI backend, shared database, login, cloud backup, expenses or sales workflow yet.
Data is stored in the browser profile on the computer where you run it. Do not use it as the dealership's production record system.

## Next step
Connect the frontend to the FastAPI backend and replace localStorage with API requests.
