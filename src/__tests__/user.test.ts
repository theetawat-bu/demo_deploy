// src/__tests__/user.test.ts
// Integration test สำหรับ User API endpoints

import request from "supertest";
import app from "../app";

describe("User API", () => {
  // ---- GET /api/users ----
  describe("GET /api/users", () => {
    it("should return all users", async () => {
      const res = await request(app).get("/api/users");
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.total).toBeGreaterThanOrEqual(0);
    });
  });

  // ---- GET /api/users/:id ----
  describe("GET /api/users/:id", () => {
    it("should return a user by id", async () => {
      const res = await request(app).get("/api/users/1");
      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(1);
    });

    it("should return 404 for non-existing user", async () => {
      const res = await request(app).get("/api/users/9999");
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  // ---- POST /api/users ----
  describe("POST /api/users", () => {
    it("should create a new user", async () => {
      const res = await request(app)
        .post("/api/users")
        .send({ name: "Charlie", email: "charlie@example.com" });
      expect(res.status).toBe(201);
      expect(res.body.data.name).toBe("Charlie");
      expect(res.body.data).toHaveProperty("id");
    });

    it("should return 400 if name or email is missing", async () => {
      const res = await request(app)
        .post("/api/users")
        .send({ name: "NoEmail" });
      expect(res.status).toBe(400);
    });
  });

  // ---- PUT /api/users/:id ----
  describe("PUT /api/users/:id", () => {
    it("should update a user", async () => {
      const res = await request(app)
        .put("/api/users/1")
        .send({ name: "Alice Updated" });
      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe("Alice Updated");
    });

    it("should return 404 for non-existing user", async () => {
      const res = await request(app).put("/api/users/9999").send({ name: "X" });
      expect(res.status).toBe(404);
    });
  });

  // ---- DELETE /api/users/:id ----
  describe("DELETE /api/users/:id", () => {
    it("should delete a user", async () => {
      const res = await request(app).delete("/api/users/2");
      expect(res.status).toBe(200);
      expect(res.body.message).toBe("User deleted");
    });

    it("should return 404 for non-existing user", async () => {
      const res = await request(app).delete("/api/users/9999");
      expect(res.status).toBe(404);
    });
  });
});
