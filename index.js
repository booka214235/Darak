const express = require('express');

// Create an instance of the Express application
const app = express(); 

// Use middleware to parse JSON data from request bodies
app.use(express.json());

module.exports = {
  app,
};