import mongoose from 'mongoose';

/**
 * Connects the Express application to MongoDB Atlas using Mongoose.
 * Exits the process with a non-zero code if MONGO_URI is missing, malformed, or connection fails.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI?.trim();

  if (!mongoUri || mongoUri === 'your_mongodb_connection_string') {
    console.error(
      'MongoDB connection error: MONGO_URI is not configured in backend/.env.'
    );
    process.exit(1);
  }

  if (mongoUri.includes('<') || mongoUri.includes('>')) {
    console.error(
      'MongoDB connection error: MONGO_URI contains "<" or ">" placeholder brackets. Remove the angle brackets around your database username/password in backend/.env.'
    );
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB connected successfully: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);

    if (/bad auth|authentication failed/i.test(error.message)) {
      console.error(
        'Hint: Verify your MongoDB Atlas Database Access username/password and ensure special characters in the password (such as @, :, #, /) are URL-encoded in backend/.env.'
      );
    } else if (/ENOTFOUND|ETIMEDOUT|ECONNREFUSED|querySrv/i.test(error.message)) {
      console.error(
        'Hint: Verify your MongoDB Atlas cluster hostname and ensure your current IP address is allowed in Atlas Network Access.'
      );
    }

    process.exit(1);
  }
};

export default connectDB;
