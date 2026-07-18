require('dotenv').config();
const connectDB = require('./config/db');
const Order = require('./models/Order');

const sampleOrders = [
  {
    orderId: "DEL-MUM-1001",
    customerName: "Rajesh Patel",
    city: "Mumbai",
    status: "Delivered",
    deliveryAddress: "Apartment 4B, Sea Breeze Heights, Bandra West, Mumbai, Maharashtra 400050",
    deliveryPartner: {
      name: "Sanjay Deshmukh",
      phone: "+91 98765 43210"
    },
    items: [
      { name: "Smartphone Case", quantity: 1, price: 499 },
      { name: "Fast Charger 20W", quantity: 1, price: 999 }
    ],
    totalAmount: 1498,
    statusHistory: [
      { status: "Pending", timestamp: new Date(Date.now() - 4 * 3600000), updatedBy: "System", notes: "Order placed successfully by customer." },
      { status: "Dispatched", timestamp: new Date(Date.now() - 3 * 3600000), updatedBy: "Admin", notes: "Packed and hand-over to Mumbai Hub 1." },
      { status: "Out for Delivery", timestamp: new Date(Date.now() - 1.5 * 3600000), updatedBy: "Delivery Partner - Sanjay Deshmukh", notes: "Out for delivery from Bandra Hub." },
      { status: "Delivered", timestamp: new Date(Date.now() - 0.5 * 3600000), updatedBy: "Delivery Partner - Sanjay Deshmukh", notes: "Delivered to customer at door step. OTP verified." }
    ]
  },
  {
    orderId: "DEL-DEL-1002",
    customerName: "Priya Sharma",
    city: "Delhi",
    status: "Out for Delivery",
    deliveryAddress: "C-12, Green Park Main, New Delhi, Delhi 110016",
    deliveryPartner: {
      name: "Ramesh Kumar",
      phone: "+91 91234 56789"
    },
    items: [
      { name: "Wireless Earbuds", quantity: 1, price: 2499 }
    ],
    totalAmount: 2499,
    statusHistory: [
      { status: "Pending", timestamp: new Date(Date.now() - 6 * 3600000), updatedBy: "System", notes: "Order received." },
      { status: "Dispatched", timestamp: new Date(Date.now() - 4 * 3600000), updatedBy: "Admin", notes: "Dispatched from Delhi Okhla Warehouse." },
      { status: "Out for Delivery", timestamp: new Date(Date.now() - 1 * 3600000), updatedBy: "Delivery Partner - Ramesh Kumar", notes: "Delivery agent is on the way." }
    ]
  },
  {
    orderId: "DEL-BLR-1003",
    customerName: "Amit Kumar",
    city: "Bangalore",
    status: "Dispatched",
    deliveryAddress: "102, Silicon Valley Residency, HSR Layout Sector 3, Bangalore, Karnataka 560102",
    deliveryPartner: {
      name: "Kiran Prasad",
      phone: "+91 99887 76655"
    },
    items: [
      { name: "Mechanical Keyboard", quantity: 1, price: 4200 },
      { name: "Gaming Mouse Pad", quantity: 1, price: 800 }
    ],
    totalAmount: 5000,
    statusHistory: [
      { status: "Pending", timestamp: new Date(Date.now() - 8 * 3600000), updatedBy: "System", notes: "Payment confirmed." },
      { status: "Dispatched", timestamp: new Date(Date.now() - 5 * 3600000), updatedBy: "Admin", notes: "Dispatched via Bangalore Cargo Terminal." }
    ]
  },
  {
    orderId: "DEL-MAA-1004",
    customerName: "Ananya Iyer",
    city: "Chennai",
    status: "Pending",
    deliveryAddress: "Flat 3A, Temple View Apartments, Mylapore, Chennai, Tamil Nadu 600004",
    deliveryPartner: {
      name: "",
      phone: ""
    },
    items: [
      { name: "Drip Coffee Maker", quantity: 1, price: 3499 },
      { name: "Coffee Mug Set (2 pcs)", quantity: 1, price: 699 }
    ],
    totalAmount: 4198,
    statusHistory: [
      { status: "Pending", timestamp: new Date(Date.now() - 1 * 3600000), updatedBy: "System", notes: "Order created. Awaiting delivery partner assignment." }
    ]
  },
  {
    orderId: "DEL-HYD-1005",
    customerName: "Vikram Singh",
    city: "Hyderabad",
    status: "Pending",
    deliveryAddress: "Plot 88, Jubilee Hills Road No. 10, Hyderabad, Telangana 500033",
    deliveryPartner: {
      name: "",
      phone: ""
    },
    items: [
      { name: "Leather Wallet", quantity: 1, price: 1299 }
    ],
    totalAmount: 1299,
    statusHistory: [
      { status: "Pending", timestamp: new Date(Date.now() - 2 * 3600000), updatedBy: "System", notes: "Order received. Processing in Hyderabad fulfillment center." }
    ]
  },
  {
    orderId: "DEL-PNQ-1006",
    customerName: "Sneha Patil",
    city: "Pune",
    status: "Delivered",
    deliveryAddress: "B-504, Orchid Towers, Baner, Pune, Maharashtra 411045",
    deliveryPartner: {
      name: "Amol Shinde",
      phone: "+91 95432 10987"
    },
    items: [
      { name: "Resistance Bands Set", quantity: 1, price: 899 },
      { name: "Yoga Mat 6mm", quantity: 1, price: 1199 }
    ],
    totalAmount: 2098,
    statusHistory: [
      { status: "Pending", timestamp: new Date(Date.now() - 12 * 3600000), updatedBy: "System", notes: "Order placed." },
      { status: "Dispatched", timestamp: new Date(Date.now() - 10 * 3600000), updatedBy: "Admin", notes: "Dispatched from Pune Hub." },
      { status: "Out for Delivery", timestamp: new Date(Date.now() - 8 * 3600000), updatedBy: "Delivery Partner - Amol Shinde", notes: "Out for delivery in Baner area." },
      { status: "Delivered", timestamp: new Date(Date.now() - 7.5 * 3600000), updatedBy: "Delivery Partner - Amol Shinde", notes: "Delivered to reception." }
    ]
  },
  {
    orderId: "DEL-CCU-1007",
    customerName: "Rahul Chatterjee",
    city: "Kolkata",
    status: "Cancelled",
    deliveryAddress: "45, Salt Lake Sector V, Kolkata, West Bengal 700091",
    deliveryPartner: {
      name: "",
      phone: ""
    },
    items: [
      { name: "Ergonomic Office Chair", quantity: 1, price: 8999 }
    ],
    totalAmount: 8999,
    statusHistory: [
      { status: "Pending", timestamp: new Date(Date.now() - 24 * 3600000), updatedBy: "System", notes: "Order created." },
      { status: "Cancelled", timestamp: new Date(Date.now() - 23.5 * 3600000), updatedBy: "System", notes: "Order cancelled by customer. Refund initiated." }
    ]
  },
  {
    orderId: "DEL-JAI-1008",
    customerName: "Deepika Sharma",
    city: "Jaipur",
    status: "Dispatched",
    deliveryAddress: "D-203, Vaishali Nagar, Jaipur, Rajasthan 302021",
    deliveryPartner: {
      name: "Raju Meena",
      phone: "+91 88877 66554"
    },
    items: [
      { name: "Handmade Ceramic Vase", quantity: 2, price: 1499 }
    ],
    totalAmount: 2998,
    statusHistory: [
      { status: "Pending", timestamp: new Date(Date.now() - 5 * 3600000), updatedBy: "System", notes: "Order created." },
      { status: "Dispatched", timestamp: new Date(Date.now() - 3 * 3600000), updatedBy: "Admin", notes: "Dispatched from Jaipur Center." }
    ]
  }
];

const seedDatabase = async () => {
  try {
    await connectDB();
    
    // Clear existing orders
    await Order.deleteMany({});
    console.log('Cleared existing orders from the database.');

    // Insert sample orders
    const insertedOrders = await Order.insertMany(sampleOrders);
    console.log(`Successfully seeded database with ${insertedOrders.length} sample Indian orders!`);
    
    process.exit(0);
  } catch (error) {
    console.error(`Error seeding database: ${error.message}`);
    process.exit(1);
  }
};

if (require.main === module) {
  seedDatabase();
}

module.exports = { sampleOrders, seedDatabase };
