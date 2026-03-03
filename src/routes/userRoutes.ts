// src/routes/userRoutes.ts
// กำหนด URL paths ทั้งหมดที่เกี่ยวกับ User resource

import { Router } from "express";
import {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
} from "../controllers/userController";

const router = Router();

// RESTful routes ตามมาตรฐาน REST API
router.get("/", getAllUsers); // GET    /api/users
router.get("/:id", getUserById); // GET    /api/users/:id
router.post("/", createUser); // POST   /api/users
router.put("/:id", updateUser); // PUT    /api/users/:id
router.delete("/:id", deleteUser); // DELETE /api/users/:id

export default router;
