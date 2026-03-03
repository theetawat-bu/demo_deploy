# ============================================================
# Stage 1: Builder
# ใช้ image ขนาดใหญ่กว่าเพื่อ compile TypeScript → JavaScript
# ============================================================
FROM node:20-alpine AS builder

# กำหนด working directory ใน container
WORKDIR /app

# copy package files ก่อน (แยกออกจาก source code)
# เหตุผล: Docker cache - ถ้า package.json ไม่เปลี่ยน layer นี้จะถูก cache
# ทำให้ build ครั้งต่อไปเร็วขึ้นมาก (ไม่ต้อง npm install ใหม่ทุกครั้ง)
COPY package*.json ./
COPY tsconfig.json ./

# ติดตั้ง dependencies ทั้งหมด (รวม devDependencies เพราะต้องใช้ tsc compile)
RUN npm ci

# copy source code ทั้งหมด
COPY src/ ./src/

# compile TypeScript → JavaScript ไปไว้ที่ /app/dist/
RUN npm run build

# ============================================================
# Stage 2: Production
# ใช้ image เล็กสุด เฉพาะ runtime ที่จำเป็น
# เหตุผล: ลดขนาด image, ลด attack surface (surface area ที่โจมตีได้)
# ============================================================
FROM node:20-alpine AS production

# กำหนด environment เป็น production
ENV NODE_ENV=production

WORKDIR /app

# copy เฉพาะ package files
COPY package*.json ./

# npm ci --only=production = ติดตั้งเฉพาะ dependencies (ไม่รวม devDependencies)
# ทำให้ image เล็กลงอีก
RUN npm ci --only=production && npm cache clean --force

# copy compiled JavaScript จาก builder stage
COPY --from=builder /app/dist ./dist

# สร้าง non-root user เพื่อ security
# เหตุผล: ไม่ควรรัน process ด้วย root เพราะถ้า container ถูก exploit
#         attacker จะได้ root ใน container ด้วย
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodeuser -u 1001

# เปลี่ยน ownership ของ /app ให้ nodeuser
RUN chown -R nodeuser:nodejs /app

# switch ไปใช้ non-root user
USER nodeuser

# บอก Docker ว่า container จะ listen บน port นี้ (เป็นแค่ documentation)
EXPOSE 3000

# Health check - Docker จะ call endpoint นี้ทุก 30 วินาที
# ถ้า fail 3 ครั้งติดกัน container status จะเป็น "unhealthy"
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

# คำสั่งที่ใช้เริ่ม container
CMD ["node", "dist/index.js"]
