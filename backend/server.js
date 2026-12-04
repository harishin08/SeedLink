import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import { getRootStatus } from './controllers/healthController.js';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import supplierRoutes from './routes/supplierRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { PRODUCT_UPLOAD_DIR } from './middleware/uploadMiddleware.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';

// Load environment variables from backend/.env regardless of working directory
dotenv.config({ path: new URL('./.env', import.meta.url) });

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
app.use(cookieParser());

// Serve uploaded product images only (supplier license files remain private)
app.use('/uploads/products', express.static(PRODUCT_UPLOAD_DIR));

// API routes
app.get('/', getRootStatus);
app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/supplier', supplierRoutes);
app.use('/api/admin', adminRoutes);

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
