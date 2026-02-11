---
description: ขั้นตอนการอัปโหลด EduFlow ขึ้น GitHub และ Deploy ผ่าน Netlify
---

ขั้นตอนการนำโปรเจกต์ขึ้นระบบออนไลน์:

### 1. เตรียมตัวตนบน GitHub
1. สร้าง Repository ใหม่บน GitHub โดยไม่ต้องเลือกไฟล์ใดๆ (เช่น `README`, `.gitignore`)
2. เปิด Terminal ในโฟลเดอร์โปรเจกต์แล้วรันคำสั่ง:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: EduFlow Application"
   git branch -M main
   git remote add origin https://github.com/[USERNAME]/[REPO_NAME].git
   git push -u origin main
   ```

### 2. ตั้งค่าบน Netlify
1. เข้าไปที่ [Netlify](https://app.netlify.com/) และเลือก "Add new site" -> "Import an existing project"
2. เลือก GitHub และหา Repository ที่เราเพิ่ง Push ขึ้นไป
3. ตั้งค่า Build Settings:
   - **Build Command:** `npm run build`
   - **Publish directory:** `dist`
4. **สำคัญมาก:** คลิกไปที่ "Site settings" -> "Environment variables" และเพิ่มตัวแปรจากไฟล์ `.env`:
   - `VITE_SUPABASE_URL`: [Your Supabase URL]
   - `VITE_SUPABASE_ANON_KEY`: [Your Supabase Anon Key]

### 3. การจัดการ Routing (Netlify Redirects)
เพื่อให้ React Router ทำงานได้ถูกต้องเมื่อรีเฟรชหน้าจอ ให้สร้างไฟล์ชื่อ `public/_redirects` และใส่ข้อความดังนี้:
```text
/*  /index.html  200
```

เมื่อตั้งค่าเสร็จสิ้น ทุกครั้งที่คุณ Push Code ขึ้น GitHub ทาง Netlify จะทำการ Deploy ให้อัตโนมัติครับ!
