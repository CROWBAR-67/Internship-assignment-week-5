require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const Order = require('./models/Order');
const { sampleOrders } = require('./seed');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB().then(async () => {
  try {
    // Auto-seed if database is empty
    const count = await Order.countDocuments();
    if (count === 0) {
      console.log('Database is empty. Running auto-seed with Indian delivery data...');
      await Order.insertMany(sampleOrders);
      console.log(`Seeded ${sampleOrders.length} orders successfully.`);
    }
  } catch (err) {
    console.error('Error during auto-seeding:', err.message);
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Logger middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// API Routes

// Health Check
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Order tracking backend is operational.' });
});

// 1. GET /api/orders - List and filter orders
app.get('/api/orders', async (req, res) => {
  try {
    const { city, status, search } = req.query;
    const query = {};

    if (city) {
      query.city = new RegExp(`^${city}$`, 'i');
    }

    if (status) {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { orderId: new RegExp(search, 'i') },
        { customerName: new RegExp(search, 'i') }
      ];
    }

    const orders = await Order.find(query).sort({ updatedAt: -1 });
    res.json(orders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// 2. GET /api/orders/:orderId - Get single order details
app.get('/api/orders/:orderId', async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json(order);
  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({ error: 'Failed to fetch order details' });
  }
});

// 3. POST /api/orders - Create a new order
app.post('/api/orders', async (req, res) => {
  try {
    const { customerName, city, deliveryAddress, items, deliveryPartnerName, deliveryPartnerPhone } = req.body;

    if (!customerName || !city || !deliveryAddress || !items || items.length === 0) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Generate unique order ID: DEL-[CITY]-1000 + random 4 digit
    const cityPrefix = city.slice(0, 3).toUpperCase();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderId = `DEL-${cityPrefix}-${randomSuffix}`;

    const totalAmount = items.reduce((acc, item) => acc + (item.price * item.quantity), 0);

    const newOrder = new Order({
      orderId,
      customerName,
      city,
      deliveryAddress,
      status: 'Pending',
      deliveryPartner: {
        name: deliveryPartnerName || '',
        phone: deliveryPartnerPhone || ''
      },
      items,
      totalAmount,
      statusHistory: [{
        status: 'Pending',
        updatedBy: 'System',
        notes: 'Order registered and awaiting shipment.'
      }]
    });

    const savedOrder = await newOrder.save();
    res.status(201).json(savedOrder);
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// 4. PUT /api/orders/:orderId/status - Update order status
app.put('/api/orders/:orderId/status', async (req, res) => {
  try {
    const { status, updatedBy, notes, deliveryPartnerName, deliveryPartnerPhone } = req.body;
    const validStatuses = ['Pending', 'Dispatched', 'Out for Delivery', 'Delivered', 'Cancelled'];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid or missing status parameter' });
    }

    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Check if status is already the same to avoid duplicates
    order.status = status;
    order.statusHistory.push({
      status,
      timestamp: new Date(),
      updatedBy: updatedBy || 'Admin',
      notes: notes || `Status updated to ${status}.`
    });

    if (deliveryPartnerName !== undefined) {
      order.deliveryPartner.name = deliveryPartnerName;
    }
    if (deliveryPartnerPhone !== undefined) {
      order.deliveryPartner.phone = deliveryPartnerPhone;
    }

    // Save changes
    order.updatedAt = new Date();
    await order.save();

    res.json(order);
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

// 5. POST /api/orders/reset - Reset database to seed data
app.post('/api/orders/reset', async (req, res) => {
  try {
    await Order.deleteMany({});
    const inserted = await Order.insertMany(sampleOrders);
    res.json({ message: 'Database reset and seeded successfully!', count: inserted.length });
  } catch (error) {
    console.error('Error resetting database:', error);
    res.status(500).json({ error: 'Failed to reset database' });
  }
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something broke!' });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`API endpoints accessible under http://localhost:${PORT}/api`);
});
