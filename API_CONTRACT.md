# Ceyntics IMS — API Contract (Laravel)

The frontend talks to the backend through `src/api/*.ts`. Today those modules
return mocked data from `localStorage`. To switch to your Laravel + Sanctum
API, replace the body of each module with calls to `request(...)` from
`src/api/client.ts` and set:

```
VITE_API_BASE_URL=https://your-laravel-host/api
VITE_USE_MOCK=false
```

All endpoints expect `Authorization: Bearer <token>` (Sanctum personal
access token) except `POST /auth/login`. Responses are JSON.

## Auth

| Method | Path | Body | Response |
|---|---|---|---|
| POST | `/auth/login` | `{ email, password }` | `{ token, user }` |
| POST | `/auth/logout` | — | `204` |
| GET  | `/auth/me` | — | `User` |

## Users (Admin only)

| Method | Path | Body | Response |
|---|---|---|---|
| GET    | `/users` | — | `User[]` |
| POST   | `/users` | `{ name, email, password, role }` | `User` |
| PATCH  | `/users/:id` | `Partial<{ name, role, active }>` | `User` |

## Cupboards & Places

| Method | Path | Body | Response |
|---|---|---|---|
| GET    | `/cupboards` | — | `Cupboard[]` |
| GET    | `/cupboards/:id` | — | `Cupboard` |
| POST   | `/cupboards` | `{ name, location? }` | `Cupboard` |
| PATCH  | `/cupboards/:id` | `Partial<{ name, location }>` | `Cupboard` |
| DELETE | `/cupboards/:id` | — | `204` (409 if items inside) |
| GET    | `/cupboards/:id/places` | — | `Place[]` |
| GET    | `/places` | — | `Place[]` |
| POST   | `/places` | `{ cupboard_id, name, description? }` | `Place` |
| PATCH  | `/places/:id` | `Partial<{ name, description }>` | `Place` |
| DELETE | `/places/:id` | — | `204` (409 if items inside) |

## Items

| Method | Path | Body | Response |
|---|---|---|---|
| GET    | `/items` | — | `Item[]` |
| GET    | `/items/:id` | — | `Item` |
| POST   | `/items` | `multipart/form-data` of `ItemInput` (image as file) | `Item` |
| PATCH  | `/items/:id` | `Partial<ItemInput>` (multipart if image changed) | `Item` |
| DELETE | `/items/:id` | — | `204` (409 if active borrows) |

`ItemInput` = `{ name, code, quantity, serial_number?, description?, place_id, status, image? }`.
`code` must be globally unique. `status` ∈ `In-Store | Borrowed | Damaged | Missing`.

## Borrows

| Method | Path | Body | Response |
|---|---|---|---|
| GET    | `/borrows` | — | `Borrow[]` |
| GET    | `/items/:id/borrows` | — | `Borrow[]` |
| POST   | `/borrows` | `BorrowInput` | `Borrow` |
| POST   | `/borrows/:id/return` | `{ quantity }` | `Borrow` |

`BorrowInput` = `{ item_id, borrower_kind: "internal" \| "external", borrower_user_id?, borrower_name, borrower_contact?, quantity, borrow_date, expected_return_date }`.

Server must, in a transaction:
1. Reduce `item.quantity` by `borrow.quantity`.
2. If item quantity hits 0, set `item.status = "Borrowed"`.
3. On return, increment quantity, mark borrow Returned when fully back, restore item status to In-Store if it was Borrowed and now has stock.

## Audit log

| Method | Path | Response |
|---|---|---|
| GET | `/audit` | `AuditEntry[]` |

The Laravel side should write an `AuditEntry` for every mutation listed in
`AuditAction` (see `src/api/types.ts`) inside the same DB transaction as the
mutation, capturing `{ actor_user_id, actor_name, action, entity_type,
entity_id, before, after, created_at }`.

## Permission matrix

| Area | Admin | Staff |
|---|---|---|
| Items: view / create / edit / delete | ✓ | ✓ |
| Cupboards & Places: manage | ✓ | view only |
| Borrows: create / return | ✓ | ✓ |
| Users: manage | ✓ | — |
| Audit log | ✓ | — |

## Demo accounts (mock only — remove in production)

- `admin@ceyntics.local` / `Admin@123` (Admin)
- `staff@ceyntics.local` / `Staff@123` (Staff)

The very first Admin should be seeded server-side (Laravel seeder). Public
signup is disabled by design.
