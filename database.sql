CREATE EXTENSION IF NOT EXISTS postgis;
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  phone VARCHAR(10) UNIQUE NOT NULL,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE hospitals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  provider_type TEXT NOT NULL CHECK (provider_type IN ('hospital','clinic','diagnostic_centre','pharmacy','ambulance','homecare')),
  address TEXT NOT NULL, city TEXT NOT NULL, state TEXT NOT NULL, pincode VARCHAR(10),
  location GEOGRAPHY(POINT,4326) NOT NULL,
  phone TEXT, verified BOOLEAN NOT NULL DEFAULT false,
  verification_status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX hospitals_location_idx ON hospitals USING GIST(location);
CREATE INDEX hospitals_city_idx ON hospitals(city);
CREATE TABLE doctors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id UUID REFERENCES hospitals(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL, specialty TEXT NOT NULL, qualification TEXT,
  consultation_fee NUMERIC(10,2), experience_years INTEGER,
  active BOOLEAN NOT NULL DEFAULT true
);
CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID REFERENCES hospitals(id) ON DELETE CASCADE,
  service_type TEXT NOT NULL, name TEXT NOT NULL, description TEXT,
  price NUMERIC(10,2), active BOOLEAN NOT NULL DEFAULT true
);
CREATE TABLE availability_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id UUID REFERENCES doctors(id) ON DELETE CASCADE,
  slot_start TIMESTAMPTZ NOT NULL, slot_end TIMESTAMPTZ NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 1, booked_count INTEGER NOT NULL DEFAULT 0,
  CHECK (booked_count <= capacity)
);
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  provider_id UUID REFERENCES hospitals(id) NOT NULL,
  doctor_id UUID REFERENCES doctors(id),
  service_id UUID REFERENCES services(id),
  service_type TEXT NOT NULL,
  patient_name TEXT NOT NULL, patient_phone VARCHAR(10) NOT NULL,
  requested_at TIMESTAMPTZ NOT NULL,
  notes TEXT, status TEXT NOT NULL DEFAULT 'requested',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX bookings_provider_date_idx ON bookings(provider_id, requested_at);
