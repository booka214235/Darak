const http = require('http');
const bcrypt = require('bcrypt');
const { app } = require('./index.js');
const {
  db,
  createUserTable,
  createStayTable,
  createBookingTable,
  createReviewTable,
  createMessageTable } = require('./db.js');
const dotenv = require('dotenv');
dotenv.config();


// add some test data the first time only (fictional accounts)
async function addSampleData() {
  const [rows] = await db.query("SELECT COUNT(*) AS total FROM USERS");
  if (rows[0].total > 0) {
    return; // we already have data
  }

  // all test accounts have the password: Darak@123
  const password = await bcrypt.hash('Darak@123', 12);

  const userQuery = "INSERT INTO USERS (USERNAME, EMAIL, PASSWORD, ROLE) VALUES (?, ?, ?, ?)";
  await db.query(userQuery, ['Admin', 'admin@darak.com', password, 'admin']);   // id 1
  await db.query(userQuery, ['Sara', 'sara@darak.com', password, 'host']);      // id 2
  await db.query(userQuery, ['Omar', 'omar@darak.com', password, 'host']);      // id 3
  await db.query(userQuery, ['Mona', 'mona@darak.com', password, 'guest']);     // id 4

  // the sample stays are already approved by the admin
  const stayQuery = `INSERT INTO STAYS (HOST_ID, TITLE, CITY, DESCRIPTION, PRICE_PER_NIGHT, MAX_GUESTS, IMAGE, STATUS)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'approved')`;
  await db.query(stayQuery, [2, 'Sea view chalet', 'North Coast', 'Two bedroom chalet, 5 minutes walk to the beach. Has a small garden and AC.', 2500, 6, 'images/sahel.svg']);
  await db.query(stayQuery, [2, 'Quiet room by the lagoon', 'Dahab', 'Simple room close to the lagoon. Good for divers and people who want a calm trip.', 900, 2, 'images/dahab.svg']);
  await db.query(stayQuery, [3, 'Family flat near the marina', 'Hurghada', 'Big flat with 3 rooms and a balcony. Near restaurants and the marina.', 1800, 5, 'images/hurghada.svg']);
  await db.query(stayQuery, [3, 'Nile house', 'Luxor', 'Old style house on the west bank with a roof that looks at the Nile.', 1500, 4, 'images/luxor.svg']);
  await db.query(stayQuery, [2, 'Apartment on the Corniche', 'Alexandria', 'Sea view apartment on the Corniche, close to cafes and the library.', 1300, 4, 'images/alexandria.svg']);
  await db.query(stayQuery, [3, 'Weekend villa with pool', 'Ain Sokhna', 'Villa with a private pool. Only 2 hours from Cairo.', 4000, 8, 'images/sokhna.svg']);

  // one old booking for Mona so she can write a review
  const bookingQuery = `INSERT INTO BOOKINGS (STAY_ID, GUEST_ID, CHECK_IN, CHECK_OUT, GUESTS, TOTAL_PRICE)
    VALUES (?, ?, ?, ?, ?, ?)`;
  await db.query(bookingQuery, [1, 4, '2026-08-01', '2026-08-04', 4, 7500]);
  await db.query(bookingQuery, [2, 4, '2026-09-10', '2026-09-12', 2, 1800]);

  const reviewQuery = "INSERT INTO REVIEWS (USER_ID, STAY_ID, RATING, COMMENT) VALUES (?, ?, ?, ?)";
  await db.query(reviewQuery, [4, 1, 5, 'Very clean and the beach is really close. Sara was very helpful.']);

  console.log('Sample data added. Test password for all accounts: Darak@123');
}


async function startServer() {
  try {
    await db.query(createUserTable);
    console.log('Users table created or already exists.');

    await db.query(createStayTable);
    console.log('Stays table created or already exists.');

    await db.query(createBookingTable);
    console.log('Bookings table created or already exists.');

    await db.query(createReviewTable);
    console.log('Reviews table created or already exists.');

    await db.query(createMessageTable);
    console.log('Messages table created or already exists.');

    await addSampleData();
    
    //HTTP server 
    const server = http.createServer(app);
    server.listen(process.env.PORT, process.env.HOSTNAME, () => {
      console.log(`Server is running at http://${process.env.HOSTNAME}:${process.env.PORT}`);
    });


} catch (error) {
    console.error('Error initializing the database:', error);
    process.exitCode = 1;
    await db.end();
  }
}

startServer();