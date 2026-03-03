// src/app.ts
// แยก Express app ออกจาก server startup
// เหตุผล: ทำให้ test ง่ายกว่า เพราะ import app มาใช้ได้โดยไม่ต้อง start server จริง

import express, { Application, Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import healthRoutes from "./routes/healthRoutes";
import userRoutes from "./routes/userRoutes";

const app: Application = express();

// ---- Middleware ----

// helmet() เพิ่ม HTTP security headers อัตโนมัติ เช่น X-Frame-Options, X-XSS-Protection
app.use(helmet());

// cors() อนุญาต cross-origin requests (จำเป็นถ้า frontend อยู่คนละ domain/port)
app.use(cors());

// morgan('combined') log ทุก HTTP request ในรูปแบบ Apache combined log
// ช่วย debug และ monitoring ใน production
app.use(morgan("combined"));

// express.json() parse request body ที่เป็น JSON
app.use(express.json());

// ---- Routes ----
app.use("/health", healthRoutes); // Health check endpoint
app.use("/api/users", userRoutes); // User resource endpoints

// Root route - บอก API เป็นตัวอะไร
app.get("/", (_req: Request, res: Response) => {
  res.json({
    message: "Demo Docker API",
    docs: "/health for health check, /api/users for users",
  });
});

// 404 handler - ถ้าไม่มี route ตรงกัน
app.use((_req: Request, res: Response) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

// Global error handler - จับ error ที่ไม่คาดคิด
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: "Internal server error" });
});

export default app;
