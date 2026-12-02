import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import { getRootStatus } from './controllers/healthController.js';
import healthRoutes from './routes/healthRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';

// Load environment variables from .env
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Core middleware
app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API routes
app.get('/', getRootStatus);
app.use('/api', healthRoutes);

// Error handling middleware
app.use(notFoundHandler);
app.use(errorHandler);

/**
 * Connect to MongoDB Atlas first, then start the HTTP server.
 */
const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`SeedLink backend server running on http://localhost:${PORT}`);
  });
};

startServer();
