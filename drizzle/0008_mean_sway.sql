CREATE INDEX "ai_calls_created_at" ON "ai_calls" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "feedback_created_at" ON "feedback" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "files_created_at" ON "files" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "problems_cat_created" ON "problems" USING btree ("cat","created_at");--> statement-breakpoint
CREATE INDEX "solutions_visual_created" ON "solutions" USING btree ("created_at") WHERE image_id is not null or model_id is not null;