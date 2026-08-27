# BookMyShow-like Ticket Booking Backend

A minimal, runnable Node.js + MongoDB backend demonstrating the core backend concepts behind a movie ticket booking system.

## What this project covers

- Movies, theatres, shows and bookings
- Seat inventory attached to each show
- Seat locking with an expiry time
- Reservation/booking creation
- Mock payment success/failure handling
- Concurrent booking protection using MongoDB atomic `findOneAndUpdate`
- Basic indexes for common lookup paths
- Simple REST APIs
- No frontend, authentication provider or real payment gateway — intentionally lightweight

## Stack

- Node.js
- Express
- MongoDB
- Mongoose

## Prerequisites

- Node.js 18+
- MongoDB running locally

## Run

```bash
npm install
copy .env.example .env
npm start
```

PowerShell alternative:

```powershell
npm install
Copy-Item .env.example .env
npm start
```

Server:
`http://localhost:3000`

Health:
`GET /health`

## API flow

### 1. Create a movie

`POST /api/movies`

```json
{
  "title": "Interstellar",
  "language": "English",
  "durationMinutes": 169
}
```

### 2. Create a theatre

`POST /api/theatres`

```json
{
  "name": "City Cinema",
  "city": "Bilaspur",
  "address": "Main Road"
}
```

### 3. Create a show

`POST /api/shows`

Use the movie and theatre `_id` values from above.

```json
{
  "movie": "MOVIE_ID",
  "theatre": "THEATRE_ID",
  "startTime": "2026-09-01T18:30:00.000Z",
  "price": 250,
  "rows": ["A", "B", "C"],
  "seatsPerRow": 10
}
```

This creates seats A1-A10, B1-B10 and C1-C10.

### 4. Lock seats

`POST /api/bookings/lock`

Header:

`x-user-id: user-101`

Body:

```json
{
  "showId": "SHOW_ID",
  "seats": ["A1", "A2"]
}
```

The default lock duration is 5 minutes. Change it with `SEAT_LOCK_MINUTES` in `.env`.

### 5. Create booking

`POST /api/bookings`

Header:

`x-user-id: user-101`

Body:

```json
{
  "showId": "SHOW_ID",
  "seats": ["A1", "A2"]
}
```

The booking starts as `PENDING_PAYMENT`.

### 6. Complete payment

`POST /api/bookings/BOOKING_ID/payment`

Header:

`x-user-id: user-101`

Success:

```json
{
  "success": true
}
```

Failure:

```json
{
  "success": false
}
```

On success, locked seats become `BOOKED`. On failure, the seats are released.

## The important concurrency design

The key operation is in `src/services/seatService.js`.

Seat locking is **not** implemented as:

1. Read show
2. Check seat
3. Save show

That approach creates a race condition because two requests can read the same `AVAILABLE` seat before either saves.

Instead, the project uses one atomic MongoDB operation:

```text
findOneAndUpdate(
  condition: requested seats are not BOOKED
             and not actively LOCKED,
  update:   mark requested seats LOCKED
)
```

MongoDB performs the condition check and update atomically on the document.

Example:

```text
User A -> tries A1
User B -> tries A1

A: condition matches -> A1 becomes LOCKED
B: condition no longer matches -> 409 Conflict
```

This is the central backend concept demonstrated by this project.

## Data model

```text
Movie
  |
  | referenced by
  v
Show -----> Theatre
  |
  | contains
  v
Seats[]

Booking -----> Show
   |
   +---- userId
   +---- seats[]
   +---- paymentStatus
   +---- booking status
```

## Why the seat array is acceptable here

This is intentionally a small learning/interview project. Keeping seats inside a show makes the concurrency operation easy to understand and keeps the number of collections small.

For a much larger production system, seat inventory could be modeled separately or partitioned by show, with stronger transaction/idempotency strategies around payment.

## Interview talking points

Be able to explain:

1. Why seat locking is needed before payment.
2. Why a normal read-check-write sequence can double-book.
3. How MongoDB's atomic update prevents the race.
4. What happens when a lock expires.
5. Difference between `LOCKED`, `BOOKED` and `AVAILABLE`.
6. Why payment failure releases the seats.
7. Why indexes exist on movie/theatre/show and booking lookup fields.
8. Why a real payment integration should use idempotency and webhooks.
9. Why authentication is represented only by `x-user-id` in this minimal project.
10. How the design could be scaled for many concurrent shows.

## Important limitation

The payment endpoint is a mock. It is deliberately not connected to Razorpay/Stripe so the project stays small and focused on the booking/concurrency problem.

For a production system, add:
- Authentication/JWT
- Real payment gateway + webhook verification
- Payment idempotency keys
- Background cleanup/expiry handling
- Redis for high-volume temporary locks if appropriate
- MongoDB transactions where multiple documents must change atomically
- Rate limiting and request validation
- Logging/metrics/tracing
- Proper seat-layout management per theatre/screen
