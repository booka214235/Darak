const mysql = require("mysql2/promise");
const dotenv = require("dotenv");
dotenv.config();


const db = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    dateStrings: true // return dates like '2026-12-01' not Date objects
}); // configs


// Create User Table
const createUserTable = `CREATE TABLE IF NOT EXISTS USERS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        USERNAME VARCHAR(255) NOT NULL,
        EMAIL VARCHAR(255) UNIQUE NOT NULL,
        PASSWORD VARCHAR(255) NOT NULL,
        ROLE ENUM('admin', 'host', 'guest') NOT NULL DEFAULT 'guest',
        IS_ACTIVE BOOLEAN NOT NULL DEFAULT TRUE, -- SOFT DELETE: 1 = active, 0 = deleted (the row stays)
        CREATED_AT TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
`;

// Create Stays Table (the places hosts rent out)
const createStayTable = `CREATE TABLE IF NOT EXISTS STAYS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        HOST_ID INT NOT NULL,
        TITLE VARCHAR(150) NOT NULL,
        CITY VARCHAR(100) NOT NULL,
        DESCRIPTION TEXT,
        PRICE_PER_NIGHT DECIMAL(10,2) NOT NULL,
        MAX_GUESTS INT NOT NULL,
        IMAGE VARCHAR(255),
        STATUS ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
        IS_ACTIVE BOOLEAN NOT NULL DEFAULT TRUE, -- SOFT DELETE: 1 = active, 0 = deleted (the row stays)
        FOREIGN KEY (HOST_ID) REFERENCES USERS(ID)
)`;

// Create Bookings Table
const createBookingTable = `CREATE TABLE IF NOT EXISTS BOOKINGS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        STAY_ID INT NOT NULL,
        GUEST_ID INT NOT NULL,
        CHECK_IN DATE NOT NULL,
        CHECK_OUT DATE NOT NULL,
        GUESTS INT NOT NULL,
        TOTAL_PRICE DECIMAL(10,2) NOT NULL,
        CREATED_AT TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (STAY_ID) REFERENCES STAYS(ID),
        FOREIGN KEY (GUEST_ID) REFERENCES USERS(ID)
)`;

// Create Reviews Table
const createReviewTable = `CREATE TABLE IF NOT EXISTS REVIEWS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        USER_ID INT NOT NULL,
        STAY_ID INT NOT NULL,
        RATING INT NOT NULL CHECK (RATING BETWEEN 1 AND 5),
        COMMENT VARCHAR(500),
        CREATED_AT TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (USER_ID) REFERENCES USERS(ID),
        FOREIGN KEY (STAY_ID) REFERENCES STAYS(ID),
        UNIQUE (USER_ID, STAY_ID)
)`;

// Create Messages Table (messages with the host are saved here)
const createMessageTable = `CREATE TABLE IF NOT EXISTS MESSAGES (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        STAY_ID INT NOT NULL,
        USER_ID INT NOT NULL,
        TEXT VARCHAR(300) NOT NULL,
        CREATED_AT TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (STAY_ID) REFERENCES STAYS(ID),
        FOREIGN KEY (USER_ID) REFERENCES USERS(ID)
)`;

module.exports = {
    db,
    createUserTable,
    createStayTable,
    createBookingTable,
    createReviewTable,
    createMessageTable
}



