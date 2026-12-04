const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the provided connection string.
 */
async function connectDB(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is not defined');
  }

  const conn = await mongoose.connect(uri);
  console.log(`Connected to MongoDB: ${conn.connection.host}`);
  return conn;
}

module.exports = connectDB;
