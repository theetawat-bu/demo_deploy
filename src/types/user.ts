// src/types/user.ts
// กำหนด Type ของ User เพื่อให้ TypeScript ตรวจสอบความถูกต้องของ data

export interface User {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

export interface CreateUserDto {
  name: string;
  email: string;
}

export interface UpdateUserDto {
  name?: string;
  email?: string;
}
