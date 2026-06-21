import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import { connectDB } from "./config/db.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { startScheduler } from "./jobs/scheduler.js";

import authRoutes from "./routes/auth.js";
import publicRoutes from "./routes/public.js";
import clientRoutes from "./routes/client.js";
import moderatorRoutes from "./routes/moderator.js";
import adminRoutes from "./routes/admin.js";
import superAdminRoutes from "./routes/superAdmin.js";
import healthRoutes from "./routes/health.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());
const CLIENT_URLS = [
  process.env.CLIENT_URL || "http://localhost:5173",
  "http://localhost:5174",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || CLIENT_URLS.includes(origin)) return callback(null, true);
      callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  }),
);
app.use(morgan("dev"));
app.use(express.json({ limit: "1mb" }));
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
  }),
);

app.get("/", (req, res) => {
  res.json({
    name: "AdFlow Pro API",
    version: "1.0.0",
    docs: "/api/health/db",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api", publicRoutes);
app.use("/api/client", clientRoutes);
app.use("/api/moderator", moderatorRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/super", superAdminRoutes);
app.use("/api/health", healthRoutes);

app.use(errorHandler);

await connectDB();
startScheduler();

app.listen(PORT, () => {
  console.log(`AdFlow Pro API running on http://localhost:${PORT}`);
});
