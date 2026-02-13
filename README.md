# PriceWise – Product Price Comparison Tool

Compare prices across **Amazon** and **Flipkart** in real time. Search by product name or paste a direct product link to see live prices from both stores and track price history when you're logged in.

---

## Features

- **Real-time price comparison** – Fetch current prices from Amazon and Flipkart
- **Search by name or link** – Type a product name or paste a product URL
- **User accounts** – Sign up and log in to save and track price history
- **Price history graphs** – View past prices for products you’ve tracked (logged-in users)
- **Best value badge** – Highlights the store with the lowest price
- **Responsive UI** – Works on desktop and mobile

---

## Tech Stack

| Layer      | Technology                |
|-----------|---------------------------|
| Frontend  | React, TypeScript, Vite   |
| Backend   | Node.js, Express          |
| Scraping  | Puppeteer                 |
| Database  | MongoDB (for auth & history) |
| Charts    | Recharts                  |

---

## Prerequisites

- **Node.js** v18 or higher  
- **npm** (or yarn)  
- **MongoDB** – local or [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) (optional; app runs with in-memory fallback if not connected)

---

## Installation

1. **Clone the repository** (if needed) and go into the project folder:
   ```bash
   cd pricewise
   ```

2. **Install frontend dependencies:**
   ```bash
   npm install
   ```

3. **Install backend dependencies:**
   ```bash
   cd server
   npm install
   cd ..
   ```

4. **Configure MongoDB** (optional but recommended):
   - Create a `.env` file inside the `server` folder
   - Add your MongoDB connection string:
     ```
     MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/pricewise?retryWrites=true&w=majority
     ```
   - Without MongoDB, the app uses an in-memory store for auth; users and price history are lost when the server restarts.

---

## How to Run the App

### Option 1: Run frontend and backend together

From the **project root**:

```bash
npm run dev:all
```

This starts both the frontend and backend.

### Option 2: Run frontend and backend separately

**Terminal 1 – Backend:**
```bash
npm run server:dev
```

**Terminal 2 – Frontend:**
```bash
npm run dev
```

### URLs

| Service      | URL                      |
|-------------|---------------------------|
| Frontend    | http://localhost:3000     |
| Backend API | http://localhost:5000     |

---

## Project Structure

```
pricewise/
├── src/
│   ├── components/          # React components
│   │   ├── AuthModal.tsx    # Login / signup modal
│   │   ├── PriceHistoryChart.tsx
│   │   └── ProductCard.tsx
│   ├── context/
│   │   └── AuthContext.tsx  # Auth state
│   ├── services/
│   │   ├── apiService.ts    # API calls
│   │   └── authService.ts
│   ├── types/
│   └── App.tsx
├── server/
│   ├── config/
│   ├── middleware/          # JWT auth
│   ├── models/              # Mongoose models (User, PriceHistory)
│   ├── routes/
│   │   ├── auth.js          # Signup / login
│   │   ├── compare.js       # Price comparison
│   │   └── priceHistory.js  # Save & fetch price history
│   ├── scrapers/
│   │   ├── amazon.js
│   │   ├── flipkart.js
│   │   ├── search.js
│   │   └── browser.js
│   ├── store/
│   │   └── memoryStore.js   # In-memory fallback when MongoDB is down
│   ├── db.js
│   ├── .env                 # MONGODB_URI
│   └── index.js
├── package.json
└── README.md
```

---

## API Endpoints

| Method | Endpoint                  | Auth    | Description                              |
|--------|---------------------------|---------|------------------------------------------|
| GET    | `/api/health`             | No      | Health check                             |
| POST   | `/api/auth/signup`        | No      | Create account                           |
| POST   | `/api/auth/login`         | No      | Log in                                   |
| POST   | `/api/compare`            | Optional| Compare product prices                   |
| POST   | `/api/price-history`      | Yes     | Save price snapshot                      |
| GET    | `/api/price-history`      | Yes     | Get price history for a product          |
| GET    | `/api/price-history/products` | Yes | List products with saved history         |

### Example: Compare prices

```bash
curl -X POST http://localhost:5000/api/compare \
  -H "Content-Type: application/json" \
  -d '{"query": "iPhone 15"}'
```

Or with a product link:
```json
{"query": "https://www.amazon.in/dp/B0XXXXXXXX"}
```

---

## How It Works

1. **Search** – User enters a product name or pastes an Amazon/Flipkart link.
2. **Scraping** – Backend uses Puppeteer to load the product page and extract name, price, and image.
3. **Comparison** – For links, it scrapes that store and searches the other store; for text search, it queries both stores.
4. **Display** – Frontend shows live prices and marks the best value.
5. **History** – If logged in, each tracked product is saved in MongoDB and shown in the price history chart.

---

## Demo Mode

For quick testing without scraping, use these keywords in the search:

- `demo`
- `test`
- `sample`
- `example`

---

## Notes

- Scraping can break if Amazon or Flipkart change their page structure.
- Puppeteer downloads Chromium on first run; this may take a few minutes.
- Rate limits and bot detection may affect scraping in some environments.

---

## License

MIT
