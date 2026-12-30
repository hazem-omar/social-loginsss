import express from "express";
import cors from "cors";
import authRoutes from "./modules/auth/auth.routes.js";
import passport from "./config/passport.config.js";
import userRoutes from "./modules/users/user.routes.js";
import followRoutes from "./modules/follows/follow.routes.js";
import {
  errorHandler,
  notFoundHandler,
} from "./middlewares/error.middleware.js";
import { sendSuccess } from "./utils/response.util.js";
import { AVATAR_DIR, AVATAR_URL_PREFIX } from "./config/upload.config.js";

const app = express();

// Global Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(passport.initialize());

// Health Check Route
app.get("/", (_req, res) => {
  sendSuccess(res, 200, "Social App API is running");
});

// Static files: uploaded avatars are public
app.use(AVATAR_URL_PREFIX, express.static(AVATAR_DIR));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/follows", followRoutes);

// Fallbacks: must be registered after all routes
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
