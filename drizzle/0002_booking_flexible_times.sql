-- Times are rough: bookings may overlap now, so the no-overlap rule from 0001 goes. Two at the very same time still can't.
ALTER TABLE "booking" DROP CONSTRAINT "booking_no_overlap";--> statement-breakpoint
CREATE UNIQUE INDEX "booking_provider_time_uq" ON "booking" USING btree ("provider_id","starts_at") WHERE "booking"."status" = 'booked';