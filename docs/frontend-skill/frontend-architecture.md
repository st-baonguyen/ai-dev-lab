## Folder Structure

The project is organized into 3 top-level folders, each with a clear responsibility and no overlap:

```
src/
├── core/        ← logic, state, config - not dependent on any specific page
├── pages/       ← entry point for each route/screen
└── shared/      ← UI components, hooks, utils shared across the whole app
```

### `core/` - Application Core

This is where all the application logic lives. No JSX rendering here - only data, state, config, and business rules.

```
core/
├── services/    ← HTTP calls + business logic + use cases
├── store/       ← global state (Zustand, Redux, or equivalent)
├── contexts/    ← React Context for cross-cutting concerns (auth, theme, locale)
├── router/      ← route definitions, route guards
├── layouts/     ← layout components (AppLayout, AuthLayout...)
└── constants/   ← app-wide constants, enums, config values
```

`core/services/` is the most important layer - explained in detail in the [Service File Structure](../articles/tong-quan-kien-truc-frontend#cau-truc-mot-service-file) section below.

### `pages/` - Entry Points

Each page is the entry point of a route. The page contains the root component of that screen - it receives data from a hook, composes components together, and contains no business logic.

```
pages/
├── users/
│   └── UserPage.tsx
└── bookings/
    └── BookingPage.tsx
```

Page components should be thin - if a page file contains a large number of lines, that's a sign logic is being placed in the wrong spot.

### `shared/` - Shared Resources

Things that don't belong to a specific page or domain - usable in many places without needing to know the context.

```
shared/
├── components/  ← UI primitives: Button, Modal, Input, Table...
├── hooks/       ← reusable stateful logic not tied to a domain
├── utils/       ← pure utility functions (format, parse, calculate)
├── types/       ← TypeScript interfaces and domain types
└── validators/  ← shared validation schemas (Zod, Yup...)
```

---

## Layer Structure and Mapping to Folders

The Clean Architecture layers map to the folder structure as follows:
![image](/files/2026/06/16/1781605479407-2058c17370f85989.webp){max-width=800px}

Dependency flow goes in a single direction:

```
pages/  →  shared/hooks  →  core/services  →  core/services/api.service
       ↘                 ↘
        shared/components  shared/utils / shared/types
```

---

## Role of Each Layer

### `pages/` - Render and Compose

The page receives data from a hook, passes it down to components, and does nothing else. If a page needs to display a booking list, it calls `useBookingList()` then passes the result to `<BookingTable />`. Filtering, sorting, validation logic — none of that lives here.

```tsx
// pages/bookings/BookingPage.tsx
function BookingPage() {
  const { bookings, isLoading } = useBookingList(); // from shared/hooks

  if (isLoading) return <PageSpinner />;
  return <BookingTable bookings={bookings} />; // from shared/components
}
```

### `shared/hooks/` - Stateful Logic

A hook is the bridge between the React lifecycle and the service layer. The hook decides _when_ to call the service (on mount, on dependency change, on user action) - but not what the service does internally.

```ts
// shared/hooks/useBookingList.ts
function useBookingList() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getBookingsForUser(user) // calls a use case from core/services
      .then(setBookings)
      .finally(() => setIsLoading(false));
  }, [user.id]);

  return { bookings, isLoading };
}
```

### `shared/components/` - UI Primitives

Components receive data via props and render JSX. They don't know where the data comes from. Components in `shared/components/` are generic - not tied to any specific domain like booking, user, or building.

### `core/services/` - Business + Data Layer

Where all business logic and data fetching live. Completely framework-free. Organized into 3 fixed parts (see the next section).

### `core/store/` - Global State

Contains state that needs to be shared across multiple pages or can't be passed via props (auth state, notification queue, cart...). The store contains no business logic - logic still lives in the service, the store just stores the result.

### `core/contexts/` - Cross-cutting Concerns

React Context for things that need to be injected deep into the component tree without prop drilling: theme, locale, current auth user. Different from the store in that Context usually comes with a Provider pattern and fits things that rarely change.

---

## Service File Structure

Each `*.service.ts` in `core/services/` (except `api.service.ts`) consists of **3 parts in a fixed order**. This order isn't arbitrary: read top to bottom = from "close to infrastructure" to "close to business."

```ts
// core/services/booking.service.ts

import api from "./api.service";
import { isAdmin } from "./user.service";
import type {
  Booking,
  BookingRaw,
  User,
  CreateBookingPayload,
} from "@/shared/types";

// ─────────────────────────────────────────────────────────────────────
// PART 1 - HTTP CALLS
//
// - Call the API, receive raw response
// - Map raw response → domain type
// - Not exported (called from outside via Use Cases in Part 3)
// - Contains no business logic
// ─────────────────────────────────────────────────────────────────────

function toBooking(raw: BookingRaw): Booking {
  return {
    id: raw.id,
    roomId: raw.room_id,
    userId: raw.user_id,
    status: raw.status,
    startTime: new Date(raw.start_time),
    endTime: new Date(raw.end_time),
  };
}

async function fetchBookings(): Promise<Booking[]> {
  const res = await api.get("/bookings");
  return res.data.map(toBooking);
}

async function fetchBookingById(id: string): Promise<Booking> {
  const res = await api.get(`/bookings/${id}`);
  return toBooking(res.data);
}

async function createBookingRequest(
  payload: CreateBookingPayload,
): Promise<Booking> {
  const res = await api.post("/bookings", payload);
  return toBooking(res.data);
}

async function cancelBookingRequest(id: string): Promise<Booking> {
  const res = await api.patch(`/bookings/${id}/cancel`);
  return toBooking(res.data);
}

// ─────────────────────────────────────────────────────────────────────
// PART 2 - BUSINESS LOGIC
//
// - Pure functions: same input always yields same output
// - No importing api, no importing React
// - Exported so they can be tested individually
// - Each function = one clear business rule
// ─────────────────────────────────────────────────────────────────────

export function filterBookingsByUser(
  bookings: Booking[],
  user: User,
): Booking[] {
  // Rule: admin sees all bookings; regular user only sees their own bookings
  if (isAdmin(user)) return bookings;
  return bookings.filter((b) => b.userId === user.id);
}

export function canCancelBooking(booking: Booking, user: User): boolean {
  // Rule: can only cancel your own booking (or admin)
  // A booking that's already cancelled or already past can no longer be cancelled
  if (booking.status === "cancelled") return false;
  if (booking.endTime < new Date()) return false;
  return booking.userId === user.id || isAdmin(user);
}

export function isUpcoming(booking: Booking): boolean {
  return booking.startTime > new Date();
}

export function hasConflict(
  newBooking: CreateBookingPayload,
  existing: Booking[],
): boolean {
  // Rule: cannot book a room for a time slot that overlaps an existing booking for the same room
  return existing.some(
    (b) =>
      b.roomId === newBooking.roomId &&
      b.status !== "cancelled" &&
      newBooking.startTime < b.endTime &&
      newBooking.endTime > b.startTime,
  );
}

// ─────────────────────────────────────────────────────────────────────
// PART 3 - USE CASES
//
// - Orchestrate HTTP calls + business logic into a complete flow
// - Exported because Hooks call them directly
// - Each use case = one specific user task
// - Throw an Error with a clear message when a business rule is violated
// ─────────────────────────────────────────────────────────────────────

export async function getBookingsForUser(user: User): Promise<Booking[]> {
  const all = await fetchBookings();
  return filterBookingsByUser(all, user);
}

export async function cancelBooking(
  bookingId: string,
  currentUser: User,
): Promise<Booking> {
  const booking = await fetchBookingById(bookingId);

  if (!canCancelBooking(booking, currentUser)) {
    throw new Error(
      "This booking cannot be cancelled — it has already ended, is already cancelled, or you do not have permission.",
    );
  }

  return cancelBookingRequest(bookingId);
}

export async function createBooking(
  payload: CreateBookingPayload,
  currentUser: User,
): Promise<Booking> {
  // Validate input before calling the API
  if (payload.startTime >= payload.endTime) {
    throw new Error("Start time must be before end time.");
  }

  // Check for conflicts with existing bookings
  const existing = await fetchBookings();
  if (hasConflict(payload, existing)) {
    throw new Error("The room is already booked during this time slot.");
  }

  return createBookingRequest({ ...payload, userId: currentUser.id });
}
```

Why the 3 parts matter: when debugging, you immediately know which part to read. API returning wrong data? Part 1. Filter logic wrong? Part 2. Flow out of order? Part 3.

---

## Data Flow - Tracing a Feature End-to-End

Example: **"User opens the Bookings page, sees their own list of bookings"**

```
[1] pages/bookings/BookingPage.tsx mounts
         ↓
[2] shared/hooks/useBookingList.ts kicks off
         ↓
[3] core/services/booking.service.ts — getBookingsForUser() (Use Case)
         ↓
[4] core/services/booking.service.ts — fetchBookings() (HTTP Call)
         ↓
[5] core/services/booking.service.ts — filterBookingsByUser() (Business Logic)
         ↓
[6] Hook receives result → sets state
         ↓
[7] BookingPage re-renders → passes data down to shared/components/BookingTable
```

Each step only knows exactly what it needs to know:

- `BookingPage` doesn't know a permission rule exists.
- `useBookingList` doesn't know what the API endpoint is.
- `filterBookingsByUser` doesn't know what React or axios is.
- `fetchBookings` doesn't know who will use the data it returns.

---

## Dependency Rules

```
✅ pages/          →  shared/hooks
✅ pages/          →  shared/components
✅ shared/hooks    →  core/services
✅ shared/hooks    →  shared/utils
✅ core/services   →  core/services/api.service
✅ core/services   →  shared/utils
✅ core/services   →  shared/types
✅ core/services   →  core/constants

❌ core/services   →  React  (useState, useEffect, useRouter...)
❌ core/services   →  axios  directly (must go through api.service)
❌ shared/hooks    →  core/services/api.service  directly (must go through a service)
❌ shared/utils    →  core/services  (utils is a leaf node)
❌ pages/          →  core/services  directly (must go through shared/hooks)
```

### Why does each of these rules exist?

**`core/services` must not import React** - A service runs independently of the React environment. Violating this rule means the service can't be tested in Node.js and ties business logic tightly to a specific framework.

**`core/services` must not import axios directly** - `api.service.ts` is the only place that configures the auth header, base URL, and error interceptor. Importing axios directly elsewhere means bypassing all that configuration.

**`shared/hooks` must not call `api.service` directly** - A hook skipping the service means business logic and HTTP calls get mixed into the hook. When another hook needs the same logic, it has to be copied or gets missed.

**`pages/` must not call `core/services` directly** - A page skipping the hook means there's no centralized place to manage loading/error state. Each page handles it separately, inconsistently.

**`shared/utils` must not import `core/services`** - Utils must be a leaf node, with no upward dependency. Violating this rule creates a circular dependency and makes utils no longer portable.

---

## Quick Reference Table

| What does this code do?                        | Where does it go          |
| ---------------------------------------------- | ------------------------- |
| Entry point for a route/screen                 | `pages/<feature>/`        |
| Render JSX, UI primitives                      | `shared/components/`      |
| React state + lifecycle, reused in many places | `shared/hooks/`           |
| Call API, map raw response → domain type       | `core/services/` — Part 1 |
| Business rule, permission condition            | `core/services/` — Part 2 |
| Combine HTTP + rule into one flow              | `core/services/` — Part 3 |
| Global state (auth, notification...)           | `core/store/`             |
| Cross-cutting React Context                    | `core/contexts/`          |
| Route definitions, route guards                | `core/router/`            |
| Pure utility (format, parse, calculate)        | `shared/utils/`           |
| Validation schema (Zod, Yup...)                | `shared/validators/`      |
| TypeScript interface, domain type              | `shared/types/`           |
| App-wide constants, enums                      | `core/constants/`         |

---

## References

Related documents:

- [Clean Architecture In Frontend](../articles/clean-architecture-in-frontend)
- Frontend Code Placement Guide
  </content>
