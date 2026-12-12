Darak Backend (API)

Darak is a website for booking holiday homes in Egypt. Hosts add their places

This repo is the backend.
Frontend repo: https://github.com/booka214235/Darak-Forntend

Features
Sign up, log in and log out (roles: guest, host, admin)
Hosts add, edit and delete their own stays
The admin approves, rejects or deletes stays, and can view or delete users
Guests book stays, see their trips and cancel bookings
The server stops double booking and calculates the total price itself


Technologies
Node.js, Express 5, MySQL (mysql2), bcrypt, jsonwebtoken, cookie-parser, cors, dotenv, express-rate-limit.

How to run
Install Node.js and MySQL and create an empty database: CREATE DATABASE darak;
Run npm install
Copy .env.example to .env and fill in your MySQL user, password and a long JWT_SECRET
Run npm start. The tables are created automatically and the API runs at http://127.0.0.1:5000

Security
Passwords are hashed with bcrypt (12 rounds)
The login token (JWT) is kept in an HttpOnly cookie for 1 hour
verifyToken and verifyRole protect routes by role.
All SQL queries use ? placeholders to stop SQL injection
Every input is checked in utils/validators.js
Rate limits: 300 requests per 15 minutes, and 5 login tries per minute
CORS only allows the frontend at http://127.0.0.1:5500
Secrets are kept in .env, which is in .gitignore

Testing
All endpoints were tested with Postman collection here in this repo. The collection is in postman file.