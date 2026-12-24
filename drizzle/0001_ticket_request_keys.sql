ALTER TYPE "public"."ticket_status" ADD VALUE 'waiting_on_user' BEFORE 'resolved';--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "request_key" uuid;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "request_fingerprint" text;--> statement-breakpoint
CREATE UNIQUE INDEX "tickets_owner_request_idx" ON "tickets" USING btree ("owner_id","request_key");