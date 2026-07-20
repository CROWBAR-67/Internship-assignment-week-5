import { useState, useEffect, useCallback, useRef } from "react";
import { api } from "./api";
import {
    MapPin,
    ShoppingBag,
    CheckCircle2,
    Clock,
    Truck,
    User,
    Plus,
    Search,
    Database,
    RefreshCw,
    AlertCircle,
    XCircle,
    ChefHat,
    IndianRupee,
    Trash2,
    Settings,
    Copy,
    Check
} from "lucide-react";

// Premium Tech Items for Order Creation Form
const MENU_ITEMS = [
    { id: "headphones", name: "QuantumPro ANC Headphones", price: 14999, image: "/headphones.jpg", desc: "Studio-grade active noise cancelling over-ear headphones." },
    { id: "keyboard", name: "AeroLite Mechanical Keyboard", price: 8499, image: "/keyboard.jpg", desc: "Sleek low-profile mechanical keyboard with hot-swappable switches." },
    { id: "mouse", name: "NovaGrip Wireless Mouse", price: 4299, image: "/mouse.jpg", desc: "Ergonomic 16K DPI wireless gaming mouse." },
    { id: "monitor", name: "ApexView 27\" Curved Monitor", price: 24999, image: "/monitor.jpg", desc: "27-inch QHD 144Hz curved monitor." },
    { id: "charger", name: "ChargePad 3-in-1 Wireless Charger", price: 3499, image: "/charger.jpg", desc: "Fast-wireless charging stand for phone, watch, and earbuds." }
];

const CITIES = ["Delhi", "Mumbai", "Bengaluru", "Hyderabad", "Kolkata", "Chennai", "Pune", "Jaipur"];

const STATUS_FLOW = ["Order Placed", "Preparing", "Out for Delivery", "Delivered"];

const QUICK_COMBOS = [
    {
        name: "Pro Gaming Bundle",
        city: "Mumbai",
        address: "Flat 402, Sea Breeze Apartments, Bandra West",
        items: [
            { name: "AeroLite Mechanical Keyboard", quantity: 1, price: 8499 },
            { name: "NovaGrip Wireless Mouse", quantity: 1, price: 4299 }
        ]
    },
    {
        name: "Developer Station",
        city: "Bengaluru",
        address: "32, 4th Cross, Indiranagar",
        items: [
            { name: "ApexView 27\" Curved Monitor", quantity: 1, price: 24999 },
            { name: "AeroLite Mechanical Keyboard", quantity: 1, price: 8499 },
            { name: "QuantumPro ANC Headphones", quantity: 1, price: 14999 }
        ]
    },
    {
        name: "Mobile Audio Pack",
        city: "Delhi",
        address: "H-12, Main Market, Rajouri Garden",
        items: [
            { name: "QuantumPro ANC Headphones", quantity: 1, price: 14999 },
            { name: "ChargePad 3-in-1 Wireless Charger", quantity: 1, price: 3499 }
        ]
    }
];

function App() {
    // Role selection: "customer", "partner", "admin"
    const [role, setRole] = useState("customer");
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [toast, setToast] = useState(null);
    const [copiedId, setCopiedId] = useState(null);

    // Filter states
    const [filterCity, setFilterCity] = useState("All");
    const [filterStatus, setFilterStatus] = useState("All");
    const [searchTerm, setSearchTerm] = useState("");

    // Auto-refresh states
    const [autoRefresh, setAutoRefresh] = useState(true);
    const refreshTimer = useRef(null);

    // Customer states
    const [trackOrderId, setTrackOrderId] = useState("");
    const [trackedOrder, setTrackedOrder] = useState(null);
    const [newCustomerName, setNewCustomerName] = useState("");
    const [newCity, setNewCity] = useState("Mumbai");
    const [newAddress, setNewAddress] = useState("");
    const [newItems, setNewItems] = useState({}); // { [itemId]: quantity }

    // Partner states
    const [partnerCity, setPartnerCity] = useState("Mumbai");
    const [partnerName, setPartnerName] = useState(localStorage.getItem("partnerName") || "");

    // Admin updates state
    const [adminStatusUpdate, setAdminStatusUpdate] = useState("");
    const [adminPartnerUpdate, setAdminPartnerUpdate] = useState("");

    // Notification Helper
    const showToast = (message, type = "info") => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    };

    // Copy to clipboard helper
    const handleCopy = (text) => {
        navigator.clipboard.writeText(text);
        setCopiedId(text);
        showToast(`Copied Order ID: ${text}`, "success");
        setTimeout(() => setCopiedId(null), 2000);
    };

    // Fetch Orders from DB
    const fetchOrders = useCallback(async () => {
        try {
            // Fetch all for admin or filtered
            const filters = {
                city: filterCity,
                status: filterStatus,
                search: searchTerm
            };
            const data = await api.getOrders(filters);
            setOrders(data);

            // Keep selected order state updated with latest data
            if (selectedOrder) {
                const updatedSelected = data.find(o => o._id === selectedOrder._id || o.orderId === selectedOrder.orderId);
                if (updatedSelected) {
                    setSelectedOrder(updatedSelected);
                }
            }

            // Keep customer tracked order updated
            if (trackedOrder) {
                const updatedTracked = data.find(o => o.orderId === trackedOrder.orderId);
                if (updatedTracked) {
                    setTrackedOrder(updatedTracked);
                }
            }
        } catch (err) {
            console.error("Error fetching orders:", err);
            // Don't show toast on auto-poll to prevent spam
            if (!autoRefresh) {
                showToast("Failed to fetch orders from server", "error");
            }
        }
    }, [filterCity, filterStatus, searchTerm, selectedOrder, trackedOrder, autoRefresh]);

    // Setup periodic refresh
    useEffect(() => {
        fetchOrders();
        if (autoRefresh) {
            refreshTimer.current = setInterval(() => {
                fetchOrders();
            }, 8000);
        }
        return () => {
            if (refreshTimer.current) clearInterval(refreshTimer.current);
        };
    }, [autoRefresh, fetchOrders]);

    // Track an order manually (Customer View)
    const handleTrackOrder = async (e) => {
        if (e) e.preventDefault();
        if (!trackOrderId.trim()) {
            showToast("Please enter an Order ID", "warning");
            return;
        }

        setLoading(true);
        try {
            const data = await api.getOrder(trackOrderId.trim());
            setTrackedOrder(data);
            showToast("Order tracked successfully!", "success");
        } catch (err) {
            showToast(err.message || "Order not found", "error");
            setTrackedOrder(null);
        } finally {
            setLoading(false);
        }
    };

    // Place an Order (Customer View)
    const handlePlaceOrder = async (e) => {
        e.preventDefault();
        if (!newCustomerName.trim()) {
            showToast("Please enter your name", "warning");
            return;
        }
        if (!newAddress.trim()) {
            showToast("Please enter your delivery address", "warning");
            return;
        }

        // Build items array
        const selectedItems = [];
        Object.entries(newItems).forEach(([itemId, qty]) => {
            if (qty > 0) {
                const item = MENU_ITEMS.find(m => m.id === itemId);
                if (item) {
                    selectedItems.push({
                        name: item.name,
                        quantity: qty,
                        price: item.price
                    });
                }
            }
        });

        if (selectedItems.length === 0) {
            showToast("Please add at least one item to your order", "warning");
            return;
        }

        setLoading(true);
        try {
            const orderPayload = {
                customerName: newCustomerName,
                city: newCity,
                deliveryAddress: newAddress,
                items: selectedItems,
                status: "Order Placed"
            };

            const newOrder = await api.createOrder(orderPayload);
            showToast(`Order placed successfully! ID: ${newOrder.orderId}`, "success");
            
            // Set tracking ID immediately for tracking view
            setTrackOrderId(newOrder.orderId);
            setTrackedOrder(newOrder);

            // Reset form
            setNewCustomerName("");
            setNewAddress("");
            setNewItems({});
            
            // Refresh main order list
            fetchOrders();
        } catch (err) {
            showToast(err.message || "Failed to place order", "error");
        } finally {
            setLoading(false);
        }
    };

    // Populate a quick combo
    const applyCombo = (combo) => {
        setNewCity(combo.city);
        setNewAddress(combo.address);
        
        const itemsMap = {};
        combo.items.forEach(comboItem => {
            const menuItem = MENU_ITEMS.find(m => m.name === comboItem.name);
            if (menuItem) {
                itemsMap[menuItem.id] = comboItem.quantity;
            }
        });
        setNewItems(itemsMap);
        showToast(`Applied ${combo.name} combo!`, "info");
    };

    // Increment / Decrement menu item count
    const adjustItemQty = (id, delta) => {
        setNewItems(prev => {
            const current = prev[id] || 0;
            const updated = Math.max(0, current + delta);
            return { ...prev, [id]: updated };
        });
    };

    // Seed Database
    const handleSeedDB = async () => {
        setLoading(true);
        try {
            const result = await api.seedOrders();
            showToast(result.message || "Database seeded successfully!", "success");
            fetchOrders();
            // Clear tracking if no longer existing
            setTrackedOrder(null);
            setSelectedOrder(null);
        } catch (err) {
            showToast("Failed to seed database: " + err.message, "error");
        } finally {
            setLoading(false);
        }
    };

    // Update Status / Delivery Partner (Admin View)
    const handleAdminUpdate = async (orderIdToUpdate) => {
        if (!adminStatusUpdate && !adminPartnerUpdate) {
            showToast("No updates specified", "warning");
            return;
        }

        setLoading(true);
        try {
            const payload = {};
            if (adminStatusUpdate) payload.status = adminStatusUpdate;
            if (adminPartnerUpdate !== undefined) payload.deliveryPartnerName = adminPartnerUpdate;

            const updated = await api.updateOrder(orderIdToUpdate, payload);
            showToast(`Order ${updated.orderId} updated!`, "success");
            
            // Refresh data
            fetchOrders();
        } catch (err) {
            showToast("Failed to update order: " + err.message, "error");
        } finally {
            setLoading(false);
        }
    };

    // Delete Order (Admin View)
    const handleAdminDelete = async (orderIdToDelete) => {
        if (!window.confirm("Are you sure you want to delete this order?")) return;
        
        setLoading(true);
        try {
            await api.deleteOrder(orderIdToDelete);
            showToast("Order deleted successfully", "success");
            setSelectedOrder(null);
            if (trackedOrder && trackedOrder._id === orderIdToDelete) {
                setTrackedOrder(null);
            }
            fetchOrders();
        } catch (err) {
            showToast("Failed to delete order: " + err.message, "error");
        } finally {
            setLoading(false);
        }
    };

    // Update Order Status (Delivery Partner View)
    const handlePartnerUpdate = async (orderIdToUpdate, newStatus) => {
        if (!partnerName.trim()) {
            showToast("Please enter your name under 'Delivery Partner Name' first!", "warning");
            return;
        }
        
        // Save partner name to localstorage
        localStorage.setItem("partnerName", partnerName);

        setLoading(true);
        try {
            const payload = {
                status: newStatus,
                deliveryPartnerName: partnerName
            };
            const updated = await api.updateOrder(orderIdToUpdate, payload);
            showToast(`Order ${updated.orderId} status set to: ${newStatus}`, "success");
            fetchOrders();
        } catch (err) {
            showToast("Failed to update status: " + err.message, "error");
        } finally {
            setLoading(false);
        }
    };

    // Sync state for inputs when selectedOrder changes
    useEffect(() => {
        if (selectedOrder) {
            setAdminStatusUpdate(selectedOrder.status);
            setAdminPartnerUpdate(selectedOrder.deliveryPartnerName || "");
        } else {
            setAdminStatusUpdate("");
            setAdminPartnerUpdate("");
        }
    }, [selectedOrder]);

    // Calculate Analytics
    const totalCount = orders.length;
    const deliveredCount = orders.filter(o => o.status === "Delivered").length;
    const activeCount = orders.filter(o => ["Order Placed", "Preparing", "Out for Delivery"].includes(o.status)).length;
    const cancelledCount = orders.filter(o => o.status === "Cancelled").length;
    const totalRevenue = orders
        .filter(o => o.status !== "Cancelled")
        .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    const cityStats = CITIES.map(c => {
        const cityOrders = orders.filter(o => o.city.toLowerCase() === c.toLowerCase());
        const revenue = cityOrders.filter(o => o.status !== "Cancelled").reduce((sum, o) => sum + (o.totalAmount || 0), 0);
        return { city: c, count: cityOrders.length, revenue };
    });

    const getStatusColor = (status) => {
        switch (status) {
            case "Order Placed": return "status-placed";
            case "Preparing": return "status-preparing";
            case "Out for Delivery": return "status-outfordelivery";
            case "Delivered": return "status-delivered";
            case "Cancelled": return "status-cancelled";
            default: return "";
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case "Order Placed": return <ShoppingBag size={16} />;
            case "Preparing": return <ChefHat size={16} />;
            case "Out for Delivery": return <Truck size={16} />;
            case "Delivered": return <CheckCircle2 size={16} />;
            case "Cancelled": return <XCircle size={16} />;
            default: return <Clock size={16} />;
        }
    };

    return (
        <div className="delivery-app">
            {/* SEO title management & Meta details included in app launch */}
            
            {/* Toast Notifications */}
            {toast && (
                <div className={`toast toast-${toast.type} animate-fade-in`}>
                    {toast.type === "success" && <CheckCircle2 size={18} className="text-success" />}
                    {toast.type === "error" && <AlertCircle size={18} className="text-danger" />}
                    {toast.type === "warning" && <AlertCircle size={18} className="text-warning" />}
                    {toast.type === "info" && <Clock size={18} style={{ color: "var(--color-info)" }} />}
                    <span style={{ fontSize: "14px", flexGrow: 1 }}>{toast.message}</span>
                </div>
            )}

            {/* Top Navigation / Branding Header */}
            <header className="main-header">
                <div className="header-logo">
                    <div className="logo-pulse">
                        <Truck size={24} />
                    </div>
                    <div>
                        <h1>BharatExpress</h1>
                        <p>Real-Time Multi-City Delivery Network</p>
                    </div>
                </div>

                <div className="header-controls">
                    {/* Live indicator / Refresh */}
                    <div className="refresh-controls">
                        <label className="toggle-container">
                            <input 
                                type="checkbox" 
                                checked={autoRefresh} 
                                onChange={(e) => setAutoRefresh(e.target.checked)} 
                            />
                            <span className="toggle-slider"></span>
                            <span className="toggle-label">Auto-Refresh (8s)</span>
                        </label>

                        <button 
                            className={`btn-icon ${loading ? "spinning" : ""}`} 
                            onClick={fetchOrders}
                            title="Refresh Now"
                        >
                            <RefreshCw size={16} />
                        </button>
                    </div>

                    {/* Seed Data Button */}
                    <button className="btn-seed" onClick={handleSeedDB} disabled={loading}>
                        <Database size={16} />
                        <span>Reset & Seed DB</span>
                    </button>
                </div>
            </header>

            {/* Persona Switcher Banner */}
            <div className="persona-switcher-container">
                <div className="persona-nav">
                    <button 
                        className={`persona-tab ${role === "customer" ? "active" : ""}`}
                        onClick={() => { setRole("customer"); setSelectedOrder(null); }}
                    >
                        <User size={18} />
                        <div>
                            <span className="title">Customer Portal</span>
                            <span className="subtitle">Track & Place Orders</span>
                        </div>
                    </button>

                    <button 
                        className={`persona-tab ${role === "partner" ? "active" : ""}`}
                        onClick={() => { setRole("partner"); setSelectedOrder(null); }}
                    >
                        <Truck size={18} />
                        <div>
                            <span className="title">Delivery Partner</span>
                            <span className="subtitle">Update & Complete Runs</span>
                        </div>
                    </button>

                    <button 
                        className={`persona-tab ${role === "admin" ? "active" : ""}`}
                        onClick={() => { setRole("admin"); setSelectedOrder(null); }}
                    >
                        <Settings size={18} />
                        <div>
                            <span className="title">Control Center (Admin)</span>
                            <span className="subtitle">Supervise & Analyze</span>
                        </div>
                    </button>
                </div>
            </div>

            {/* Main Workspace Layout */}
            <main className="app-content-area">
                
                {/* 1. CUSTOMER PORTAL */}
                {role === "customer" && (
                    <div className="customer-workspace">
                        <div className="customer-row">
                            
                            {/* Tracking Panel */}
                            <div className="customer-col track-panel">
                                <div className="card tracking-card">
                                    <div className="card-header">
                                        <h2>Track Your Delivery</h2>
                                        <p>Check the live progress of any order across India</p>
                                    </div>
                                    
                                    <form onSubmit={handleTrackOrder} className="tracking-form">
                                        <div className="search-input-group">
                                            <Search className="search-icon" size={18} />
                                            <input 
                                                type="text" 
                                                placeholder="Enter Order ID (e.g. DEL-738291)"
                                                value={trackOrderId}
                                                onChange={(e) => setTrackOrderId(e.target.value)}
                                            />
                                            <button type="submit" className="btn-primary" disabled={loading}>
                                                Track
                                            </button>
                                        </div>
                                    </form>

                                    {/* Tracked Order Result Details */}
                                    {trackedOrder ? (
                                        <div className="tracked-order-results animate-fade-in">
                                            <div className="tracked-order-header">
                                                <div>
                                                    <span className="tracked-id-label">ORDER ID</span>
                                                    <div className="id-holder">
                                                        <h3>{trackedOrder.orderId}</h3>
                                                        <button 
                                                            className="btn-copy" 
                                                            onClick={() => handleCopy(trackedOrder.orderId)}
                                                            title="Copy Order ID"
                                                        >
                                                            {copiedId === trackedOrder.orderId ? <Check size={14} className="text-success" /> : <Copy size={14} />}
                                                        </button>
                                                    </div>
                                                </div>
                                                <span className={`status-badge-lg ${getStatusColor(trackedOrder.status)}`}>
                                                    {getStatusIcon(trackedOrder.status)}
                                                    {trackedOrder.status}
                                                </span>
                                            </div>

                                            {/* Step-by-Step Graphical Timeline */}
                                            {trackedOrder.status === "Cancelled" ? (
                                                <div className="cancelled-timeline-banner">
                                                    <XCircle size={32} className="text-danger" />
                                                    <div>
                                                        <h4>This order was cancelled</h4>
                                                        <p>If you have questions, please reach customer support.</p>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="visual-timeline-horizontal">
                                                    {STATUS_FLOW.map((step, idx) => {
                                                        const currentIdx = STATUS_FLOW.indexOf(trackedOrder.status);
                                                        const isCompleted = idx <= currentIdx;
                                                        const isActive = idx === currentIdx;
                                                        
                                                        return (
                                                            <div key={step} className={`timeline-step ${isCompleted ? "completed" : ""} ${isActive ? "active" : ""}`}>
                                                                <div className="step-node">
                                                                    {isCompleted ? <CheckCircle2 size={16} /> : <span>{idx + 1}</span>}
                                                                </div>
                                                                <span className="step-label">{step}</span>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}

                                            <div className="tracked-details-grid">
                                                <div className="detail-item">
                                                    <span className="lbl">Customer Name</span>
                                                    <span className="val">{trackedOrder.customerName}</span>
                                                </div>
                                                <div className="detail-item">
                                                    <span className="lbl">City Route</span>
                                                    <span className="val">{trackedOrder.city}</span>
                                                </div>
                                                <div className="detail-item">
                                                    <span className="lbl">Delivery Partner</span>
                                                    <span className="val">
                                                        {trackedOrder.deliveryPartnerName ? (
                                                            <span className="has-partner">
                                                                <Truck size={14} /> {trackedOrder.deliveryPartnerName}
                                                            </span>
                                                        ) : (
                                                            <span className="no-partner">Assigning partner...</span>
                                                        )}
                                                    </span>
                                                </div>
                                                <div className="detail-item">
                                                    <span className="lbl">Total Amount</span>
                                                    <span className="val text-highlight"><IndianRupee size={14} />{trackedOrder.totalAmount}</span>
                                                </div>
                                                <div className="detail-item span-2">
                                                    <span className="lbl">Delivery Address</span>
                                                    <span className="val">{trackedOrder.deliveryAddress}</span>
                                                </div>
                                            </div>

                                            <div className="items-list-container">
                                                <h4>Items Ordered</h4>
                                                <div className="items-table">
                                                    {trackedOrder.items && trackedOrder.items.map((item, i) => (
                                                        <div key={i} className="item-row">
                                                            <span>{item.name} <strong className="text-secondary">x{item.quantity}</strong></span>
                                                            <span><IndianRupee size={12} />{item.price * item.quantity}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Allow Cancel if Placed or Preparing */}
                                            {["Order Placed", "Preparing"].includes(trackedOrder.status) && (
                                                <div className="cancel-actions">
                                                    <button 
                                                        className="btn-danger-outline" 
                                                        onClick={() => {
                                                            if (window.confirm("Cancel this order?")) {
                                                                handlePartnerUpdate(trackedOrder._id, "Cancelled");
                                                            }
                                                        }}
                                                    >
                                                        Cancel Order
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="empty-tracking">
                                            <Search size={40} className="text-muted" />
                                            <p>No active order tracked yet. Enter an ID above, or pick one from the recent orders below.</p>
                                        </div>
                                    )}
                                </div>

                                {/* My Recent Orders Local List */}
                                <div className="card recent-orders-card">
                                    <div className="card-header">
                                        <h3>Recent Network Orders</h3>
                                        <p>Select any order from the live system to track it</p>
                                    </div>
                                    {orders.length === 0 ? (
                                        <p className="no-data">No orders available. Use "Reset & Seed DB" to load samples.</p>
                                    ) : (
                                        <div className="recent-orders-list">
                                            {orders.slice(0, 5).map(o => (
                                                <div 
                                                    key={o._id} 
                                                    className={`recent-order-item ${trackedOrder?.orderId === o.orderId ? "selected" : ""}`}
                                                    onClick={() => {
                                                        setTrackOrderId(o.orderId);
                                                        setTrackedOrder(o);
                                                    }}
                                                >
                                                    <div className="info">
                                                        <span className="order-id">{o.orderId}</span>
                                                        <span className="cust">{o.customerName} ({o.city})</span>
                                                    </div>
                                                    <span className={`status-tag ${getStatusColor(o.status)}`}>
                                                        {o.status}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Place New Order Panel */}
                            <div className="customer-col form-panel">
                                <div className="card order-form-card">
                                    <div className="card-header">
                                        <h2>Place a New Order</h2>
                                        <p>Send a fresh delivery run to any city in India</p>
                                    </div>

                                    {/* Quick Combo Selections */}
                                    <div className="combos-section">
                                        <span className="section-label">Quick Combos:</span>
                                        <div className="combo-buttons">
                                            {QUICK_COMBOS.map(c => (
                                                <button 
                                                    key={c.name} 
                                                    type="button" 
                                                    className="btn-combo-pill"
                                                    onClick={() => applyCombo(c)}
                                                >
                                                    {c.name}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <form onSubmit={handlePlaceOrder} className="order-creation-form">
                                        <div className="form-group">
                                            <label>Customer Name</label>
                                            <input 
                                                type="text" 
                                                placeholder="Enter Full Name" 
                                                value={newCustomerName}
                                                onChange={(e) => setNewCustomerName(e.target.value)}
                                                required
                                            />
                                        </div>

                                        <div className="form-row-2">
                                            <div className="form-group">
                                                <label>Delivery City</label>
                                                <select value={newCity} onChange={(e) => setNewCity(e.target.value)}>
                                                    {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                                                </select>
                                            </div>
                                            <div className="form-group">
                                                <label>Delivery Address</label>
                                                <input 
                                                    type="text" 
                                                    placeholder="Street Name, Area" 
                                                    value={newAddress}
                                                    onChange={(e) => setNewAddress(e.target.value)}
                                                    required
                                                />
                                            </div>
                                        </div>

                                        {/* Menu Selection list */}
                                        <div className="menu-selector-container">
                                            <label className="menu-lbl">Select Items & Quantities</label>
                                            <div className="menu-items-grid">
                                                {MENU_ITEMS.map(item => {
                                                    const qty = newItems[item.id] || 0;
                                                    return (
                                                        <div key={item.id} className="menu-qty-row">
                                                             <img src={item.image} alt={item.name} className="item-photo" />
                                                             <div className="item-name-price">
                                                                 <span className="n">{item.name}</span>
                                                                 <span className="d">{item.desc}</span>
                                                                 <span className="p"><IndianRupee size={10} />{item.price}</span>
                                                             </div>
                                                            <div className="qty-controls">
                                                                <button 
                                                                    type="button" 
                                                                    className="btn-qty" 
                                                                    onClick={() => adjustItemQty(item.id, -1)}
                                                                >
                                                                    -
                                                                </button>
                                                                <span className="qty-val">{qty}</span>
                                                                <button 
                                                                    type="button" 
                                                                    className="btn-qty" 
                                                                    onClick={() => adjustItemQty(item.id, 1)}
                                                                >
                                                                    +
                                                                </button>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* Total Summary */}
                                        <div className="form-total-summary">
                                            <span>Order Total:</span>
                                            <span className="total-price">
                                                <IndianRupee size={18} />
                                                {MENU_ITEMS.reduce((sum, item) => sum + (item.price * (newItems[item.id] || 0)), 0)}
                                            </span>
                                        </div>

                                        <button type="submit" className="btn-primary btn-block" disabled={loading}>
                                            <Plus size={18} />
                                            <span>Place Order</span>
                                        </button>
                                    </form>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* 2. DELIVERY PARTNER WORKSPACE */}
                {role === "partner" && (
                    <div className="partner-workspace">
                        <div className="partner-controls-card card">
                            <div className="partner-settings-row">
                                <div className="setting-group">
                                    <label>Your Operational Name</label>
                                    <div className="input-with-icon">
                                        <User size={16} />
                                        <input 
                                            type="text" 
                                            placeholder="Enter Your Name (e.g. Satish Kumar)"
                                            value={partnerName}
                                            onChange={(e) => setPartnerName(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="setting-group">
                                    <label>Operational City Route</label>
                                    <div className="input-with-icon">
                                        <MapPin size={16} />
                                        <select value={partnerCity} onChange={(e) => setPartnerCity(e.target.value)}>
                                            {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                                        </select>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="role-guide-banner">
                                <p><strong>Delivery Partner Mode:</strong> Select your name and city route. You can view all orders routed to your city. You can assign yourself as the partner, set status to "Out for Delivery" and complete runs by setting status to "Delivered".</p>
                            </div>
                        </div>

                        <div className="split-workspace">
                            {/* List of orders in Partner's City */}
                            <div className="workspace-column list-col">
                                <div className="card list-card">
                                    <div className="card-header">
                                        <h2>Active Orders in {partnerCity}</h2>
                                        <p>Select an order to update delivery status</p>
                                    </div>

                                    {orders.filter(o => o.city.toLowerCase() === partnerCity.toLowerCase()).length === 0 ? (
                                        <div className="no-orders-banner">
                                            <ShoppingBag size={32} className="text-muted" />
                                            <p>No orders found for {partnerCity}. Try changing cities, placing a new order for {partnerCity}, or seeding data.</p>
                                        </div>
                                    ) : (
                                        <div className="orders-table-wrapper">
                                            <table className="orders-table">
                                                <thead>
                                                    <tr>
                                                        <th>Order ID</th>
                                                        <th>Customer</th>
                                                        <th>Status</th>
                                                        <th>Partner Assigned</th>
                                                        <th>Total Amount</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {orders
                                                        .filter(o => o.city.toLowerCase() === partnerCity.toLowerCase())
                                                        .map(o => (
                                                            <tr 
                                                                key={o._id}
                                                                className={selectedOrder?._id === o._id ? "selected-row" : ""}
                                                                onClick={() => setSelectedOrder(o)}
                                                            >
                                                                <td>
                                                                    <span className="order-id-link">{o.orderId}</span>
                                                                </td>
                                                                <td>{o.customerName}</td>
                                                                <td>
                                                                    <span className={`status-badge ${getStatusColor(o.status)}`}>
                                                                        {o.status}
                                                                    </span>
                                                                </td>
                                                                <td>
                                                                    {o.deliveryPartnerName ? (
                                                                        <span className="text-highlight">{o.deliveryPartnerName}</span>
                                                                    ) : (
                                                                        <span className="text-muted">Unassigned</span>
                                                                    )}
                                                                </td>
                                                                <td><IndianRupee size={12} />{o.totalAmount}</td>
                                                            </tr>
                                                        ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Update status panel */}
                            <div className="workspace-column details-col">
                                <div className="card details-card">
                                    {selectedOrder ? (
                                        <div className="order-full-details animate-fade-in">
                                            <div className="details-header">
                                                <div>
                                                    <span className="lbl">ORDER ID</span>
                                                    <h2>{selectedOrder.orderId}</h2>
                                                </div>
                                                <span className={`status-badge-lg ${getStatusColor(selectedOrder.status)}`}>
                                                    {selectedOrder.status}
                                                </span>
                                            </div>

                                            <div className="details-meta-list">
                                                <div className="meta-row">
                                                    <span className="m-lbl">Customer:</span>
                                                    <span className="m-val">{selectedOrder.customerName}</span>
                                                </div>
                                                <div className="meta-row">
                                                    <span className="m-lbl">Address:</span>
                                                    <span className="m-val">{selectedOrder.deliveryAddress}</span>
                                                </div>
                                                <div className="meta-row">
                                                    <span className="m-lbl">City Route:</span>
                                                    <span className="m-val">{selectedOrder.city}</span>
                                                </div>
                                                <div className="meta-row">
                                                    <span className="m-lbl">Partner:</span>
                                                    <span className="m-val">
                                                        {selectedOrder.deliveryPartnerName || "Unassigned"}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Action Buttons for Delivery Partner */}
                                            <div className="partner-action-box">
                                                <h3>Update Order Progress</h3>
                                                <p className="sub">Use the buttons below to drive the real-time status update flow.</p>
                                                
                                                {!partnerName.trim() ? (
                                                    <div className="alert-message warning">
                                                        <AlertCircle size={16} />
                                                        <span>Please enter your operational name above to activate controls.</span>
                                                    </div>
                                                ) : (
                                                    <div className="partner-buttons-grid">
                                                        {selectedOrder.status === "Order Placed" && (
                                                            <button 
                                                                className="btn-action status-preparing"
                                                                onClick={() => handlePartnerUpdate(selectedOrder._id, "Preparing")}
                                                            >
                                                                <ChefHat size={16} />
                                                                Accept & Start Preparing
                                                            </button>
                                                        )}

                                                        {(selectedOrder.status === "Order Placed" || selectedOrder.status === "Preparing") && (
                                                            <button 
                                                                className="btn-action status-outfordelivery"
                                                                onClick={() => handlePartnerUpdate(selectedOrder._id, "Out for Delivery")}
                                                            >
                                                                <Truck size={16} />
                                                                Go Out for Delivery
                                                            </button>
                                                        )}

                                                        {selectedOrder.status === "Out for Delivery" && (
                                                            <button 
                                                                className="btn-action status-delivered"
                                                                onClick={() => handlePartnerUpdate(selectedOrder._id, "Delivered")}
                                                            >
                                                                <CheckCircle2 size={16} />
                                                                Mark as Delivered
                                                            </button>
                                                        )}

                                                        {["Delivered", "Cancelled"].includes(selectedOrder.status) && (
                                                            <div className="alert-message success">
                                                                <CheckCircle2 size={16} />
                                                                <span>This delivery run is closed ({selectedOrder.status}).</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            <div className="items-list-container">
                                                <h4>Items List</h4>
                                                <div className="items-table">
                                                    {selectedOrder.items && selectedOrder.items.map((item, i) => (
                                                        <div key={i} className="item-row">
                                                            <span>{item.name} x{item.quantity}</span>
                                                            <span><IndianRupee size={12} />{item.price * item.quantity}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="empty-details">
                                            <Truck size={48} className="text-muted" />
                                            <p>Select an order from the list to view route coordinates and update delivery milestones.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* 3. CONTROL CENTER (ADMIN VIEW) */}
                {role === "admin" && (
                    <div className="admin-workspace">
                        
                        {/* High level Metrics */}
                        <section className="metrics-grid">
                            <div className="metric-card bg-primary-glow">
                                <div className="meta">
                                    <h3>Total Orders</h3>
                                    <span className="count">{totalCount}</span>
                                </div>
                                <div className="icon">
                                    <ShoppingBag size={24} />
                                </div>
                            </div>

                            <div className="metric-card bg-success-glow">
                                <div className="meta">
                                    <h3>Delivered</h3>
                                    <span className="count">{deliveredCount}</span>
                                    <span className="lbl-pct">
                                        {totalCount > 0 ? Math.round((deliveredCount / totalCount) * 100) : 0}% success rate
                                    </span>
                                </div>
                                <div className="icon text-success">
                                    <CheckCircle2 size={24} />
                                </div>
                            </div>

                            <div className="metric-card bg-warning-glow">
                                <div className="meta">
                                    <h3>Active Runs</h3>
                                    <span className="count">{activeCount}</span>
                                    <span className="lbl-pct">In transit / preparing</span>
                                </div>
                                <div className="icon text-warning">
                                    <Clock size={24} />
                                </div>
                            </div>

                            <div className="metric-card bg-info-glow">
                                <div className="meta">
                                    <h3>Total Revenue</h3>
                                    <span className="count"><IndianRupee size={22} />{totalRevenue}</span>
                                    <span className="lbl-pct">Excluding cancelled</span>
                                </div>
                                <div className="icon text-info">
                                    <IndianRupee size={24} />
                                </div>
                            </div>
                        </section>

                        {/* Search and Filters Bar */}
                        <div className="filter-card card">
                            <div className="filter-controls-grid">
                                <div className="filter-group">
                                    <label>Search Orders</label>
                                    <div className="search-bar">
                                        <Search size={16} />
                                        <input 
                                            type="text" 
                                            placeholder="Search ID, customer name..." 
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="filter-group">
                                    <label>Filter by City</label>
                                    <select value={filterCity} onChange={(e) => setFilterCity(e.target.value)}>
                                        <option value="All">All Cities</option>
                                        {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>

                                <div className="filter-group">
                                    <label>Filter by Status</label>
                                    <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                                        <option value="All">All Statuses</option>
                                        <option value="Order Placed">Order Placed</option>
                                        <option value="Preparing">Preparing</option>
                                        <option value="Out for Delivery">Out for Delivery</option>
                                        <option value="Delivered">Delivered</option>
                                        <option value="Cancelled">Cancelled</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Admin Workspace Columns */}
                        <div className="split-workspace">
                            
                            {/* Left Col: Master Orders List */}
                            <div className="workspace-column list-col">
                                <div className="card list-card">
                                    <div className="card-header">
                                        <h2>Master Orders Ledger</h2>
                                        <p>Overview of all logistics across Indian cities</p>
                                    </div>

                                    {orders.length === 0 ? (
                                        <div className="no-orders-banner">
                                            <ShoppingBag size={32} className="text-muted" />
                                            <p>No orders matched your search criteria. Clear filters or seed data.</p>
                                        </div>
                                    ) : (
                                        <div className="orders-table-wrapper">
                                            <table className="orders-table">
                                                <thead>
                                                    <tr>
                                                        <th>ID</th>
                                                        <th>Customer</th>
                                                        <th>City</th>
                                                        <th>Status</th>
                                                        <th>Amt</th>
                                                        <th>Partner</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {orders.map(o => (
                                                        <tr 
                                                            key={o._id}
                                                            className={selectedOrder?._id === o._id ? "selected-row" : ""}
                                                            onClick={() => setSelectedOrder(o)}
                                                        >
                                                            <td><span className="order-id-link">{o.orderId}</span></td>
                                                            <td>{o.customerName}</td>
                                                            <td>{o.city}</td>
                                                            <td>
                                                                <span className={`status-badge ${getStatusColor(o.status)}`}>
                                                                    {o.status}
                                                                </span>
                                                            </td>
                                                            <td><IndianRupee size={10} />{o.totalAmount}</td>
                                                            <td>{o.deliveryPartnerName || <em className="text-muted">None</em>}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Right Col: Admin Management Controls */}
                            <div className="workspace-column details-col">
                                <div className="card details-card">
                                    {selectedOrder ? (
                                        <div className="order-full-details animate-fade-in">
                                            <div className="details-header">
                                                <div>
                                                    <span className="lbl">MANAGE ORDER</span>
                                                    <h2>{selectedOrder.orderId}</h2>
                                                </div>
                                                <button 
                                                    className="btn-danger-icon" 
                                                    onClick={() => handleAdminDelete(selectedOrder._id)}
                                                    title="Delete Order"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>

                                            {/* Admin update form */}
                                            <div className="admin-editor-section">
                                                <h3>Override Order State</h3>
                                                
                                                <div className="form-group">
                                                    <label>Set Status</label>
                                                    <select 
                                                        value={adminStatusUpdate} 
                                                        onChange={(e) => setAdminStatusUpdate(e.target.value)}
                                                    >
                                                        <option value="Order Placed">Order Placed</option>
                                                        <option value="Preparing">Preparing</option>
                                                        <option value="Out for Delivery">Out for Delivery</option>
                                                        <option value="Delivered">Delivered</option>
                                                        <option value="Cancelled">Cancelled</option>
                                                    </select>
                                                </div>

                                                <div className="form-group">
                                                    <label>Delivery Partner Assigned</label>
                                                    <input 
                                                        type="text" 
                                                        placeholder="Delivery Agent Name"
                                                        value={adminPartnerUpdate}
                                                        onChange={(e) => setAdminPartnerUpdate(e.target.value)}
                                                    />
                                                </div>

                                                <button 
                                                    className="btn-primary btn-block" 
                                                    onClick={() => handleAdminUpdate(selectedOrder._id)}
                                                    disabled={loading}
                                                >
                                                    Apply System Updates
                                                </button>
                                            </div>

                                            {/* Details Breakdown */}
                                            <div className="details-meta-list" style={{ borderTop: "1px solid var(--border-color)", pt: "16px", mt: "16px" }}>
                                                <div className="meta-row">
                                                    <span className="m-lbl">Customer:</span>
                                                    <span className="m-val">{selectedOrder.customerName}</span>
                                                </div>
                                                <div className="meta-row">
                                                    <span className="m-lbl">City Hub:</span>
                                                    <span className="m-val">{selectedOrder.city}</span>
                                                </div>
                                                <div className="meta-row">
                                                    <span className="m-lbl">Address:</span>
                                                    <span className="m-val">{selectedOrder.deliveryAddress}</span>
                                                </div>
                                                <div className="meta-row">
                                                    <span className="m-lbl">Total Amt:</span>
                                                    <span className="m-val text-highlight"><IndianRupee size={12} />{selectedOrder.totalAmount}</span>
                                                </div>
                                            </div>

                                            <div className="items-list-container">
                                                <h4>Items ({selectedOrder.items?.length || 0})</h4>
                                                <div className="items-table">
                                                    {selectedOrder.items && selectedOrder.items.map((item, i) => (
                                                        <div key={i} className="item-row">
                                                            <span>{item.name} x{item.quantity}</span>
                                                            <span><IndianRupee size={12} />{item.price * item.quantity}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="empty-details">
                                            <Settings size={48} className="text-muted" />
                                            <p>Select any order from the system ledger to override statuses, delete records, or assign delivery partners.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* City Distribution Visualizer */}
                        <section className="card stats-visualizer-card" style={{ marginTop: "24px" }}>
                            <div className="card-header">
                                <h2>Logistics Volume by City Route</h2>
                                <p>Revenue and order load per Indian metropolitan hub</p>
                            </div>
                            
                            <div className="stats-bars-container">
                                {cityStats.map(stat => {
                                    const maxCount = Math.max(...cityStats.map(s => s.count), 1);
                                    const pctWidth = (stat.count / maxCount) * 100;
                                    return (
                                        <div key={stat.city} className="city-stat-row">
                                            <span className="city-name">{stat.city}</span>
                                            <div className="bar-track">
                                                <div 
                                                    className="bar-fill" 
                                                    style={{ width: `${pctWidth}%` }}
                                                ></div>
                                            </div>
                                            <span className="stats-values">
                                                <strong>{stat.count}</strong> orders (<IndianRupee size={10} />{stat.revenue})
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>

                    </div>
                )}
            </main>
        </div>
    );
}

export default App;