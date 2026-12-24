CREATE TABLE "demo_workspaces" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "audit_events" ADD COLUMN "demo_workspace" uuid;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "demo_workspace" uuid;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "demo_workspace" uuid;--> statement-breakpoint
CREATE INDEX "demo_workspaces_expiry_idx" ON "demo_workspaces" USING btree ("expires_at");--> statement-breakpoint
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_demo_workspace_demo_workspaces_id_fk" FOREIGN KEY ("demo_workspace") REFERENCES "public"."demo_workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_demo_workspace_demo_workspaces_id_fk" FOREIGN KEY ("demo_workspace") REFERENCES "public"."demo_workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_demo_workspace_demo_workspaces_id_fk" FOREIGN KEY ("demo_workspace") REFERENCES "public"."demo_workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_workspace_created_idx" ON "audit_events" USING btree ("demo_workspace","created_at");--> statement-breakpoint
CREATE INDEX "tickets_workspace_updated_idx" ON "tickets" USING btree ("demo_workspace","updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "demo_workspace_role_idx" ON "users" USING btree ("demo_workspace","role");