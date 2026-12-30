# Tenant Management System

Web app that helps landlords organize and control all rental operations in a single system. It handles operations like tenant registration, unit allocation, lease creation, rent and water billing, and payment collection and tracking. Additionally, the system automates processes such as generating rent bills based on lease start dates, allocating payments correctly, and updating payment status, hence reducing manual work and errors.

## Stack
- Backend: Node.js + Express + PostgreSQL
- Frontend: React + Tailwind CSS

## Getting Started

```bash
cd backend
docker compose up -d
npm install
npx nodemon src/server.js

cd ../frontend
npm install
npm run dev
