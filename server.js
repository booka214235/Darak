const { app } = require('./index.js');
const {
  db,
  createUserTable,
  createStayTable,
  createBookingTable } = require('./db.js');
const dotenv = require('dotenv');
dotenv.config();

async function startServer() {
  try {
    await db.query(createUserTable);

    await db.query(createStayTable);

    await db.query(createBookingTable);
  
   app.listen(process.env.PORT, process.env.HOSTNAME, () => {
      console.log(`Server is running at http://${process.env.HOSTNAME}:${process.env.PORT}`);
    });
  } catch (error) {
    console.error('Error initializing the database:', error);
    process.exitCode = 1;
    await db.end();
  }
}
startServer(); 