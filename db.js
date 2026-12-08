const mysql = require("mysql2/promise");
const fs = require("fs");
const dotenv = require("dotenv");
dotenv.config();


const db = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    dateStrings: true
});