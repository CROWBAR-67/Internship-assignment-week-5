const express = require("express");
const router = express.Router();
const Order = require("../models/Order");

// Helper function to generate a random Order ID
const generateOrderId = () => {
    return "DEL-" + Math.floor(100000 + Math.random() * 900000);
};

// @route   GET api/orders
// @desc    Get all orders (with optional filters for city and status)
// @access  Public
router.get("/", async (req, res) => {
    try {
        const { city, status, search } = req.query;
        let query = {};

        if (city && city !== "All") {
            query.city = { $regex: new RegExp(`^${city}$`, "i") };
        }

        if (status && status !== "All") {
            query.status = status;
        }

        if (search) {
            query.$or = [
                { orderId: { $regex: search, $options: "i" } },
                { customerName: { $regex: search, $options: "i" } },
                { city: { $regex: search, $options: "i" } }
            ];
        }

        const orders = await Order.find(query).sort({ createdAt: -1 });
        res.json(orders);
    } catch (err) {
        console.error("Fetch orders error:", err.message);
        res.status(500).json({ message: "Server error while fetching orders" });
    }
});

// @route   GET api/orders/:idOrOrderId
// @desc    Get a single order by database ID or custom orderId
// @access  Public
router.get("/:idOrOrderId", async (req, res) => {
    try {
        const param = req.params.idOrOrderId;
        let order;

        // Try searching by MongoDB _id first (if it's a valid ObjectId)
        if (param.match(/^[0-9a-fA-F]{24}$/)) {
            order = await Order.findById(param);
        }

        // If not found, try searching by custom orderId
        if (!order) {
            order = await Order.findOne({ orderId: param });
        }

        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        res.json(order);
    } catch (err) {
        console.error("Fetch single order error:", err.message);
        res.status(500).json({ message: "Server error while fetching the order" });
    }
});

// @route   POST api/orders
// @desc    Create a new order
// @access  Public
router.post("/", async (req, res) => {
    const { customerName, city, status, items, totalAmount, deliveryAddress, deliveryPartnerName } = req.body;

    if (!customerName || !city || !deliveryAddress) {
        return res.status(400).json({ message: "Please provide customer name, city, and delivery address" });
    }

    try {
        const calculatedTotal = items && items.length > 0 
            ? items.reduce((sum, item) => sum + (item.price * item.quantity), 0)
            : (totalAmount || 0);

        const order = new Order({
            orderId: req.body.orderId || generateOrderId(),
            customerName,
            city,
            status: status || "Order Placed",
            items: items || [],
            totalAmount: calculatedTotal,
            deliveryAddress,
            deliveryPartnerName: deliveryPartnerName || ""
        });

        await order.save();
        res.status(201).json(order);
    } catch (err) {
        console.error("Create order error:", err.message);
        res.status(500).json({ message: "Server error while creating the order" });
    }
});

// @route   PUT api/orders/:id
// @desc    Update order details (including status, delivery partner)
// @access  Public
router.put("/:id", async (req, res) => {
    const { status, deliveryPartnerName, customerName, city, deliveryAddress } = req.body;

    try {
        let order = await Order.findById(req.params.id);
        if (!order) {
            // Also try by custom orderId
            order = await Order.findOne({ orderId: req.params.id });
        }

        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        // Update fields if provided
        if (status) order.status = status;
        if (deliveryPartnerName !== undefined) order.deliveryPartnerName = deliveryPartnerName;
        if (customerName) order.customerName = customerName;
        if (city) order.city = city;
        if (deliveryAddress) order.deliveryAddress = deliveryAddress;

        await order.save();
        res.json(order);
    } catch (err) {
        console.error("Update order error:", err.message);
        res.status(500).json({ message: "Server error while updating the order" });
    }
});

// @route   DELETE api/orders/:id
// @desc    Delete an order
// @access  Public
router.delete("/:id", async (req, res) => {
    try {
        let order = await Order.findById(req.params.id);
        if (!order) {
            order = await Order.findOne({ orderId: req.params.id });
        }

        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        await order.deleteOne();
        res.json({ message: "Order removed successfully" });
    } catch (err) {
        console.error("Delete order error:", err.message);
        res.status(500).json({ message: "Server error while deleting the order" });
    }
});

// @route   POST api/orders/seed
// @desc    Seed sample Indian orders
// @access  Public
router.post("/seed", async (req, res) => {
    const sampleOrders = [
        {
            orderId: "DEL-482910",
            customerName: "Aarav Mehta",
            city: "Mumbai",
            status: "Order Placed",
            items: [
                { name: "QuantumPro ANC Headphones", quantity: 1, price: 14999 },
                { name: "ChargePad 3-in-1 Wireless Charger", quantity: 1, price: 3499 }
            ],
            totalAmount: 18498,
            deliveryAddress: "Flat 402, Sea Breeze Apartments, Bandra West, Mumbai",
            deliveryPartnerName: "Sanjay Sawant"
        },
        {
            orderId: "DEL-738291",
            customerName: "Ananya Iyer",
            city: "Bengaluru",
            status: "Preparing",
            items: [
                { name: "AeroLite Mechanical Keyboard", quantity: 1, price: 8499 },
                { name: "NovaGrip Wireless Mouse", quantity: 1, price: 4299 }
            ],
            totalAmount: 12798,
            deliveryAddress: "32, 4th Cross, Indiranagar, Bengaluru",
            deliveryPartnerName: "Karthik Gowda"
        },
        {
            orderId: "DEL-102948",
            customerName: "Rahul Sharma",
            city: "Delhi",
            status: "Out for Delivery",
            items: [
                { name: "ApexView 27\" Curved Monitor", quantity: 1, price: 24999 }
            ],
            totalAmount: 24999,
            deliveryAddress: "H-12, Main Market, Rajouri Garden, New Delhi",
            deliveryPartnerName: "Satish Kumar"
        },
        {
            orderId: "DEL-849201",
            customerName: "Priyanka Sen",
            city: "Kolkata",
            status: "Delivered",
            items: [
                { name: "QuantumPro ANC Headphones", quantity: 1, price: 14999 }
            ],
            totalAmount: 14999,
            deliveryAddress: "Block GB, Salt Lake Sector 3, Kolkata",
            deliveryPartnerName: "Prasenjit Dey"
        },
        {
            orderId: "DEL-647382",
            customerName: "Vikram Reddy",
            city: "Hyderabad",
            status: "Cancelled",
            items: [
                { name: "AeroLite Mechanical Keyboard", quantity: 2, price: 8499 }
            ],
            totalAmount: 16998,
            deliveryAddress: "Apartment 10C, Hilltop Residency, Jubilee Hills, Hyderabad",
            deliveryPartnerName: ""
        },
        {
            orderId: "DEL-392019",
            customerName: "Meera Patel",
            city: "Pune",
            status: "Order Placed",
            items: [
                { name: "NovaGrip Wireless Mouse", quantity: 2, price: 4299 },
                { name: "ChargePad 3-in-1 Wireless Charger", quantity: 1, price: 3499 }
            ],
            totalAmount: 12097,
            deliveryAddress: "Flat 12, Swapna Shilp Society, Kothrud, Pune",
            deliveryPartnerName: "Vinayak Shinde"
        },
        {
            orderId: "DEL-502941",
            customerName: "Aditya Verma",
            city: "Jaipur",
            status: "Preparing",
            items: [
                { name: "ApexView 27\" Curved Monitor", quantity: 1, price: 24999 },
                { name: "AeroLite Mechanical Keyboard", quantity: 1, price: 8499 }
            ],
            totalAmount: 33498,
            deliveryAddress: "14, Govind Marg, Raja Park, Jaipur",
            deliveryPartnerName: "Rajesh Shekhawat"
        }
    ];

    try {
        // Clear existing orders first to avoid duplicates or keep clean
        await Order.deleteMany({});
        const createdOrders = await Order.insertMany(sampleOrders);
        res.status(201).json({
            message: "Sample orders seeded successfully!",
            count: createdOrders.length,
            orders: createdOrders
        });
    } catch (err) {
        console.error("Seed orders error:", err.message);
        res.status(500).json({ message: "Server error while seeding orders" });
    }
});

module.exports = router;
