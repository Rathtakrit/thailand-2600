CREATE INDEX "comments_solution_created" ON "comments" USING btree ("solution_id","created_at");--> statement-breakpoint
CREATE INDEX "likes_solution" ON "likes" USING btree ("solution_id");--> statement-breakpoint
CREATE INDEX "problems_created_at" ON "problems" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "problems_region_cat_created" ON "problems" USING btree ("region","cat","created_at");--> statement-breakpoint
CREATE INDEX "reviews_solution" ON "reviews" USING btree ("solution_id");--> statement-breakpoint
CREATE INDEX "solutions_problem_created" ON "solutions" USING btree ("problem_id","created_at");--> statement-breakpoint
CREATE INDEX "solutions_created_at" ON "solutions" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "solutions_image_id" ON "solutions" USING btree ("image_id");--> statement-breakpoint
CREATE INDEX "solutions_model_id" ON "solutions" USING btree ("model_id");--> statement-breakpoint
CREATE INDEX "votes_problem" ON "votes" USING btree ("problem_id");