import crypto from 'crypto';
import Razorpay from 'razorpay';
import { HttpError } from './orderUtils.js';

export const getRazorpayConfig = () => {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
  const isSimulationMode =
    process.env.NODE_ENV === 'test' &&
    process.env.RAZORPAY_TEST_SIMULATION === 'true';

  return {
    keyId,
    keySecret,
    webhookSecret,
    isConfigured: Boolean(keyId && keySecret),
    isSimulationMode,
  };
};

/**
 * Creates a Razorpay payment order via Razorpay Test/Live SDK, or deterministic
 * test-mode gateway order when explicitly running in automated test simulation.
 */
export const createGatewayOrder = async ({
  amountInPaise,
  currency = 'INR',
  receipt,
  notes = {},
}) => {
  const { keyId, keySecret, isConfigured, isSimulationMode } =
    getRazorpayConfig();

  if (isSimulationMode) {
    return {
      id: `order_test_${crypto.randomBytes(6).toString('hex')}`,
      amount: amountInPaise,
      currency,
      receipt,
      status: 'created',
      simulated: true,
    };
  }

  if (!isConfigured) {
    throw new HttpError(
      503,
      'Razorpay payment gateway is not configured on the server. Please select Cash on Delivery or configure Razorpay test keys.'
    );
  }

  const client = new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });

  const order = await client.orders.create({
    amount: amountInPaise,
    currency,
    receipt,
    notes,
  });

  return {
    ...order,
    simulated: false,
  };
};

/**
 * Initiates a full or partial refund through Razorpay Payments Refund API,
 * or returns a deterministic refund object during automated test simulation.
 */
export const createGatewayRefund = async ({
  razorpayPaymentId,
  amountInPaise,
  notes = {},
}) => {
  const { keyId, keySecret, isConfigured, isSimulationMode } =
    getRazorpayConfig();

  if (isSimulationMode) {
    return {
      id: `rfnd_test_${crypto.randomBytes(6).toString('hex')}`,
      payment_id: razorpayPaymentId,
      amount: amountInPaise,
      currency: 'INR',
      status: 'processed',
      simulated: true,
    };
  }

  if (!isConfigured) {
    throw new HttpError(
      503,
      'Razorpay payment gateway is not configured on the server. Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to process refunds.'
    );
  }

  const client = new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });

  const refund = await client.payments.refund(razorpayPaymentId, {
    amount: amountInPaise,
    notes,
  });

  return {
    ...refund,
    simulated: false,
  };
};

const safeHexCompare = (expectedHex, providedHex) => {
  if (!expectedHex || !providedHex || typeof providedHex !== 'string') {
    return false;
  }
  const a = Buffer.from(expectedHex, 'utf8');
  const b = Buffer.from(providedHex.trim(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

/**
 * Verifies Razorpay checkout payment signature using HMAC-SHA256.
 */
export const verifyRazorpayPaymentSignature = ({
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
}) => {
  const { keySecret } = getRazorpayConfig();
  if (!keySecret) return false;

  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  return safeHexCompare(expected, razorpaySignature);
};

/**
 * Verifies Razorpay webhook signature using exact raw request body bytes.
 */
export const verifyRazorpayWebhookSignature = (rawBodyBuffer, signatureHeader) => {
  const { webhookSecret } = getRazorpayConfig();
  if (!webhookSecret || !Buffer.isBuffer(rawBodyBuffer)) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBodyBuffer)
    .digest('hex');

  return safeHexCompare(expected, signatureHeader);
};
