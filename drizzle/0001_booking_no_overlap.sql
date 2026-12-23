-- One provider can't have two active bookings at the same time. The database enforces it, whatever the code does.
-- '[)' means the end time is free again, so back-to-back bookings are fine. General bookings (no provider) are not covered.
CREATE EXTENSION IF NOT EXISTS btree_gist;--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_no_overlap" EXCLUDE USING gist (
	"provider_id" WITH =,
	tstzrange("starts_at", "ends_at", '[)') WITH &&
) WHERE ("provider_id" IS NOT NULL AND "status" = 'booked');
