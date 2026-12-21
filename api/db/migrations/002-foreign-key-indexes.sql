CREATE INDEX planner_client_id_idx on planners (client_id);
CREATE INDEX booking_client_id_idx on bookings (client_id);
CREATE INDEX booking_planner_id_idx on bookings (planner_id);