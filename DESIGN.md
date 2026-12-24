# Event Book: Design Decisions

1. **Every business rule is enforced in both places: zod checks each request body in the API, and SQL `CHECK` constraints, unique indexes and foreign keys guard the tables.**
   zod gives the user a clear 400 that names the bad field, while the database is the final safeguard that no code path, script or future endpoint can get around.

2. **Deleting a planner keeps their bookings and only clears the booking's planner (`ON DELETE SET NULL (planner_id)`), instead of blocking the delete.**
   A booking is a sale that belongs to the client, so losing the contact person shouldn't erase the sale or make it impossible to delete the planner.

3. **A planner whose `PUT` names a new `clientId` is refused with a 409 while they still have bookings, rather than moving the bookings with them or leaving the bookings behind.**
   The composite foreign key on `(planner_id, client_id)` guarantees a booking never names a planner who works for a different client, and the sales team should decide what happens to those bookings.

4. **The booking pipeline report (`GET /reports/booking-pipeline`) counts and totals bookings in SQL with `GROUP BY status`, then fills in any status with no bookings as zero in JavaScript.**
   Adding up rows is the database's job, but `GROUP BY` returns no row for a status that has no bookings, and the dashboard always needs all six cards.

5. **The Material tables sort and page in the browser, because each list loads all its rows in one request (195 bookings and 60 clients, under the API's limit of 200).**
   Sorting, paging and filtering are then instant with no extra requests; the known trade-off is that past 200 rows the lists would have to switch to server-side paging.

6. **The bookings list's status filter is a signal that comes from the URL (`?status=` becomes a component input), while the HTTP request stays an observable that is turned into a signal once with `toSignal`.**
   The URL is the single source of truth, so the dropdown, the back button and the dashboard links can never disagree, and the template reads plain values with no subscriptions to manage.
