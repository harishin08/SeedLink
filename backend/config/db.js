import mongoose from 'mongoose';

/**
 * Connects the Express application to MongoDB Atlas using Mongoose.
 * Exits the process with a non-zero code if MONGO_URI is missing or connection fails.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri || mongoUri === 'your_mongodb_connection_string') {
    console.error(
      'MongoDB connection error: MONGO_URI is not configured in environment variables.'
    );
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB connected successfully: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
