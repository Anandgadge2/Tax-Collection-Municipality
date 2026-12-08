# CivicTax 3D & WhatsApp Pay

Full-stack municipal tax collection platform built with **Next.js (App Router)**, **React**, **PostgreSQL**, **Prisma**, **JWT (`jose`)**, **Tailwind CSS**, **Framer Motion**, and **Three.js**, paired with a **WhatsApp Chatbot** that syncs citizen tax data and payments in real time.

## Features
- **Multi-Category Tax Collection**: Property Tax, Shop Rent Tax, Water & Sanitation Tax, Trade License Fee.
- **3D Civic Tax District (Three.js)**: Interactive 3D visualization reflecting live tax payment status.
- **Framer Motion UI**: Smooth transitions, KPI cards, and printable Official Tax Invoice & Acknowledgement modal.
- **JWT Authentication**: Secure HTTP-only cookie sessions (`/api/auth/login`, `/api/auth/register`, `/api/auth/me`).
- **WhatsApp Chatbot + Real-Time Sync**:
  - Built-in interactive WhatsApp Bot widget on the dashboard (`/api/whatsapp/chat`).
  - Meta WhatsApp Cloud API webhook (`/api/whatsapp/webhook`).
  - Fetches live tax dues from PostgreSQL, provides **View & Pay**, generates **Invoice (`INV-...`)** & **Acknowledgement (`ACK-...`)**, and updates the website immediately.

## Local Setup
1. Ensure PostgreSQL is running and update `DATABASE_URL` in `.env` if needed.
2. Push the Prisma schema & seed demo data:
   ```bash
   npx prisma db push
   npm run db:seed
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000` and log in with the pre-filled demo citizen (`aarav.sharma@civictax.gov` / `Citizen@123`, phone `+919876543210`).
