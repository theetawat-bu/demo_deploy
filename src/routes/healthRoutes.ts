// src/routes/healthRoutes.ts
// Health check endpoint - ใช้ตรวจสอบว่า service ยังทำงานอยู่
// สำคัญมากใน Docker/Kubernetes เพื่อ liveness & readiness probe

import { Router, Request, Response } from "express";

const router = Router();

// GET /health - ตรวจสอบสถานะของ service
router.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "ok",
    service: "demo-docker-api",
    version: process.env.npm_package_version ?? "1.0.0",
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()), // จำนวนวินาทีที่ process ทำงาน
  });
});

export default router;
