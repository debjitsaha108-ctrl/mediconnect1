# MediConnect – Full-stack web MVP

A responsive healthcare discovery and booking-request web application built with Node.js (no runtime dependencies), vanilla HTML/CSS/JavaScript, and a JSON development datastore. A PostgreSQL + PostGIS production schema is included.

## Included in this release

- Responsive patient-facing web interface
- Six service categories: doctor appointments, hospitals, diagnostics, pharmacy requests, ambulance requests and home healthcare
- Search by provider name, specialty, city or PIN code
- Browser GPS permission and distance-based sorting/filtering
- Booking request form with basic validation and persistent storage
- Lookup of booking requests by mobile number
- REST endpoints for health, services, provider search and bookings
- PostgreSQL/PostGIS schema for a production database

## Important data and safety notes

The bundled directory contains **illustrative demo providers only**. They are not real or verified hospitals, doctors, pharmacies or diagnostic centres. The sample records are not a comprehensive Ahmedabad or India directory. Do not use demo listings to seek medical care.

A complete live directory requires verified provider onboarding, licensed/authorized data sources, periodic validation of addresses and services, and provider-managed appointment availability. The booking API records a request; it does not confirm a real appointment. Payments, OTP authentication, emergency dispatch and clinical advice are not implemented. Do not enter real patient health information into this demo.

## Requirements

- Node.js 18 or later
- Any modern browser

## Run locally

```bash
npm start
```

Then open http://localhost:3000.

No `npm install` is required for this demo because the server uses Node.js built-in modules only.

## API

- `GET /api/health` – API status
- `GET /api/services` – supported service categories
- `GET /api/hospitals?q=&city=&service=&specialty=&lat=&lng=&radius=` – search providers
- `POST /api/bookings` – create a booking request
- `GET /api/bookings?phone=10digitnumber` – retrieve requests by phone

Example booking payload:

```json
{
  "patientName": "Demo Patient",
  "phone": "9876543210",
  "service": "doctor",
  "providerId": "ahm-001",
  "date": "2026-12-15",
  "time": "10:00 AM",
  "notes": "General consultation"
}
```

## Production database

`database.sql` defines the initial PostgreSQL/PostGIS schema for users, hospitals, doctors, services, availability slots and bookings. Before launch:
1. Replace the JSON datastore with PostgreSQL queries and migrations.
2. Use PostGIS `ST_DWithin` and `ST_Distance` for indexed radius search.
3. Add authentication, role-based access for patients/providers/admins, audit logging and rate limiting.
4. Add provider verification and an admin workflow before public listings appear.
5. Integrate an appointment inventory/locking system to prevent double booking.
6. Integrate payment provider only after server-side payment verification.
7. Add consent, data minimization, retention/deletion controls, encryption and applicable Indian privacy/health-data compliance review.
8. Deploy behind HTTPS with secrets managed in environment variables.

## Suggested next milestone

Build the provider/admin portal, verified Ahmedabad provider onboarding, PostgreSQL integration, doctor schedules and transactional slot booking. Then add city-by-city provider coverage and operational support before expanding nationally.
