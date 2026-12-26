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
import cartRoutes from './routes/cartRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import deliveryRoutes from './routes/deliveryRoutes.js';
import invoiceRoutes from './routes/invoiceRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import { handleRazorpayWebhook } from './controllers/paymentController.js';
import AIConversation from './models/AIConversation.js';
import Cart from './models/Cart.js';
import CheckoutSubmission from './models/CheckoutSubmission.js';
import Delivery from './models/Delivery.js';
import Invoice from './models/Invoice.js';
import Order from './models/Order.js';
import Payment from './models/Payment.js';
import WebhookEvent from './models/WebhookEvent.js';
import { PRODUCT_UPLOAD_DIR } from './middleware/uploadMiddleware.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';

// Load environment variables from backend/.env regardless of working directory
dotenv.config({ path: new URL('./.env', import.meta.url) });

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Hide Express fingerprint and apply baseline security headers
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Core middleware
app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);

// Razorpay webhook MUST receive raw Buffer body before global express.json() parsing
app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' }),
  handleRazorpayWebhook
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
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/deliveries', deliveryRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/ai', aiRoutes);

// Error handling middleware
app.use(notFoundHandler);
app.use(errorHandler);

/**
 * Connect to MongoDB Atlas first, then start the HTTP server.
 */
const startServer = async () => {
  await connectDB();

  // Ensure collections exist ahead of multi-document MongoDB transactions
  await Promise.all(
    [
      Cart,
      Order,
      CheckoutSubmission,
      Payment,
      Delivery,
      Invoice,
      WebhookEvent,
      AIConversation,
    ].map((Model) => Model.createCollection().catch(() => {}))
  );

  app.listen(PORT, () => {
    console.log(`SeedLink backend server running on http://localhost:${PORT}`);
  });
};

startServer();
