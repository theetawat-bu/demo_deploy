// jest.config.js
// Jest configuration สำหรับ TypeScript

/** @type {import('jest').Config} */
module.exports = {
  preset: "ts-jest", // ใช้ ts-jest แปลง TypeScript ก่อน run test
  testEnvironment: "node", // run ใน Node.js environment (ไม่ใช่ browser)
  roots: ["<rootDir>/src"], // หา test files ใน src/ folder
  testMatch: ["**/__tests__/**/*.test.ts"], // pattern ของ test files
  collectCoverageFrom: [
    "src/**/*.ts",
    "!src/**/*.d.ts",
    "!src/index.ts", // ไม่นับ index.ts ใน coverage เพราะเป็นแค่ startup
  ],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70,
    },
  },
};
