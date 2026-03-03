// src/controllers/userController.ts
// Controller รับผิดชอบ business logic ของ User

import { Request, Response } from "express";
import { User, CreateUserDto, UpdateUserDto } from "../types/user";

// ใช้ in-memory array แทน database เพื่อความเรียบง่ายในการฝึก
let users: User[] = [
  {
    id: 1,
    name: "Alice",
    email: "alice@example.com",
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    name: "Bob",
    email: "bob@example.com",
    createdAt: new Date().toISOString(),
  },
];

let nextId = 3; // auto-increment counter

// GET /api/users - ดึง user ทั้งหมด
export const getAllUsers = (_req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    data: users,
    total: users.length,
  });
};

// GET /api/users/:id - ดึง user ตาม id
export const getUserById = (req: Request, res: Response): void => {
  const id = parseInt(req.params.id, 10);
  const user = users.find((u) => u.id === id);

  if (!user) {
    res
      .status(404)
      .json({ success: false, message: `User id ${id} not found` });
    return;
  }

  res.status(200).json({ success: true, data: user });
};

// POST /api/users - สร้าง user ใหม่
export const createUser = (req: Request, res: Response): void => {
  const body = req.body as CreateUserDto;

  if (!body.name || !body.email) {
    res
      .status(400)
      .json({ success: false, message: "name and email are required" });
    return;
  }

  const emailExists = users.some((u) => u.email === body.email);
  if (emailExists) {
    res.status(409).json({ success: false, message: "Email already exists" });
    return;
  }

  const newUser: User = {
    id: nextId++,
    name: body.name,
    email: body.email,
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  res.status(201).json({ success: true, data: newUser });
};

// PUT /api/users/:id - อัปเดต user
export const updateUser = (req: Request, res: Response): void => {
  const id = parseInt(req.params.id, 10);
  const body = req.body as UpdateUserDto;
  const index = users.findIndex((u) => u.id === id);

  if (index === -1) {
    res
      .status(404)
      .json({ success: false, message: `User id ${id} not found` });
    return;
  }

  users[index] = { ...users[index], ...body };
  res.status(200).json({ success: true, data: users[index] });
};

// DELETE /api/users/:id - ลบ user
export const deleteUser = (req: Request, res: Response): void => {
  const id = parseInt(req.params.id, 10);
  const index = users.findIndex((u) => u.id === id);

  if (index === -1) {
    res
      .status(404)
      .json({ success: false, message: `User id ${id} not found` });
    return;
  }

  const deleted = users.splice(index, 1)[0];
  res
    .status(200)
    .json({ success: true, data: deleted, message: "User deleted" });
};
