CREATE SEQUENCE client_number_seq START 1101;

CREATE TABLE clients (
  id                    text PRIMARY KEY DEFAULT 'CLT-' || nextval('client_number_seq'),
  name                  text NOT NULL CHECK(name = trim(name) AND length(name) BETWEEN 1 AND 120),
  industry              text CHECK (industry IN ('Technology', 'Pharmaceuticals', 'Financial Services',
                                                'Professional Associations', 'Automotive', 'Insurance',
                                                'Education', 'Retail')),
  type                  text NOT NULL DEFAULT 'Prospect' CHECK (type IN ('Repeat Client', 'Prospect', 'Agency')),
  website               text CHECK(length(website) <= 200),
  phone                 text CHECK(phone ~ '^[0-9]{3}-[0-9]{3}-[0-9]{4}$'),
  annual_event_budget   integer CHECK (annual_event_budget >= 0),
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX clients_name_lower_idx ON clients (lower(name));




CREATE SEQUENCE planner_number_seq START 2301;

CREATE TABLE planners (
  id                    text PRIMARY KEY DEFAULT 'PLN-' || nextval('planner_number_seq'),
  client_id             text NOT NULL REFERENCES clients (id),
  first_name            text NOT NULL CHECK(first_name = trim(first_name) AND length(first_name) BETWEEN 1 AND 60),
  last_name             text NOT NULL CHECK(last_name = trim(last_name) AND length(last_name) BETWEEN 1 AND 60),
  email                 text UNIQUE CHECK (email = lower(trim(email)) AND email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone                 text CHECK(phone ~ '^[0-9]{3}-[0-9]{3}-[0-9]{4}$'),
  title                 text CHECK(length(title) <= 100),
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, client_id)
);




CREATE SEQUENCE booking_number_seq START 3301;

CREATE TABLE bookings (
  id                    text PRIMARY KEY DEFAULT 'BKG-' || nextval('booking_number_seq'),
  client_id             text NOT NULL REFERENCES clients (id),
  planner_id            text,
  name                  text NOT NULL CHECK(name = trim(name) AND length(name) BETWEEN 1 AND 120),
  status                text NOT NULL CHECK(status IN ('Inquiry', 'Tentative Hold', 'Contract Sent', 'Deposit Received', 'Completed', 
                                                        'Cancelled')),
  contract_value        numeric NOT NULL CHECK(contract_value >= 0 AND contract_value = round(contract_value,2)),
  event_date            date NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (planner_id, client_id) REFERENCES planners(id, client_id),
  CHECK (status <> 'Completed' OR contract_value > 0)
);