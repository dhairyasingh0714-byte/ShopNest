const mongoose = require('mongoose');

const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    global.__USE_MEMORY_DB = true;
    console.warn('MONGO_URI is not set. Running API with local demo data.');
    return null;
  }

  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000
    });
    global.__USE_MEMORY_DB = false;
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    if (process.env.NODE_ENV === 'production') {
      console.error(`Error: ${error.message}`);
      process.exit(1);
    }

    global.__USE_MEMORY_DB = true;
    console.warn(`MongoDB unavailable (${error.message}). Running API with local demo data.`);
    return null;
  }
};

module.exports = connectDB;
