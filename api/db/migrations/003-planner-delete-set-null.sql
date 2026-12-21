-- Deleting a planner keeps their bookings and just clears planner_id.
-- Only planner_id is cleared; client_id stays, since the booking still belongs to that client.
ALTER TABLE bookings DROP CONSTRAINT bookings_planner_id_client_id_fkey;

ALTER TABLE bookings
  ADD CONSTRAINT bookings_planner_id_client_id_fkey
  FOREIGN KEY (planner_id, client_id) REFERENCES planners (id, client_id)
  ON DELETE SET NULL (planner_id);
