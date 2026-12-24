# 9ON9 demo ordering

All restaurants, delivery estimates, fees, ratings, prices, addresses in the seed and payment results are fictional. No payment gateway or courier is contacted. Prices are decimal INR strings with two fractional digits. The server uses the latest database prices at placement, even if a previous preview showed different prices.

## Local setup

Use Node 24. For a new installation, copy example.env to .env and supply the existing template settings. Set CUSTOMER_JWT_SECRET to an independent random value of at least 32 characters. For operator simulation only, set a separate random DEMO_ORDER_KEY of at least 32 characters. Generate each with a separate invocation of the following command.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Keep keys out of source control and frontend bundles. Start native PostgreSQL and set DATABASE_URL to your local 9ON9 database on the actual server port (5434 in the example). Use NODE_ENV=development.

```sh
npm ci
npm run db:migrate:deploy
npm run db:seed
npm run start:dev
```

Use the seed only on demo databases. It refreshes fixture values on repeated runs, including prices and availability. It creates no accounts. The ordering migration assumes that pre-prototype carts do not overlap per customer and that no historical orders need snapshot backfills.

Open [Swagger](http://localhost:9002/api-spec) and use the base URL `http://localhost:9002/api/v1`. Success bodies use `{"data": ...}`. Errors use `{"statusCode":409,"message":"Cart is empty"}`. Validation messages may be arrays.

## API reference

All paths below are relative to /api/v1. Catalog browsing, registration, login and refresh are public. All other operations require the customer's bearer access token. The development operator route additionally requires X-Demo-Key.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | /auth/register | Create a phone account and session |
| POST | /auth/login | Start a session |
| POST | /auth/refresh | Exchange refreshToken for a new pair |
| POST | /auth/logout | Revoke the current session |
| GET | /users/me | Read profile |
| PATCH | /users/me | Update name or phone |
| POST | /addresses | Save address |
| GET | /addresses | List addresses, default first |
| PATCH | /addresses/:id | Edit address |
| DELETE | /addresses/:id | Remove an unreferenced address |
| PATCH | /addresses/:id/default | Choose default |
| GET | /services | All service categories in display order |
| GET | /services/:id | Single category |
| GET | /restaurants | List available and paused active restaurants |
| GET | /restaurants/:id | Restaurant details |
| GET | /restaurants/:id/menu | Group dishes by category |
| GET | /restaurants/:id/menu/categories | List active categories |
| GET | /menu-items/:id | Dish details and effective orderability |
| GET | /search | Search restaurants and dishes |
| GET | /cart | Current cart and totals |
| POST | /cart/items | Add or increment a dish |
| PATCH | /cart/items/:id | Replace quantity using cart line ID |
| DELETE | /cart/items/:id | Remove one cart line |
| DELETE | /cart | Clear the current cart |
| POST | /checkout/preview | Validate and price the current cart |
| POST | /orders | Place an order with Idempotency-Key |
| GET | /orders | Current and previous orders, newest first |
| GET | /orders/:id | Saved order details |
| GET | /orders/:id/status | Status and chronological events |
| PATCH | /orders/:id/cancel | Cancel before preparation |
| PATCH | /demo/orders/:id/status | Simulate one permitted transition in development |

## Manual walkthrough

1. Send POST /auth/register with a new phone number and your own password. Alternatively use POST /auth/login with just phone and password. In Swagger's Authorize dialog paste the returned data.accessToken. Access tokens last 15 minutes. Send the most recent refreshToken to /auth/refresh to rotate both tokens.

```json
{"name":"Demo Customer","phone":"919876543210","password":"<choose a private password>"}
```

2. Call GET /services. Only Food is active. Try the queries below. Ratings sort descending by default and delivery times ascending. Page numbers start at 1 and limit is 1 to 50. Search paginates the two result groups independently. Vegetarian filtering applies to dishes. Availability is a simulated switch independent of the displayed IST hours.

```http
GET /api/v1/restaurants?q=copper&cuisine=North%20Indian&available=true&minRating=4&sortBy=deliveryTime&direction=asc&page=1&limit=10
GET /api/v1/restaurants/1/menu?vegetarian=true&available=true&q=tikka
GET /api/v1/search?q=paneer&vegetarian=true&page=1&limit=5
```

3. Use the actual IDs returned by your database. In this example Copper Kite Kitchen and its Paneer Tikka both have ID 1. Check isOrderable before adding a dish. POST /cart/items accepts only menuItemId and quantity. Repeat adds increment the same line. Quantities range from 1 to 999.

```json
{"menuItemId":1,"quantity":2}
```

Example HTTP 201 response

```json
{"data":{"demo":true,"currency":"INR","restaurantId":1,"items":[{"id":7,"menuItemId":1,"name":"Paneer Tikka","quantity":2,"unitPrice":"199.00","subtotal":"398.00","isOrderable":true}],"subtotal":"398.00","minimumOrder":"149.00","deliveryFee":"35.00","total":"433.00"}}
```

PATCH /cart/items/7 with `{"quantity":1}` to reduce it, then restore it to 2. For a different restaurant, show confirmation after HTTP 409. Only if confirmed, call DELETE /cart and retry the add. No automatic replacement occurs.

4. POST /addresses or pick an existing ID from GET /addresses.

```json
{"name":"Demo Customer","phone":"919876543210","addressLine":"10 Demo Lane","landmark":"Sample Park","city":"Pune","state":"Maharashtra","pincode":"411001","label":"Home"}
```

5. POST /checkout/preview with `{"addressId":3}`, substituting the saved address ID. Expect the cart totals and deliveryAddress. There are no taxes or commissions. The minimum applies to the subtotal before delivery. HTTP 404 protects other customers' addresses.

6. POST /orders with header `Idempotency-Key: 9on9-demo-purchase-001`. Use a fresh UUID for each new purchase. A retry with the same key and input returns the saved order, even if the cart has changed. Changing the address, payment method or failure flag under the same key returns HTTP 409.

```json
{"addressId":3,"paymentMethod":"COD"}
```

Example confirmation excerpt

```json
{"data":{"id":12,"orderNumber":"9ON9-7FD36291AD0CE1","status":"PLACED","paymentMethod":"COD","paymentStatus":"PENDING","demo":true,"currency":"INR","subtotal":"398.00","deliveryFee":"35.00","total":"433.00"}}
```

COD becomes PAID on simulated delivery. ONLINE immediately simulates PAID. To demonstrate failure use `{"addressId":3,"paymentMethod":"ONLINE","simulateFailure":true}`. This saves a CANCELLED order with paymentStatus FAILED, preserves the cart and requires a fresh key to try again. Cancellation does not simulate refunds.

7. GET /orders/12 and /orders/12/status using the returned numeric ID. Check that GET /cart is empty after success. For progress use PATCH /demo/orders/12/status with the same customer bearer token and X-Demo-Key from the local .env. Send one body per step, starting with `{"status":"CONFIRMED"}`.

```text
PLACED -> CONFIRMED -> PREPARING -> READY_FOR_PICKUP -> OUT_FOR_DELIVERY -> DELIVERED
```

Progress events from this route have simulated set to true. The route requires NODE_ENV=development, APP_ENV other than production and a configured operator key. Leave DEMO_ORDER_KEY blank to disable it and restart the API after env changes. Neither production mode exposes this route. No automatic background progression occurs.

8. GET /orders to see history. For cancellation, place another order with a fresh key and call PATCH /orders/:id/cancel while PLACED or CONFIRMED. DELIVERED and CANCELLED are terminal. An address referenced by an order cannot be deleted under the existing foreign key. Editing it does not change the stored snapshot.

## Schema and verification

- 0003_catalog extends Service, Restaurant, MenuCategory and MenuItem, and adds RestaurantCuisine. Slugs and composite menu keys support repeatable seed runs.
- 0004_ordering enforces one cart per customer and one line per dish. Order stores a unique order number, per-user idempotency key, address JSON, demo method, totals and timestamp. OrderItem stores name, quantity, unit price and subtotal. OrderEvent records status, timestamp and simulation flag. Decimal money uses precision 12 and scale 2.
- The old database status Pending maps to PLACED through Prisma. The pre-existing Refunded enum value is retained for schema compatibility and is never issued by the demo.
- Run npm test, npm run test:e2e, npm run lint, npx tsc --noEmit and npm run build. Integration tests use a temporary PostgreSQL schema and namespaced authentication counters. Optional TEST_DATABASE_URL and TEST_REDIS_URI override the local test connections.

