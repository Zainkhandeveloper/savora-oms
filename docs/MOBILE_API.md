# Mobile API Contract (`/api/v1`)

Base URL: `https://<your-host>/api/v1`

Auth: send Supabase access token as:

```
Authorization: Bearer <access_token>
```

Web browsers may rely on Supabase SSR cookies instead.

## Response envelope

```json
{
  "data": {},
  "error": null,
  "meta": {}
}
```

On failure: `data` is `null`, `error` is a string, HTTP status is non-2xx.

## Auth

| Method | Path | Body | Notes |
|--------|------|------|-------|
| POST | `/auth/login` | `{ email, password }` | Returns `user`, `accessToken`, `refreshToken` |
| POST | `/auth/signup` | `{ firstName, lastName, email, phone?, password, confirmPassword }` | Customer role |
| POST | `/auth/logout` | — | Clears session cookie |
| GET | `/auth/me` | — | Current user + accessToken |
| POST | `/auth/forgot-password` | `{ email }` | Sends Supabase recovery email |
| POST | `/auth/reset-password` | `{ password, confirmPassword }` | Requires recovery session |

## Menu

| Method | Path | Notes |
|--------|------|-------|
| GET | `/menu?categories=1&featured=1&search=` | Public |
| GET | `/menu/:id` | Public |
| POST | `/menu` | Manager+ |
| PATCH | `/menu/:id` | Manager+ |
| DELETE | `/menu/:id` | Manager+ |

## Image upload (Supabase Storage)

Upload an image file; response includes a **public URL** to store on `menu_items.image` (or categories).

| Method | Path | Auth | Body |
|--------|------|------|------|
| POST | `/upload` | Manager+ Bearer token | `multipart/form-data`: `file` (required), `folder` optional (`menu` \| `categories` \| `misc`) |

**Limits:** JPEG / PNG / WebP / GIF, max **5 MB**. Bucket: `menu-images` (public).

### Example (RN / fetch)

```ts
const form = new FormData();
form.append('file', {
  uri: imageUri,
  name: 'dish.jpg',
  type: 'image/jpeg',
} as any);
form.append('folder', 'menu');

const res = await fetch(`${BASE}/api/v1/upload`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${accessToken}` },
  body: form,
});
const json = await res.json();
// json.data.url  → save on menu item
```

Envelope success:

```json
{
  "data": {
    "path": "menu/<uuid>.jpg",
    "url": "https://<project>.supabase.co/storage/v1/object/public/menu-images/menu/<uuid>.jpg",
    "contentType": "image/jpeg",
    "size": 123456
  },
  "error": null,
  "meta": {}
}
```

Web admin can also use `POST /api/upload` (cookie session, same form fields, flat `{ url, path }` response).

## Orders & checkout

| Method | Path | Notes |
|--------|------|-------|
| GET | `/orders` | Customer: own; Staff: all. `?status=pending,preparing` |
| POST | `/orders` | Checkout payload (see schema) |
| GET | `/orders/:id` | Owner or staff |
| PATCH | `/orders/:id` | Staff: `{ status, note? }` |
| POST | `/checkout` | `action: create-payment-intent \| quote \|` full checkout |

### Checkout body (place order)

```json
{
  "type": "dine-in|takeaway|delivery",
  "customerName": "Alex Johnson",
  "customerEmail": "customer@demo.com",
  "customerPhone": "+15550101",
  "items": [{ "menuItemId": "...", "quantity": 1, "sizeId": null, "addonIds": [] }],
  "tableNumber": "5",
  "addressId": "...",
  "notes": "",
  "couponCode": "WELCOME20",
  "paymentMethod": "card|cash|cod",
  "stripePaymentIntentId": "pi_..."
}
```

## Customer

| Method | Path | Notes |
|--------|------|-------|
| GET | `/customer?resource=profile\|addresses\|favorites\|orders` | Auth required |
| POST | `/customer` | `{ action: "address" \| "favorite", ... }` |
| PATCH | `/customer` | Profile fields |
| DELETE | `/customer?addressId=` | Delete address |

## Staff / admin

| Method | Path | Notes |
|--------|------|-------|
| GET/POST/PATCH/DELETE | `/inventory` | Staff read / manager manage |
| GET/POST/PATCH/DELETE | `/users` | Admin+ |
| GET/POST/PATCH/DELETE | `/meta?resource=settings\|coupons\|analytics\|tables` | See route |

## Roles

`superadmin` | `admin` | `manager` | `waiter` | `kitchen` | `customer`

## Demo accounts

Password for all: `Demo1234!`

- `superadmin@demo.com`
- `admin@demo.com`
- `manager@demo.com`
- `waiter@demo.com`
- `kitchen@demo.com`
- `customer@demo.com`

## Realtime (optional for RN)

Subscribe to Supabase Realtime on `public.orders` and `public.restaurant_tables` using the same project credentials.
