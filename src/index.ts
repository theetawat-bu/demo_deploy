// src/index.ts
// Entry point ของ application - จุดเริ่มต้นจริงๆ ของ server

import app from "./app";

// อ่าน PORT จาก environment variable ถ้าไม่มีใช้ 3000
// เหตุผล: ใน Docker เราสามารถกำหนด PORT ได้ผ่าน -e PORT=8080
const PORT = parseInt(process.env.PORT ?? "3000", 10);

const server = app.listen(PORT, () => {
  console.log(`[server] Running on http://localhost:${PORT}`);
  console.log(`[server] Environment: ${process.env.NODE_ENV ?? "development"}`);
});

// Graceful shutdown - จัดการเมื่อ Docker ส่ง SIGTERM/SIGINT signal (docker stop)
// ถ้าไม่ทำ: container จะรอ 10 วินาทีแล้ว force kill ซึ่งอาจทำให้ request ค้างอยู่
process.on("SIGTERM", () => {
  console.log("[server] SIGTERM received. Shutting down gracefully...");
  server.close(() => {
    console.log("[server] Closed out remaining connections.");
    process.exit(0);
  });
});

process.on("SIGINT", () => {
  console.log("[server] SIGINT received. Shutting down gracefully...");
  server.close(() => {
    process.exit(0);
  });
});

export default server;
