import { serve } from "@hono/node-server";
import { app, feedbackBodyLimit } from "./app";
import { PORT } from "./src/config";
import { ensureFeedbackSchema, handleFeedbackList, handleFeedbackUpdate } from "./src/routes/feedback";

// Local only: submissions contain visitor details, and these routes have no login.
app.get("/api/feedback", (c) => handleFeedbackList(c));
app.patch("/api/feedback/:feedbackId", feedbackBodyLimit, (c) => handleFeedbackUpdate(c, c.req.param("feedbackId")));

await ensureFeedbackSchema();

serve({ fetch: app.fetch, port: PORT }, (info) => {
  console.log(`API running on http://localhost:${info.port}`);
});
