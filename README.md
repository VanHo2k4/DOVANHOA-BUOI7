# Reservation API

A Node.js Express API for managing reservations and products.

## Setup

1. Install dependencies: `npm install`
2. Start MongoDB locally on port 27017.
3. Run the server: `npm start` or `npm run dev`

## API Endpoints

- GET /reservations - Get all reservations for the authenticated user
- GET /reservations/:id - Get a specific reservation by ID
- POST /reserveACart - Reserve the entire cart (requires user-id header)
- POST /reserveItems - Reserve specific items (body: { items: [{ productId, quantity }] })
- POST /cancelReserve/:id - Cancel a reservation

All POST requests use transactions for data consistency.

## Authentication

Include `user-id` in the request headers for authentication.

## Git Repository

https://github.com/VanHo2k4/DOVANHOA-BUOI7.git