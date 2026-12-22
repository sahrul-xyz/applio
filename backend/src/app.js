import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { toNodeHandler } from "better-auth/node";
import { env } from "./config/environment.js";
import { auth } from "./config/auth.js";
import routes from "./routes/index.js";
import * as authController from "./controllers/auth.controller.js";
import { authenticate } from "./middlewares/auth.middleware.js";
import { notFoundHandler, errorHandler } from "./middlewares/error.middleware.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(cookieParser());

app.get("/api/v1/auth/me", authenticate, authController.me);
app.all("/api/v1/auth/*splat", toNodeHandler(auth));

app.use(express.json());

app.use("/api/v1", routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
