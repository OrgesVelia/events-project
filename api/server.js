import { createApp } from './app.js';
import { checkConnection } from './lib/db.js';
import { PgClientStore } from './lib/pg-client-store.js';
import { PgPlannerStore } from './lib/pg-planner-store.js';
import { PgBookingStore } from './lib/pg-booking-store.js';

// REMEMBER: check the connection before listen, so a bad DATABASE_URL stops the start.
await checkConnection();

// Engagements change rarely, so load them once, exactly as Week 01 loaded the JSON.
const clientStore = new PgClientStore();
const plannerStore = new PgPlannerStore();
const bookingStore = new PgBookingStore();

const app = createApp({ clientStore, plannerStore, bookingStore, reportStore: bookingStore });

// Environment variables are always strings, so convert with Number().
const port = process.env.PORT ?? 3000;
app.listen(port, () => console.log(`API listening on http://localhost:${port}`));