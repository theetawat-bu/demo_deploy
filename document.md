# คู่มือ: TypeScript REST API + Docker + CI/CD

> เอกสารนี้อธิบายทุกไฟล์ ทุกบรรทัด พร้อมเหตุผล เหมาะสำหรับการเรียนรู้ CI/CD, Docker, และ TypeScript

---

## สารบัญ

1. [โครงสร้างโปรเจค](#1-โครงสร้างโปรเจค)
2. [package.json — การจัดการ dependencies](#2-packagejson)
3. [tsconfig.json — TypeScript configuration](#3-tsconfigjson)
4. [Source Code (src/)](#4-source-code)
   - [src/types/user.ts](#41-srctypesusercts)
   - [src/controllers/userController.ts](#42-srccontrollersusercontrollerts)
   - [src/routes/healthRoutes.ts](#43-srcrouteshealthroutests)
   - [src/routes/userRoutes.ts](#44-srcroutesuserroutests)
   - [src/app.ts](#45-srcappts)
   - [src/index.ts](#46-srcindexts)
5. [Tests](#5-tests)
6. [Dockerfile](#6-dockerfile)
7. [docker-compose.yml](#7-docker-composeyml)
8. [GitHub Actions CI/CD](#8-github-actions-cicd)
9. [GitLab CI/CD](#9-gitlab-cicd)
10. [วิธีใช้งาน Step-by-Step](#10-วิธีใช้งาน-step-by-step)
11. [แนวคิด CI/CD](#11-แนวคิด-cicd)

---

## 1. โครงสร้างโปรเจค

```
demo_docker/
├── src/
│   ├── __tests__/
│   │   ├── health.test.ts     ← test health endpoint
│   │   └── user.test.ts       ← test user endpoints
│   ├── controllers/
│   │   └── userController.ts  ← business logic
│   ├── routes/
│   │   ├── healthRoutes.ts    ← /health route
│   │   └── userRoutes.ts      ← /api/users routes
│   ├── types/
│   │   └── user.ts            ← TypeScript interfaces
│   ├── app.ts                 ← Express app setup
│   └── index.ts               ← server entry point
├── .github/
│   └── workflows/
│       └── ci-cd.yml          ← GitHub Actions pipeline
├── .dockerignore              ← files ที่ Docker ไม่ต้อง copy
├── .eslintrc.json             ← ESLint rules
├── .gitignore
├── .gitlab-ci.yml             ← GitLab CI/CD pipeline
├── docker-compose.yml         ← multi-container orchestration
├── Dockerfile                 ← recipe สำหรับสร้าง image
├── jest.config.js             ← Jest test configuration
├── package.json
└── tsconfig.json
```

**ทำไมต้องแยก controller / routes / types?**

- **Separation of Concerns**: แต่ละไฟล์มีหน้าที่เดียว
- **Testability**: test controller แยกจาก route ได้
- **Scalability**: เพิ่ม feature ใหม่โดยไม่แตะไฟล์เดิม

---

## 2. package.json

```json
{
  "scripts": {
    "build": "tsc",
```

- `tsc` = TypeScript Compiler แปลง `.ts` → `.js` ลงใน `dist/`
- ใช้ settings จาก `tsconfig.json`

```json
    "start": "node dist/index.js",
```

- รัน compiled JavaScript ใน production
- **ไม่ใช้** `ts-node` ใน production เพราะช้ากว่า (ต้อง compile on-the-fly)

```json
    "dev": "ts-node-dev --respawn --transpile-only src/index.ts",
```

- `ts-node-dev`: รัน TypeScript โดยตรงใน development
- `--respawn`: restart server อัตโนมัติเมื่อไฟล์เปลี่ยน (เหมือน nodemon)
- `--transpile-only`: ข้ามขั้นตอน type check เพื่อให้ restart เร็วขึ้น

```json
    "test": "jest --coverage"
```

- รัน Jest tests และสร้าง coverage report ใน `coverage/` folder

**dependencies vs devDependencies:**

- `dependencies`: packages ที่ต้องใช้ใน production (express, cors, helmet, morgan)
- `devDependencies`: packages ที่ใช้แค่ตอน develop/test/build (typescript, jest, eslint)
- ใน Docker production image จะ `npm ci --only=production` เพื่อไม่ติดตั้ง devDependencies → image เล็กลง

---

## 3. tsconfig.json

```json
"target": "ES2020"
```

- compile TypeScript เป็น JavaScript มาตรฐาน ES2020
- Node.js 14+ รองรับ ES2020 ครบถ้วน

```json
"module": "commonjs"
```

- ใช้ CommonJS module system (`require`/`module.exports`)
- Node.js ใช้ CommonJS เป็น default

```json
"outDir": "./dist"
```

- ผลลัพธ์การ compile ไปอยู่ที่ `dist/` folder

```json
"rootDir": "./src"
```

- บอก TypeScript ว่า source code อยู่ที่ `src/`
- ทำให้ structure ใน `dist/` mirror กับ `src/`

```json
"strict": true
```

- เปิด strict type checking ทุกอย่าง
- จับ bug ได้มากขึ้น: null checks, implicit any, etc.

```json
"esModuleInterop": true
```

- ทำให้ import CommonJS modules ด้วย ES module syntax ได้
- เช่น `import express from 'express'` แทน `import * as express from 'express'`

---

## 4. Source Code

### 4.1 src/types/user.ts

```typescript
export interface User {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}
```

- `interface` กำหนด "รูปร่าง" ของ object
- TypeScript จะ error ถ้าสร้าง User object ที่ขาด field ใดfield หนึ่ง
- เป็น **compile-time** check ไม่มีผลตอน runtime

```typescript
export interface CreateUserDto {
  name: string;
  email: string;
}
```

- `DTO` = Data Transfer Object: กำหนด shape ของ request body
- แยกจาก `User` interface เพราะ client ไม่ควรส่ง `id` หรือ `createdAt` มาเอง

```typescript
export interface UpdateUserDto {
  name?: string; // ? = optional field
  email?: string;
}
```

- `?` หมายถึง optional ไม่จำเป็นต้องส่งมา
- ทำให้ PATCH-style update ได้ (แก้แค่บางfield)

---

### 4.2 src/controllers/userController.ts

```typescript
let users: User[] = [...];
let nextId = 3;
```

- ใช้ **in-memory array** แทน database เพื่อความเรียบง่าย
- ข้อเสีย: ข้อมูลหายเมื่อ restart server
- ใน production จริงควรใช้ PostgreSQL, MongoDB, หรือ Redis

```typescript
export const getAllUsers = (_req: Request, res: Response): void => {
```

- `_req` prefix ด้วย `_` บอก TypeScript/ESLint ว่าตัวแปรนี้ intentionally ไม่ใช้
- `: void` = function นี้ไม่ return ค่า (response ส่งผ่าน `res.json()` แทน)

```typescript
res.status(200).json({
  success: true,
  data: users,
  total: users.length,
});
```

- response format สม่ำเสมอ: `{ success, data, ... }`
- ทำให้ frontend จัดการ response ได้ง่ายขึ้น

```typescript
const id = parseInt(req.params.id, 10);
```

- `req.params.id` เป็น string เสมอ ต้อง parse เป็น number
- `10` = base-10 (decimal) ป้องกัน bug กับ strings นำหน้าด้วย 0

```typescript
  const emailExists = users.some((u) => u.email === body.email);
  if (emailExists) {
    res.status(409).json({ success: false, message: 'Email already exists' });
```

- HTTP 409 Conflict: request ขัดแย้งกับ state ปัจจุบัน
- ป้องกัน duplicate email โดยไม่ต้องใช้ database unique constraint

---

### 4.3 src/routes/healthRoutes.ts

```typescript
router.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "ok",
    uptime: Math.floor(process.uptime()),
  });
});
```

**ทำไม Health Check สำคัญมาก:**

- **Docker HEALTHCHECK**: Docker ตรวจ endpoint นี้เพื่อรู้ว่า container "healthy" หรือไม่
- **Kubernetes Liveness Probe**: ถ้า unhealthy → restart pod อัตโนมัติ
- **Load Balancer**: ไม่ส่ง traffic ไปที่ server ที่ unhealthy
- **Monitoring**: Uptime monitoring tools เช่น UptimeRobot ping endpoint นี้

---

### 4.4 src/routes/userRoutes.ts

```typescript
router.get("/", getAllUsers); // GET    /api/users
router.get("/:id", getUserById); // GET    /api/users/:id
router.post("/", createUser); // POST   /api/users
router.put("/:id", updateUser); // PUT    /api/users/:id
router.delete("/:id", deleteUser); // DELETE /api/users/:id
```

**RESTful API Design:**

| Method | Path           | Action        |
| ------ | -------------- | ------------- |
| GET    | /api/users     | ดึงทั้งหมด    |
| GET    | /api/users/:id | ดึงโดย id     |
| POST   | /api/users     | สร้างใหม่     |
| PUT    | /api/users/:id | อัปเดตทั้งหมด |
| DELETE | /api/users/:id | ลบ            |

---

### 4.5 src/app.ts

```typescript
import app from "./app";
// แยก app.ts และ index.ts
```

**ทำไมต้องแยก?**

- `app.ts`: setup Express app โดยไม่ start server
- `index.ts`: start server จริง
- ทำให้ tests import `app` ได้โดยไม่ต้อง bind port จริง → test parallel ได้

```typescript
app.use(helmet());
```

- `helmet` เพิ่ม HTTP headers อัตโนมัติ:
  - `X-Frame-Options: DENY` — ป้องกัน clickjacking
  - `X-Content-Type-Options: nosniff` — ป้องกัน MIME sniffing
  - `Strict-Transport-Security` — บังคับ HTTPS
  - และอีกกว่า 10 headers

```typescript
app.use(morgan("combined"));
```

- log ทุก HTTP request ในรูปแบบ Apache Combined Log:
  ```
  127.0.0.1 - - [10/Oct/2023:13:55:36 +0000] "GET /api/users HTTP/1.1" 200 1234
  ```
- ใช้ประโยชน์: debug, monitoring, security audit

```typescript
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
```

- Express Error Handler ต้องมี **4 parameters** เสมอ (err, req, res, next)
- ถ้ามีแค่ 3 Express จะไม่รู้ว่าเป็น error handler

---

### 4.6 src/index.ts

```typescript
const PORT = parseInt(process.env.PORT ?? "3000", 10);
```

- `process.env.PORT` — อ่านค่าจาก environment variable
- `?? '3000'` — Nullish coalescing: ถ้าไม่มีให้ใช้ '3000'
- ใน Docker สามารถกำหนดได้ว่า `-e PORT=8080`

```typescript
process.on("SIGTERM", () => {
  server.close(() => {
    process.exit(0);
  });
});
```

**Graceful Shutdown คืออะไร:**

```
User: docker stop container
Docker: ส่ง SIGTERM signal ไปที่ process
App:   รับ SIGTERM → หยุดรับ request ใหม่ → รอ request ที่ค้างจบ → exit
Docker: ถ้าไม่ exit ภายใน 10 วินาที → force kill (SIGKILL)
```

**ถ้าไม่ทำ Graceful Shutdown:**

- HTTP requests ที่กำลังทำอยู่จะถูก kill กลางคัน
- อาจทำให้ข้อมูลเสียหายถ้ากำลัง write database

---

## 5. Tests

### jest.config.js

```javascript
preset: "ts-jest";
```

- `ts-jest` แปลง TypeScript ก่อนที่ Jest จะรัน ไม่ต้อง compile ก่อน

```javascript
coverageThreshold: {
  global: {
    lines: 70,
  },
},
```

- ถ้า test coverage ต่ำกว่า 70% → Jest จะ exit with error code 1
- CI pipeline จะ fail อัตโนมัติ → บังคับให้เขียน test ให้พอ

### supertest

```typescript
const res = await request(app).get("/api/users");
```

- `supertest` ทำ HTTP request ไปที่ Express app โดยตรง
- **ไม่ต้อง start server จริง** ไม่ต้องผูก port
- เร็วกว่า และ run parallel ได้

---

## 6. Dockerfile

### Multi-stage Build คืออะไร?

```
Stage 1 (builder): node:20-alpine + devDependencies + tsc compile
                           ↓ copy dist/ เท่านั้น
Stage 2 (production): node:20-alpine + production deps + dist/
```

**ทำไมต้องทำ Multi-stage?**

|             | Single Stage            | Multi-stage     |
| ----------- | ----------------------- | --------------- |
| Image size  | ~500MB                  | ~150MB          |
| Security    | มี devDeps ที่ไม่จำเป็น | เฉพาะที่ต้องการ |
| Build speed | เดิม                    | Cache ดีกว่า    |

### Layer Caching Strategy

```dockerfile
# COPY package*.json BEFORE source code
COPY package*.json ./
RUN npm ci          ← layer นี้ cache ได้ถ้า package.json ไม่เปลี่ยน

COPY src/ ./src/    ← เปลี่ยนบ่อยกว่า แต่ไม่ทำให้ npm ci re-run
RUN npm run build
```

**Docker build cache ทำงานอย่างไร:**

- แต่ละ `RUN`, `COPY`, `ADD` สร้าง layer
- ถ้า layer ไม่เปลี่ยน Docker ใช้ cache
- ถ้า layer เปลี่ยน layer ถัดไปทั้งหมด invalidate
- Key insight: copy files ที่เปลี่ยนบ่อยน้อย ไว้ก่อน

### Non-root User

```dockerfile
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodeuser -u 1001
USER nodeuser
```

**ทำไม non-root สำคัญ:**

- ถ้า container ถูก exploit → attacker ได้ root ใน container
- root ใน container = root บน host machine (บางกรณี)
- Non-root จำกัด damage ที่ attacker ทำได้

### HEALTHCHECK

```dockerfile
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1
```

- `--interval=30s`: check ทุก 30 วินาที
- `--timeout=10s`: ถ้า response ไม่มาใน 10 วิ = fail
- `--start-period=5s`: รอ 5 วิให้ app startup ก่อน check ครั้งแรก
- `--retries=3`: fail 3 ครั้งติดกัน = container "unhealthy"

---

## 7. docker-compose.yml

```yaml
build:
  context: .
  target: production
```

- `context: .` = ส่ง current directory ทั้งหมดเป็น build context
- `target: production` = build แค่ถึง production stage (ข้าม builder)

```yaml
ports:
  - "3000:3000" # host:container
```

- Map port 3000 บน host → port 3000 ใน container
- เข้าได้ที่ `http://localhost:3000`

```yaml
restart: unless-stopped
```

- ถ้า container crash → restart อัตโนมัติ
- options อื่น: `no`, `always`, `on-failure`
- `unless-stopped` เหมาะกับ production: restart เสมอ ยกเว้น user stop เอง

```yaml
deploy:
  resources:
    limits:
      cpus: "0.5" # ใช้ได้ไม่เกิน 50% ของ 1 core
      memory: 256M # ใช้ RAM ได้ไม่เกิน 256MB
```

- ป้องกัน container กิน resource ทั้งหมด (DoS ตัวเอง)

---

## 8. GitHub Actions CI/CD

### Workflow Structure

```
push to main/develop
        ↓
   Job: test (Node 18 & 20)
   ├── checkout
   ├── setup Node.js
   ├── npm ci
   ├── eslint
   ├── typescript check
   └── jest --coverage
        ↓ (ถ้าผ่าน)
   Job: build-and-push
   ├── docker login (ghcr.io)
   ├── generate tags
   └── docker build + push
        ↓ (เฉพาะ main)
   Job: deploy
   └── SSH → docker pull + run
```

### Matrix Testing

```yaml
strategy:
  matrix:
    node-version: [18.x, 20.x]
```

- รัน test บน Node.js 2 versions พร้อมกัน
- ตรวจว่า code ทำงานได้ทั้งคู่
- ถ้า fail ใน version ใดก็จะ fail ทั้ง pipeline

### Docker Tags Strategy

```yaml
tags: |
  type=ref,event=branch      # เช่น: ghcr.io/user/demo:main
  type=sha,prefix=sha-       # เช่น: ghcr.io/user/demo:sha-abc1234
  type=raw,value=latest,enable=${{ github.ref == 'refs/heads/main' }}
```

- **branch tag**: รู้ว่า image นี้มาจาก branch ไหน
- **sha tag**: รู้ว่า image สร้างจาก commit ไหน → rollback ได้
- **latest tag**: เฉพาะ main เพราะ latest ควรเป็น production-ready เสมอ

### Cache

```yaml
cache-from: type=gha
cache-to: type=gha,mode=max
```

- ใช้ GitHub Actions cache เก็บ Docker layers
- `mode=max`: cache ทุก intermediate layers
- ประหยัดเวลา build ได้มากถ้า layers ไม่เปลี่ยน

### Environment & Manual Approval

```yaml
environment:
  name: production
```

- สร้าง "environment" ใน GitHub Repository Settings
- สามารถตั้ง "Required reviewers" → ต้องมีคนกด approve ก่อน deploy
- เป็น safety net สำหรับ production

### Secrets ที่ต้องตั้งใน GitHub Repository Settings

| Secret           | คืออะไร                   |
| ---------------- | ------------------------- |
| `GITHUB_TOKEN`   | อัตโนมัติ ไม่ต้องตั้งเอง  |
| `SERVER_HOST`    | IP หรือ domain ของ server |
| `SERVER_USER`    | SSH username              |
| `SERVER_SSH_KEY` | SSH private key           |

---

## 9. GitLab CI/CD

### Stages

```yaml
stages:
  - test
  - build
  - deploy
```

- ทำงานเรียงกัน: test → build → deploy
- ถ้า stage ใด fail → ไม่ทำ stages ถัดไป

### YAML Anchor (Reuse)

```yaml
.node-template: &node-template    # ← กำหนด anchor ชื่อ node-template
  image: node:20-alpine
  ...

lint:
  <<: *node-template              # ← merge template เข้ามา (เหมือน extends)
```

- ป้องกัน code duplication ใน YAML
- `.` prefix = hidden job (GitLab ไม่รัน)

### Cache

```yaml
cache:
  key:
    files:
      - package-lock.json # cache key เปลี่ยนเมื่อ lock file เปลี่ยน
  paths:
    - node_modules/
  policy: pull-push
```

- คล้าย GitHub Actions cache แต่ syntax ต่างกัน
- `policy: pull-push`: download cache ตอนต้น job, upload ตอนท้าย

### Docker-in-Docker (DinD)

```yaml
image: docker:24
services:
  - docker:24-dind
variables:
  DOCKER_HOST: tcp://docker:2376
```

- ใช้เมื่อต้องการรัน Docker commands ใน CI runner
- `services`: container ที่รันควบคู่กับ job (sidecar container)
- `docker:24-dind`: Docker daemon ที่รันเป็น container
- `DOCKER_HOST`: บอก Docker CLI ว่า daemon อยู่ที่ไหน

### Rules

```yaml
rules:
  - if: '$CI_COMMIT_BRANCH == "main"' # รันเฉพาะ main
  - if: '$CI_PIPELINE_SOURCE == "merge_request_event"' # รันตอน MR
```

- ควบคุม "เมื่อไหรถึงรัน job นี้"
- ทดแทน `only/except` ที่ legacy แล้ว

### Manual vs Automatic Deploy

```yaml
# Staging: automatic
when: on_success

# Production: manual (ต้องกดปุ่มใน GitLab UI)
when: manual
```

- Best practice: staging deploy อัตโนมัติ, production ต้องมีคนกด
- ป้องกัน deploy ไปที่ production โดยไม่ตั้งใจ

### Variables ที่ต้องตั้งใน GitLab (Settings > CI/CD > Variables)

| Variable               | คืออะไร                       |
| ---------------------- | ----------------------------- |
| `CI_REGISTRY_USER`     | อัตโนมัติ                     |
| `CI_REGISTRY_PASSWORD` | อัตโนมัติ                     |
| `CI_REGISTRY_IMAGE`    | อัตโนมัติ                     |
| `SSH_PRIVATE_KEY`      | SSH private key สำหรับ deploy |
| `DEPLOY_HOST`          | IP/domain ของ server          |
| `DEPLOY_USER`          | SSH username                  |

---

## 10. วิธีใช้งาน Step-by-Step

### Local Development

```bash
# 1. ติดตั้ง dependencies
npm install

# 2. รัน development server (auto-reload)
npm run dev

# 3. ทดสอบ API
curl http://localhost:3000/health
curl http://localhost:3000/api/users
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"name":"David","email":"david@example.com"}'
```

### Run Tests

```bash
# รัน tests ทั้งหมด
npm test

# รัน tests พร้อม watch mode (auto re-run เมื่อแก้ไฟล์)
npx jest --watch
```

### Docker Local

```bash
# Build image
docker build -t demo-docker-api .

# รัน container
docker run -p 3000:3000 demo-docker-api

# ใช้ docker compose (แนะนำ)
docker compose up -d

# ดู logs
docker compose logs -f

# หยุด
docker compose down
```

### ตรวจสอบ Docker Image

```bash
# ดูขนาด image
docker images demo-docker-api

# ดู layers ของ image
docker history demo-docker-api

# เข้าไปใน container (debug)
docker exec -it demo-docker-api sh

# ดู health status
docker inspect --format='{{.State.Health.Status}}' demo-docker-api
```

### Setup GitHub Actions

1. Push โปรเจคขึ้น GitHub
2. ไปที่ **Settings > Secrets and variables > Actions**
3. เพิ่ม secrets:
   - `SERVER_HOST` = IP ของ server
   - `SERVER_USER` = username เช่น `ubuntu`
   - `SERVER_SSH_KEY` = SSH private key

```bash
# สร้าง SSH key pair
ssh-keygen -t ed25519 -C "github-actions" -f ~/.ssh/github_actions

# copy public key ไปวางบน server
cat ~/.ssh/github_actions.pub  # → วางใน ~/.ssh/authorized_keys บน server

# copy private key ไปวางใน GitHub Secret
cat ~/.ssh/github_actions      # → วางใน SERVER_SSH_KEY secret
```

4. ไปที่ **Settings > Environments > New environment** สร้าง `production`
5. Push code ไปที่ main → workflow จะรันอัตโนมัติ

### Setup GitLab CI

1. Push โปรเจคขึ้น GitLab
2. ไปที่ **Settings > CI/CD > Variables**
3. เพิ่ม:
   - `SSH_PRIVATE_KEY` → Type: File
   - `DEPLOY_HOST` → IP ของ server
   - `DEPLOY_USER` → username

4. Push code → GitLab จะอ่าน `.gitlab-ci.yml` และรัน pipeline อัตโนมัติ

---

## 11. แนวคิด CI/CD

### CI (Continuous Integration) คืออะไร?

```
Developer push code
        ↓
Automated: build + lint + test
        ↓
ถ้าผ่าน: merge ได้
ถ้าไม่ผ่าน: แจ้งเตือน developer
```

**เป้าหมาย**: ตรวจจับปัญหาเร็วที่สุด (fail fast)

### CD (Continuous Delivery/Deployment) คืออะไร?

- **Continuous Delivery**: code พร้อม deploy เสมอ แต่ต้องกดปุ่มเอง
- **Continuous Deployment**: deploy อัตโนมัติทุกครั้งที่ tests ผ่าน

### Branch Strategy

```
main ────────────────────── production
  \                        /
   develop ── ── ── ── ── staging
      \      /
       feature branches
```

- **feature branch**: develop feature ใหม่
- **develop**: รวม features ทดสอบ, deploy staging
- **main**: production-ready code เท่านั้น

### Docker Image Versioning

```
ghcr.io/user/demo:latest         ← ล่าสุดจาก main
ghcr.io/user/demo:main           ← ล่าสุดจาก main branch
ghcr.io/user/demo:develop        ← ล่าสุดจาก develop branch
ghcr.io/user/demo:sha-abc1234    ← specific commit (สำหรับ rollback)
```

**Rollback:**

```bash
# ย้อนกลับไป version ก่อนหน้า
docker stop demo-api
docker run -d --name demo-api ghcr.io/user/demo:sha-previouscommit
```

### HTTP Status Codes ที่ใช้ใน API

| Code | ความหมาย              | ใช้เมื่อ                   |
| ---- | --------------------- | -------------------------- |
| 200  | OK                    | GET, PUT, DELETE สำเร็จ    |
| 201  | Created               | POST สร้าง resource สำเร็จ |
| 400  | Bad Request           | ข้อมูลที่ส่งมาไม่ถูกต้อง   |
| 404  | Not Found             | ไม่พบ resource             |
| 409  | Conflict              | ข้อมูลซ้ำ (email ซ้ำ)      |
| 500  | Internal Server Error | server error ที่ไม่คาดคิด  |

---

## สรุป Flow ทั้งหมด

```
1. นักพัฒนาเขียนโค้ด TypeScript
2. Push ไปยัง GitHub/GitLab
3. CI Pipeline รันอัตโนมัติ:
   a. ติดตั้ง dependencies (npm ci)
   b. ตรวจ code style (eslint)
   c. ตรวจ types (tsc)
   d. รัน tests (jest)
4. ถ้าทุกอย่างผ่าน:
   a. Build Docker image (multi-stage)
   b. Push ไปที่ Container Registry
5. Deploy:
   - Staging: อัตโนมัติ
   - Production: manual approval
6. Server:
   a. docker pull image ใหม่
   b. หยุด container เดิม
   c. รัน container ใหม่
   d. Docker HEALTHCHECK ตรวจ /health
```

---

_เอกสารนี้ครอบคลุมทุก concept ที่จำเป็นสำหรับการ deploy CI/CD ด้วย TypeScript + Docker + GitHub/GitLab Actions_
