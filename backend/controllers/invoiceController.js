import crypto from 'crypto';
import mongoose from 'mongoose';
import PDFDocument from 'pdfkit';
import Invoice from '../models/Invoice.js';
import Order from '../models/Order.js';
import { roundCurrency } from '../utils/orderUtils.js';

const generateInvoiceNumber = (dateInput = new Date()) => {
  const d = new Date(dateInput);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `INV-${y}${m}${day}-${rand}`;
};

const formatPdfCurrency = (val) => {
  const num = Number(val || 0);
  return `Rs. ${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const formatPdfDate = (dateInput) => {
  if (!dateInput) return 'N/A';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

/**
 * Creates or synchronizes an Invoice document strictly from trusted Order and User records.
 * Never fabricates GST or tax values when none exist on the verified supplier profile.
 */
export const ensureInvoiceForOrder = async (orderId) => {
  const order = await Order.findById(orderId)
    .populate('farmer', 'fullName email mobileNumber')
    .populate(
      'supplier',
      'fullName email mobileNumber state district supplierDetails.businessName supplierDetails.gstNumber'
    );

  if (!order) return null;

  const subtotal = roundCurrency(order.orderTotal);
  const deliveryCharges = roundCurrency(order.deliveryCharges || 0);
  const finalAmount = roundCurrency(subtotal + deliveryCharges);
  const verifiedGst =
    order.supplier?.supplierDetails?.gstNumber?.trim() || '';

  let invoice = await Invoice.findOne({ order: order._id });
  if (!invoice) {
    invoice = await Invoice.create({
      invoiceNumber: generateInvoiceNumber(order.orderDate || order.createdAt),
      order: order._id,
      orderNumber: order.orderNumber,
      checkoutGroupId: order.checkoutGroupId,
      farmer: order.farmer?._id || order.farmer,
      supplier: order.supplier?._id || order.supplier,
      farmerDetails: {
        fullName: order.farmer?.fullName || order.farmerSnapshot?.fullName || '',
        email: order.farmer?.email || order.farmerSnapshot?.email || '',
        mobileNumber:
          order.farmer?.mobileNumber || order.farmerSnapshot?.mobileNumber || '',
        deliveryAddress: {
          recipientName: order.deliveryAddress?.recipientName || '',
          phoneNumber: order.deliveryAddress?.phoneNumber || '',
          addressLine: order.deliveryAddress?.addressLine || '',
          village: order.deliveryAddress?.village || '',
          district: order.deliveryAddress?.district || '',
          state: order.deliveryAddress?.state || '',
          pincode: order.deliveryAddress?.pincode || '',
        },
      },
      supplierDetails: {
        businessName:
          order.supplier?.supplierDetails?.businessName ||
          order.supplierSnapshot?.businessName ||
          '',
        fullName:
          order.supplier?.fullName || order.supplierSnapshot?.fullName || '',
        email: order.supplier?.email || order.supplierSnapshot?.email || '',
        mobileNumber:
          order.supplier?.mobileNumber ||
          order.supplierSnapshot?.mobileNumber ||
          '',
        district:
          order.supplier?.district || order.supplierSnapshot?.district || '',
        state: order.supplier?.state || order.supplierSnapshot?.state || '',
        gstNumber: verifiedGst,
      },
      items: (order.items || []).map((it) => ({
        productName: it.productName,
        brand: it.brand || '',
        packageSize: it.packageSize,
        unit: it.unit,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        itemSubtotal: it.itemSubtotal,
      })),
      subtotal,
      deliveryCharges,
      finalAmount,
      paymentMethod: order.paymentMethod || 'cod',
      paymentStatus: order.paymentStatus || 'pending',
      invoiceDate: order.orderDate || order.createdAt || new Date(),
    });
  } else {
    // Keep payment status and trusted totals synced
    let changed = false;
    if (invoice.paymentMethod !== (order.paymentMethod || 'cod')) {
      invoice.paymentMethod = order.paymentMethod || 'cod';
      changed = true;
    }
    if (invoice.paymentStatus !== (order.paymentStatus || 'pending')) {
      invoice.paymentStatus = order.paymentStatus || 'pending';
      changed = true;
    }
    if (invoice.finalAmount !== finalAmount) {
      invoice.subtotal = subtotal;
      invoice.deliveryCharges = deliveryCharges;
      invoice.finalAmount = finalAmount;
      changed = true;
    }
    if (changed) {
      await invoice.save();
    }
  }

  return invoice;
};

const canAccessOrderInvoice = (orderOrInvoice, user) => {
  if (!orderOrInvoice || !user) return false;
  if (user.role === 'admin') return true;
  const uid = user._id.toString();
  const farmerId = (orderOrInvoice.farmer?._id || orderOrInvoice.farmer)?.toString();
  const supplierId = (orderOrInvoice.supplier?._id || orderOrInvoice.supplier)?.toString();
  if (user.role === 'farmer') return farmerId === uid;
  if (user.role === 'supplier') return supplierId === uid;
  return false;
};

/**
 * @desc    List invoices accessible to current role (Farmer: own, Supplier: own, Admin: all)
 * @route   GET /api/invoices
 * @access  Private (Farmer, Supplier, Admin)
 */
export const getInvoices = async (req, res, next) => {
  try {
    const orderFilter = {
      $or: [
        { status: { $nin: ['cancelled', 'rejected'] } },
        { paymentStatus: { $in: ['paid', 'refunded', 'partially_refunded'] } },
      ],
    };
    if (req.user.role === 'farmer') orderFilter.farmer = req.user._id;
    if (req.user.role === 'supplier') orderFilter.supplier = req.user._id;

    const { q } = req.query;
    if (q && typeof q === 'string' && q.trim()) {
      const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      orderFilter.$and = [
        { $or: orderFilter.$or },
        { $or: [{ orderNumber: regex }, { checkoutGroupId: regex }] },
      ];
      delete orderFilter.$or;
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      Order.find(orderFilter)
        .select('_id')
        .sort({ orderDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(orderFilter),
    ]);

    const invoices = [];
    for (const ord of orders) {
      const inv = await ensureInvoiceForOrder(ord._id);
      if (inv) invoices.push(inv);
    }

    return res.status(200).json({
      success: true,
      invoices,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Get invoice details for a single supplier order
 * @route   GET /api/invoices/:orderId
 * @access  Private (Farmer, Supplier, Admin)
 */
export const getInvoiceByOrderId = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID format.',
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    if (!canAccessOrderInvoice(order, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You cannot access another user’s invoice.',
      });
    }

    if (
      ['cancelled', 'rejected'].includes(order.status) &&
      !['paid', 'refunded', 'partially_refunded'].includes(order.paymentStatus)
    ) {
      return res.status(400).json({
        success: false,
        message: `No invoice is available for an unpaid ${order.status} order.`,
      });
    }

    const invoice = await ensureInvoiceForOrder(orderId);

    return res.status(200).json({
      success: true,
      invoice,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Generate and download a SeedLink PDF invoice for a single supplier order
 * @route   GET /api/invoices/:orderId/download
 * @access  Private (Farmer, Supplier, Admin)
 */
export const downloadInvoicePdf = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID format.',
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    if (!canAccessOrderInvoice(order, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You cannot download another user’s invoice.',
      });
    }

    if (
      ['cancelled', 'rejected'].includes(order.status) &&
      !['paid', 'refunded', 'partially_refunded'].includes(order.paymentStatus)
    ) {
      return res.status(400).json({
        success: false,
        message: `No invoice is available for an unpaid ${order.status} order.`,
      });
    }

    const invoice = await ensureInvoiceForOrder(orderId);
    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: 'Invoice could not be generated.',
      });
    }

    const doc = new PDFDocument({ size: 'A4', margin: 45 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('error', (pdfErr) => next(pdfErr));
    doc.on('end', () => {
      const pdfBuffer = Buffer.concat(chunks);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="SeedLink-Invoice-${invoice.orderNumber}.pdf"`
      );
      res.setHeader('Content-Length', String(pdfBuffer.length));
      res.status(200).send(pdfBuffer);
    });

    // Header Branding
    doc
      .rect(45, 40, 505, 62)
      .fill('#15803d');

    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(20)
      .text('SeedLink', 60, 52);

    doc
      .font('Helvetica')
      .fontSize(9.5)
      .text('Verified Seeds & Fertilizer Marketplace', 60, 76);

    doc
      .font('Helvetica-Bold')
      .fontSize(15)
      .text('ORDER INVOICE', 380, 54, { align: 'right', width: 155 });
    doc
      .font('Helvetica')
      .fontSize(9)
      .text(invoice.invoiceNumber, 380, 74, { align: 'right', width: 155 });

    doc.fillColor('#0f172a');
    let y = 122;

    // Metadata Row
    doc.font('Helvetica-Bold').fontSize(9.5).text('Order Details', 45, y);
    doc.text('Payment Details', 320, y);
    y += 15;

    doc.font('Helvetica').fontSize(9);
    doc.text(`Order Number: ${invoice.orderNumber}`, 45, y);
    doc.text(
      `Payment Method: ${
        invoice.paymentMethod === 'razorpay'
          ? 'Razorpay Online'
          : 'Cash on Delivery (COD)'
      }`,
      320,
      y
    );
    y += 14;
    doc.text(`Checkout Group: ${invoice.checkoutGroupId}`, 45, y);
    doc.text(
      `Payment Status: ${String(invoice.paymentStatus || 'pending').toUpperCase()}`,
      320,
      y
    );
    y += 14;
    doc.text(`Invoice Date: ${formatPdfDate(invoice.invoiceDate)}`, 45, y);
    y += 22;

    // Farmer & Supplier Columns
    doc
      .moveTo(45, y)
      .lineTo(550, y)
      .strokeColor('#cbd5e1')
      .stroke();
    y += 12;

    const f = invoice.farmerDetails || {};
    const addr = f.deliveryAddress || {};
    const s = invoice.supplierDetails || {};

    doc.font('Helvetica-Bold').fontSize(10).text('Billed To (Farmer)', 45, y);
    doc.text('Sold By (Verified Supplier)', 320, y);
    y += 15;

    const leftStartY = y;
    doc.font('Helvetica-Bold').fontSize(9.5).text(f.fullName || 'Farmer', 45, y, { width: 250 });
    y = doc.y + 2;
    doc.font('Helvetica').fontSize(9);
    if (f.mobileNumber) {
      doc.text(`Phone: ${f.mobileNumber}`, 45, y, { width: 250 });
      y = doc.y + 2;
    }
    if (f.email) {
      doc.text(`Email: ${f.email}`, 45, y, { width: 250 });
      y = doc.y + 2;
    }
    doc.text(
      `Deliver To: ${addr.recipientName || ''} (${addr.phoneNumber || ''})`,
      45,
      y,
      { width: 250 }
    );
    y = doc.y + 2;
    doc.text(
      `${addr.addressLine || ''}${addr.village ? `, ${addr.village}` : ''}`,
      45,
      y,
      { width: 250 }
    );
    y = doc.y + 2;
    doc.text(
      `${addr.district || ''}, ${addr.state || ''} - ${addr.pincode || ''}`,
      45,
      y,
      { width: 250 }
    );
    const leftEndY = doc.y;

    let sy = leftStartY;
    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text(s.businessName || s.fullName || 'Supplier', 320, sy, { width: 230 });
    sy = doc.y + 2;
    doc.font('Helvetica').fontSize(9);
    if (s.fullName) {
      doc.text(`Contact: ${s.fullName}`, 320, sy, { width: 230 });
      sy = doc.y + 2;
    }
    if (s.mobileNumber) {
      doc.text(`Phone: ${s.mobileNumber}`, 320, sy, { width: 230 });
      sy = doc.y + 2;
    }
    if (s.district || s.state) {
      doc.text(
        `Location: ${[s.district, s.state].filter(Boolean).join(', ')}`,
        320,
        sy,
        { width: 230 }
      );
      sy = doc.y + 2;
    }
    if (s.gstNumber) {
      doc.text(`GSTIN: ${s.gstNumber}`, 320, sy, { width: 230 });
      sy = doc.y + 2;
    }

    y = Math.max(leftEndY, doc.y) + 22;

    // Items Table Header
    doc.rect(45, y, 505, 22).fill('#f0fdf4');
    doc.fillColor('#14532d').font('Helvetica-Bold').fontSize(9);
    doc.text('#', 52, y + 6, { width: 20 });
    doc.text('Product', 75, y + 6, { width: 200 });
    doc.text('Pack', 280, y + 6, { width: 65 });
    doc.text('Qty', 350, y + 6, { width: 35, align: 'right' });
    doc.text('Unit Price', 392, y + 6, { width: 70, align: 'right' });
    doc.text('Subtotal', 468, y + 6, { width: 75, align: 'right' });
    y += 26;

    doc.fillColor('#0f172a').font('Helvetica').fontSize(9);

    (invoice.items || []).forEach((item, index) => {
      if (y > 700) {
        doc.addPage();
        y = 50;
      }

      doc.text(String(index + 1), 52, y, { width: 20 });
      doc.text(
        `${item.productName}${item.brand ? ` (${item.brand})` : ''}`,
        75,
        y,
        { width: 200 }
      );
      const rowBottom = doc.y;
      doc.text(`${item.packageSize} ${item.unit}`, 280, y, { width: 65 });
      doc.text(String(item.quantity), 350, y, { width: 35, align: 'right' });
      doc.text(formatPdfCurrency(item.unitPrice), 392, y, {
        width: 70,
        align: 'right',
      });
      doc.text(formatPdfCurrency(item.itemSubtotal), 468, y, {
        width: 75,
        align: 'right',
      });

      y = Math.max(rowBottom, doc.y) + 8;
      doc
        .moveTo(45, y - 3)
        .lineTo(550, y - 3)
        .strokeColor('#e2e8f0')
        .stroke();
    });

    y += 12;

    // Totals Box
    doc.font('Helvetica').fontSize(9.5);
    doc.text('Subtotal:', 360, y, { width: 100, align: 'right' });
    doc.text(formatPdfCurrency(invoice.subtotal), 468, y, {
      width: 75,
      align: 'right',
    });
    y += 16;

    doc.text('Delivery Charges:', 360, y, { width: 100, align: 'right' });
    doc.text(formatPdfCurrency(invoice.deliveryCharges), 468, y, {
      width: 75,
      align: 'right',
    });
    y += 18;

    doc.rect(355, y - 4, 195, 24).fill('#f0fdf4');
    doc.fillColor('#14532d').font('Helvetica-Bold').fontSize(10.5);
    doc.text('Final Amount:', 360, y + 2, { width: 100, align: 'right' });
    doc.text(formatPdfCurrency(invoice.finalAmount), 468, y + 2, {
      width: 75,
      align: 'right',
    });

    y += 42;
    doc
      .fillColor('#64748b')
      .font('Helvetica')
      .fontSize(8.5)
      .text(
        'This is a system-generated supplier order invoice from SeedLink Verified Seeds & Fertilizer Platform.',
        45,
        y,
        { align: 'center', width: 505 }
      );

    doc.end();
  } catch (err) {
    return next(err);
  }
};
