import React, { useState, useEffect, useRef } from 'react';
import { 
  Package, 
  Search, 
  Filter, 
  User, 
  Calendar, 
  MapPin, 
  Phone, 
  CheckCircle, 
  Clock, 
  Truck, 
  Plus, 
  X, 
  AlertCircle, 
  RefreshCw,
  ShoppingBag,
  Info,
  DollarSign
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

function App() {
  const [activeTab, setActiveTab] = useState('track'); // track, partner, admin
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Admin View State
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [cityFilter, setCityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // Status Update State (Admin/Partner)
  const [updateStatus, setUpdateStatus] = useState('');
  const [updateNotes, setUpdateNotes] = useState('');
  const [updatePartnerName, setUpdatePartnerName] = useState('');
  const [updatePartnerPhone, setUpdatePartnerPhone] = useState('');

  // Create Order State
  const [newOrderForm, setNewOrderForm] = useState({
    customerName: '',
    city: 'Mumbai',
    deliveryAddress: '',
    items: [{ name: '', quantity: 1, price: 99 }],
    deliveryPartnerName: '',
    deliveryPartnerPhone: ''
  });

  // Customer Tracking State
  const [trackingId, setTrackingId] = useState('');
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [trackingError, setTrackingError] = useState('');
  const [isTrackingLoading, setIsTrackingLoading] = useState(false);

  // Delivery Partner View State
  const [partnerCity, setPartnerCity] = useState('Mumbai');
  const [partnerSelectedOrder, setPartnerSelectedOrder] = useState(null);

  // Toast Notification State
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  // Polling intervals
  const pollingRef = useRef(null);
  const trackPollingRef = useRef(null);

  const CITIES = ['Mumbai', 'Delhi', 'Bangalore', 'Kolkata', 'Chennai', 'Hyderabad', 'Pune', 'Jaipur'];
  const STATUSES = ['Pending', 'Dispatched', 'Out for Delivery', 'Delivered', 'Cancelled'];

  // Show toast utility
  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 4000);
  };

  // Fetch all orders (used by Admin and Partner views)
  const fetchOrders = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      let url = `${API_BASE_URL}/orders`;
      const params = new URLSearchParams();
      if (cityFilter && activeTab === 'admin') params.append('city', cityFilter);
      if (statusFilter && activeTab === 'admin') params.append('status', statusFilter);
      if (searchQuery && activeTab === 'admin') params.append('search', searchQuery);
      
      if (activeTab === 'partner') {
        params.append('city', partnerCity);
      }

      if (params.toString()) {
        url += `?${params.toString()}`;
      }

      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch orders');
      const data = await res.json();
      setOrders(data);
      
      // Update selected order details if open
      if (selectedOrder) {
        const updated = data.find(o => o.orderId === selectedOrder.orderId);
        if (updated) setSelectedOrder(updated);
      }
      if (partnerSelectedOrder) {
        const updated = data.find(o => o.orderId === partnerSelectedOrder.orderId);
        if (updated) setPartnerSelectedOrder(updated);
      }
      setError('');
    } catch (err) {
      console.error(err);
      setError('Could not connect to the backend server. Please verify if it is running.');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Track order specifically (Customer view)
  const trackOrder = async (id, silent = false) => {
    if (!id) return;
    if (!silent) setIsTrackingLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/orders/${id.trim()}`);
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error('No order found with this ID. Please check the spelling.');
        }
        throw new Error('Error fetching order details');
      }
      const data = await res.json();
      setTrackedOrder(data);
      setTrackingError('');
    } catch (err) {
      setTrackedOrder(null);
      setTrackingError(err.message);
    } finally {
      if (!silent) setIsTrackingLoading(false);
    }
  };

  // Trigger manual tracking
  const handleTrackSubmit = (e) => {
    e.preventDefault();
    trackOrder(trackingId);
  };

  // Start polling when on tracking view
  useEffect(() => {
    if (activeTab === 'track' && trackedOrder) {
      // Clear previous timer
      if (trackPollingRef.current) clearInterval(trackPollingRef.current);
      
      // Poll if not terminal status
      if (trackedOrder.status !== 'Delivered' && trackedOrder.status !== 'Cancelled') {
        trackPollingRef.current = setInterval(() => {
          trackOrder(trackedOrder.orderId, true);
        }, 5000);
      }
    } else {
      if (trackPollingRef.current) {
        clearInterval(trackPollingRef.current);
        trackPollingRef.current = null;
      }
    }

    return () => {
      if (trackPollingRef.current) clearInterval(trackPollingRef.current);
    };
  }, [activeTab, trackedOrder?.orderId, trackedOrder?.status]);

  // Handle auto-refresh for Dashboards
  useEffect(() => {
    if (activeTab === 'admin' || activeTab === 'partner') {
      fetchOrders();
      
      // Setup interval
      if (pollingRef.current) clearInterval(pollingRef.current);
      pollingRef.current = setInterval(() => {
        fetchOrders(true);
      }, 5000);
    } else {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    }

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [activeTab, cityFilter, statusFilter, searchQuery, partnerCity]);

  // Handle updating status (Admin or Partner)
  const handleStatusUpdate = async (orderId, role = 'Admin') => {
    try {
      const notes = updateNotes.trim() || `Status updated to ${updateStatus} by ${role}.`;
      
      const payload = {
        status: updateStatus,
        updatedBy: `${role}${updatePartnerName ? ` - ${updatePartnerName}` : ''}`,
        notes
      };

      if (updatePartnerName) payload.deliveryPartnerName = updatePartnerName;
      if (updatePartnerPhone) payload.deliveryPartnerPhone = updatePartnerPhone;

      const res = await fetch(`${API_BASE_URL}/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error('Failed to update status');
      
      const updatedOrder = await res.json();
      
      // Update states
      if (selectedOrder && selectedOrder.orderId === orderId) {
        setSelectedOrder(updatedOrder);
      }
      if (partnerSelectedOrder && partnerSelectedOrder.orderId === orderId) {
        setPartnerSelectedOrder(updatedOrder);
      }
      if (trackedOrder && trackedOrder.orderId === orderId) {
        setTrackedOrder(updatedOrder);
      }
      
      showToast(`Order ${orderId} updated to ${updateStatus}!`, 'success');
      
      // Reset status fields
      setUpdateNotes('');
      
      // Refetch
      fetchOrders(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Admin resetting Database
  const handleResetDB = async () => {
    if (!window.confirm('Are you sure you want to reset the database to default Indian sample orders? This will overwrite all custom updates.')) return;
    setIsResetting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/orders/reset`, { method: 'POST' });
      if (!res.ok) throw new Error('Reset failed');
      const data = await res.json();
      showToast(data.message, 'success');
      setSelectedOrder(null);
      fetchOrders();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsResetting(false);
    }
  };

  // Create Order handling
  const handleCreateOrder = async (e) => {
    e.preventDefault();
    try {
      // Validate items
      const validItems = newOrderForm.items.filter(i => i.name.trim() && i.price > 0 && i.quantity > 0);
      if (validItems.length === 0) {
        showToast('Please add at least one item with a name, valid price, and quantity.', 'error');
        return;
      }

      const payload = {
        customerName: newOrderForm.customerName,
        city: newOrderForm.city,
        deliveryAddress: newOrderForm.deliveryAddress,
        items: validItems,
        deliveryPartnerName: newOrderForm.deliveryPartnerName,
        deliveryPartnerPhone: newOrderForm.deliveryPartnerPhone
      };

      const res = await fetch(`${API_BASE_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error('Failed to create order');
      const data = await res.json();
      
      showToast(`Order created successfully: ${data.orderId}`, 'success');
      setIsCreateModalOpen(false);
      
      // Reset form
      setNewOrderForm({
        customerName: '',
        city: 'Mumbai',
        deliveryAddress: '',
        items: [{ name: '', quantity: 1, price: 99 }],
        deliveryPartnerName: '',
        deliveryPartnerPhone: ''
      });

      // Refresh orders
      fetchOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Helper to add item row in Create Order Form
  const addFormItem = () => {
    setNewOrderForm(prev => ({
      ...prev,
      items: [...prev.items, { name: '', quantity: 1, price: 99 }]
    }));
  };

  // Helper to remove item row
  const removeFormItem = (index) => {
    setNewOrderForm(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  // Helper to change individual item property
  const handleItemChange = (index, field, value) => {
    setNewOrderForm(prev => {
      const items = [...prev.items];
      items[index] = { ...items[index], [field]: value };
      return { ...prev, items };
    });
  };

  // Initialize status fields when selected order changes
  useEffect(() => {
    if (selectedOrder) {
      setUpdateStatus(selectedOrder.status);
      setUpdatePartnerName(selectedOrder.deliveryPartner?.name || '');
      setUpdatePartnerPhone(selectedOrder.deliveryPartner?.phone || '');
    }
  }, [selectedOrder]);

  useEffect(() => {
    if (partnerSelectedOrder) {
      setUpdateStatus(partnerSelectedOrder.status);
      setUpdatePartnerName(partnerSelectedOrder.deliveryPartner?.name || '');
      setUpdatePartnerPhone(partnerSelectedOrder.deliveryPartner?.phone || '');
    }
  }, [partnerSelectedOrder]);

  // Utility to style status badges
  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Pending': return 'badge pending';
      case 'Dispatched': return 'badge dispatched';
      case 'Out for Delivery': return 'badge out-for-delivery';
      case 'Delivered': return 'badge delivered';
      case 'Cancelled': return 'badge cancelled';
      default: return 'badge';
    }
  };

  // Calculate order metrics
  const getMetrics = () => {
    const total = orders.length;
    const pending = orders.filter(o => o.status === 'Pending').length;
    const dispatched = orders.filter(o => o.status === 'Dispatched').length;
    const outForDelivery = orders.filter(o => o.status === 'Out for Delivery').length;
    const delivered = orders.filter(o => o.status === 'Delivered').length;
    const cancelled = orders.filter(o => o.status === 'Cancelled').length;
    return { total, pending, dispatched, outForDelivery, delivered, cancelled };
  };

  const metrics = getMetrics();

  return (
    <div className="app">
      {/* Toast Notification */}
      {toast.show && (
        <div className={`toast ${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <header className="header">
        <div className="logo-section">
          <Package className="logo-icon" size={28} />
          <span className="logo-text">IndiaExpress Tracker</span>
        </div>

        <nav className="nav-tabs">
          <button 
            className={`nav-tab ${activeTab === 'track' ? 'active' : ''}`}
            onClick={() => setActiveTab('track')}
          >
            <Search size={16} /> Track Order
          </button>
          <button 
            className={`nav-tab ${activeTab === 'partner' ? 'active' : ''}`}
            onClick={() => setActiveTab('partner')}
          >
            <Truck size={16} /> Delivery Partner
          </button>
          <button 
            className={`nav-tab ${activeTab === 'admin' ? 'active' : ''}`}
            onClick={() => setActiveTab('admin')}
          >
            <User size={16} /> Admin Panel
          </button>
        </nav>
      </header>

      {/* Main Content */}
      <main className="main-content">
        
        {/* VIEW 1: CUSTOMER TRACKING */}
        {activeTab === 'track' && (
          <div className="tracker-container">
            <div className="tracker-card">
              <div className="tracker-hero">
                <h1>Live Package Tracker</h1>
                <p>Track your shipment instantly across major Indian hubs</p>
              </div>

              <form onSubmit={handleTrackSubmit} className="tracker-search-box">
                <input 
                  type="text" 
                  placeholder="Enter Indian Order ID (e.g. DEL-DEL-1002)" 
                  value={trackingId}
                  onChange={(e) => setTrackingId(e.target.value)}
                  required
                />
                <button type="submit" className="btn btn-primary" disabled={isTrackingLoading}>
                  {isTrackingLoading ? <RefreshCw size={18} className="spin" /> : 'Track'}
                </button>
              </form>

              {trackingError && (
                <div style={{ color: 'var(--accent-red)', backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '1rem', borderRadius: 'var(--radius-sm)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                  <AlertCircle size={18} />
                  <span>{trackingError}</span>
                </div>
              )}

              {trackedOrder ? (
                <div className="active-tracker">
                  <div className="tracker-header-info">
                    <div>
                      <div className="tracker-title">{trackedOrder.orderId}</div>
                      <div className="tracker-city">Origin/Destination City: <strong>{trackedOrder.city}</strong></div>
                    </div>
                    <div>
                      <span className={getStatusBadgeClass(trackedOrder.status)}>
                        {trackedOrder.status}
                      </span>
                    </div>
                  </div>

                  {/* Visual Simulation Map */}
                  {(trackedOrder.status === 'Dispatched' || trackedOrder.status === 'Out for Delivery' || trackedOrder.status === 'Delivered') && (
                    <div className="delivery-map-sim">
                      <div className="map-grid-line" style={{ width: '100%', height: '1px', top: '40%' }}></div>
                      <div className="map-grid-line" style={{ width: '100%', height: '1px', top: '70%' }}></div>
                      <div className="map-grid-line" style={{ height: '100%', width: '1px', left: '40%' }}></div>
                      <div className="map-road" style={{ height: '12px', width: '90%', left: '5%', top: '40%' }}></div>
                      <div className="map-road" style={{ width: '12px', height: '50px', left: '40%', top: '40%' }}></div>
                      <div className="map-road" style={{ height: '12px', width: '90%', left: '5%', top: '70%' }}></div>
                      
                      <div className="map-marker" style={{ left: '8%', top: '22%' }}>
                        <div className="map-marker-pin" style={{ backgroundColor: 'var(--primary)' }}></div>
                        <span className="map-marker-label">Warehouse</span>
                      </div>
                      
                      <div className="map-marker" style={{ left: '80%', top: '52%' }}>
                        <div className="map-marker-pin" style={{ backgroundColor: 'var(--accent-green)' }}></div>
                        <span className="map-marker-label">Home</span>
                      </div>

                      {trackedOrder.status !== 'Delivered' && (
                        <div className="map-delivery-car">
                          <Truck size={12} style={{ color: '#fff' }} />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Tracking Details Grid */}
                  <div className="tracker-grid-info">
                    <div className="tracker-info-block">
                      <span>Recipient</span>
                      <p>{trackedOrder.customerName}</p>
                    </div>
                    <div className="tracker-info-block">
                      <span>Delivery Address</span>
                      <p>{trackedOrder.deliveryAddress}</p>
                    </div>
                    <div className="tracker-info-block">
                      <span>Delivery Agent</span>
                      <p>{trackedOrder.deliveryPartner?.name ? `${trackedOrder.deliveryPartner.name} (${trackedOrder.deliveryPartner.phone})` : 'Awaiting Assignment'}</p>
                    </div>
                    <div className="tracker-info-block">
                      <span>Total Amount</span>
                      <p>₹{trackedOrder.totalAmount?.toLocaleString('en-IN')}</p>
                    </div>
                  </div>

                  {/* Live updates ticker */}
                  {(trackedOrder.status !== 'Delivered' && trackedOrder.status !== 'Cancelled') && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                      <div className="live-pulse">
                        <div className="pulse-dot"></div>
                        <span>Live Updates Active (Auto-refreshing)</span>
                      </div>
                      <button onClick={() => trackOrder(trackedOrder.orderId)} className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}>
                        <RefreshCw size={12} /> Sync Now
                      </button>
                    </div>
                  )}

                  {/* Items Ordered List */}
                  <div style={{ marginBottom: '2rem' }}>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <ShoppingBag size={16} /> Items Ordered
                    </h3>
                    <div style={{ backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '0.75rem' }}>
                      {trackedOrder.items?.map((item, idx) => (
                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', paddingBottom: idx !== trackedOrder.items.length - 1 ? '0.5rem' : '0', borderBottom: idx !== trackedOrder.items.length - 1 ? '1px solid var(--border)' : 'none', marginBottom: idx !== trackedOrder.items.length - 1 ? '0.5rem' : '0' }}>
                          <span>{item.name} x {item.quantity}</span>
                          <strong>₹{(item.price * item.quantity).toLocaleString('en-IN')}</strong>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Status History Timeline */}
                  <div className="customer-tracking-timeline">
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Clock size={16} /> Delivery Timeline
                    </h3>
                    <div className="timeline">
                      {trackedOrder.statusHistory?.slice().reverse().map((history, idx) => {
                        const isLatest = idx === 0;
                        return (
                          <div key={idx} className={`timeline-item ${isLatest ? 'active' : 'completed'}`}>
                            <div className="timeline-badge"></div>
                            <div className="timeline-content">
                              <div className="timeline-header">
                                <span className="timeline-title">{history.status}</span>
                                <span className="timeline-time">
                                  {new Date(history.timestamp).toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' })}
                                </span>
                              </div>
                              <p className="timeline-desc">{history.notes}</p>
                              <div className="timeline-updater">Updated by: {history.updatedBy}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '2rem 1rem', border: '1px dashed var(--border)', borderRadius: 'var(--radius-md)', color: 'var(--text-muted)' }}>
                  <Package size={48} style={{ margin: '0 auto 1rem', opacity: 0.2 }} />
                  <p>Enter an Order ID to begin tracking shipment.</p>
                  <p style={{ fontSize: '0.8rem', marginTop: '0.5rem' }}>Try using <strong>DEL-DEL-1002</strong> or <strong>DEL-MUM-1001</strong> from the mock data</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* VIEW 2: DELIVERY PARTNER VIEW */}
        {activeTab === 'partner' && (
          <div>
            <div className="partner-view-header">
              <h2>Delivery Agent Workspace</h2>
              <p style={{ color: 'var(--text-secondary)' }}>Select your operating city to manage deliveries and update statuses live</p>
            </div>

            {/* City selection pills */}
            <div className="partner-city-select">
              <span style={{ fontSize: '0.9rem', fontWeight: '600' }}>Select Operating City:</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {CITIES.map(city => (
                  <button 
                    key={city}
                    className={`city-pill ${partnerCity === city ? 'active' : ''}`}
                    onClick={() => {
                      setPartnerCity(city);
                      setPartnerSelectedOrder(null);
                    }}
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>

            <div className="dashboard-layout">
              {/* Left Column: Orders in City */}
              <div className="orders-pane">
                <div className="pane-header">
                  <span className="pane-title">Active Orders in {partnerCity} ({orders.length})</span>
                  <div className="live-pulse">
                    <div className="pulse-dot"></div>
                    <span>Auto-refreshing</span>
                  </div>
                </div>

                {loading ? (
                  <div style={{ padding: '3rem', textAlign: 'center' }}>
                    <RefreshCw size={24} className="spin" style={{ margin: '0 auto 1rem' }} />
                    <p style={{ color: 'var(--text-muted)' }}>Loading city shipments...</p>
                  </div>
                ) : orders.length === 0 ? (
                  <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <Package size={36} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
                    <p>No active shipments found in {partnerCity}.</p>
                  </div>
                ) : (
                  <div className="orders-list">
                    {orders.map(order => (
                      <div 
                        key={order.orderId}
                        className={`order-item ${partnerSelectedOrder?.orderId === order.orderId ? 'selected' : ''}`}
                        onClick={() => setPartnerSelectedOrder(order)}
                      >
                        <div className="order-row-main">
                          <span className="order-code">{order.orderId}</span>
                          <span className={getStatusBadgeClass(order.status)}>{order.status}</span>
                        </div>
                        <div className="order-cust">
                          <User size={13} /> {order.customerName}
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className="order-meta-info" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                            <MapPin size={12} /> {order.deliveryAddress.substring(0, 45)}...
                          </span>
                          <strong className="order-price">₹{order.totalAmount?.toLocaleString('en-IN')}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column: Update Status Form */}
              <div className="details-pane">
                {partnerSelectedOrder ? (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
                      <div>
                        <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>{partnerSelectedOrder.orderId}</h3>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Destination: {partnerSelectedOrder.city}</p>
                      </div>
                      <span className={getStatusBadgeClass(partnerSelectedOrder.status)}>{partnerSelectedOrder.status}</span>
                    </div>

                    <div style={{ backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '1rem', marginBottom: '1.5rem', fontSize: '0.85rem' }}>
                      <div style={{ marginBottom: '0.5rem' }}><strong>Recipient:</strong> {partnerSelectedOrder.customerName}</div>
                      <div style={{ marginBottom: '0.5rem' }}><strong>Address:</strong> {partnerSelectedOrder.deliveryAddress}</div>
                      <div><strong>Current Agent:</strong> {partnerSelectedOrder.deliveryPartner?.name ? `${partnerSelectedOrder.deliveryPartner.name} (${partnerSelectedOrder.deliveryPartner.phone})` : 'Unassigned'}</div>
                    </div>

                    {/* Agent Identification & Status update */}
                    <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
                      <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '1rem' }}>Update Delivery Status</h4>
                      
                      <div className="form-group">
                        <label className="form-label">Your Name *</label>
                        <input 
                          type="text" 
                          placeholder="e.g. Ramesh Kumar"
                          className="form-input" 
                          value={updatePartnerName}
                          onChange={(e) => setUpdatePartnerName(e.target.value)}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Your Phone *</label>
                        <input 
                          type="text" 
                          placeholder="e.g. +91 99887 76655"
                          className="form-input" 
                          value={updatePartnerPhone}
                          onChange={(e) => setUpdatePartnerPhone(e.target.value)}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">New Status *</label>
                        <select 
                          className="select-input"
                          style={{ width: '100%' }}
                          value={updateStatus}
                          onChange={(e) => setUpdateStatus(e.target.value)}
                        >
                          <option value="Dispatched">Dispatched (At City Hub)</option>
                          <option value="Out for Delivery">Out for Delivery</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Status Notes (Optional)</label>
                        <input 
                          type="text" 
                          placeholder="e.g. Handed over to recipient. Signature verified."
                          className="form-input" 
                          value={updateNotes}
                          onChange={(e) => setUpdateNotes(e.target.value)}
                        />
                      </div>

                      <button 
                        onClick={() => handleStatusUpdate(partnerSelectedOrder.orderId, 'Delivery Partner')}
                        disabled={!updatePartnerName || !updatePartnerPhone}
                        className="btn btn-primary"
                        style={{ width: '100%', marginTop: '0.5rem' }}
                      >
                        Publish Update
                      </button>
                      {!updatePartnerName || !updatePartnerPhone ? (
                        <p style={{ color: 'var(--accent-red)', fontSize: '0.75rem', marginTop: '0.5rem', textAlign: 'center' }}>
                          * Please enter your name and phone number to submit updates.
                        </p>
                      ) : null}
                    </div>

                    {/* Simple timeline display */}
                    <div style={{ marginTop: '2rem', borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.75rem' }}>Activity Logs</h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {partnerSelectedOrder.statusHistory?.slice().reverse().map((log, index) => (
                          <div key={index} style={{ fontSize: '0.8rem', padding: '0.5rem', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: '4px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                              <span>{log.status}</span>
                              <span style={{ color: 'var(--text-muted)' }}>{new Date(log.timestamp).toLocaleTimeString()}</span>
                            </div>
                            <div style={{ color: 'var(--text-secondary)', marginTop: '0.15rem' }}>{log.notes}</div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.15rem', fontStyle: 'italic' }}>By: {log.updatedBy}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="empty-details">
                    <Info className="empty-icon" />
                    <p>Select an order from the list to view specifications and dispatch tracking details.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* VIEW 3: ADMIN PANEL */}
        {activeTab === 'admin' && (
          <div>
            {/* Stats Summary Panel */}
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon-wrapper total"><Package size={22} /></div>
                <div className="stat-info">
                  <span className="stat-val">{metrics.total}</span>
                  <span className="stat-lbl">Total Shipments</span>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon-wrapper pending"><Clock size={22} /></div>
                <div className="stat-info">
                  <span className="stat-val">{metrics.pending}</span>
                  <span className="stat-lbl">Pending</span>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon-wrapper dispatched"><RefreshCw size={22} /></div>
                <div className="stat-info">
                  <span className="stat-val">{metrics.dispatched}</span>
                  <span className="stat-lbl">Dispatched</span>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon-wrapper out-delivery"><Truck size={22} /></div>
                <div className="stat-info">
                  <span className="stat-val">{metrics.outForDelivery}</span>
                  <span className="stat-lbl">Out for Delivery</span>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon-wrapper delivered"><CheckCircle size={22} /></div>
                <div className="stat-info">
                  <span className="stat-val">{metrics.delivered}</span>
                  <span className="stat-lbl">Delivered</span>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon-wrapper cancelled"><X size={22} /></div>
                <div className="stat-info">
                  <span className="stat-val">{metrics.cancelled}</span>
                  <span className="stat-lbl">Cancelled</span>
                </div>
              </div>
            </div>

            {/* Filter and reset header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
              <h2>Operations Dashboard</h2>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button 
                  onClick={() => setIsCreateModalOpen(true)}
                  className="btn btn-primary"
                >
                  <Plus size={16} /> New Order
                </button>
                <button 
                  onClick={handleResetDB}
                  className="btn btn-secondary"
                  disabled={isResetting}
                >
                  {isResetting ? <RefreshCw size={16} className="spin" /> : 'Reset & Seed DB'}
                </button>
              </div>
            </div>

            {/* Filters bar */}
            <div className="controls-bar">
              <div className="search-wrapper">
                <Search className="search-icon" size={18} />
                <input 
                  type="text" 
                  placeholder="Search by Order ID or Customer Name..."
                  className="search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="filter-selects">
                <select 
                  className="select-input"
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                >
                  <option value="">All Indian Cities</option>
                  {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>

                <select 
                  className="select-input"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">All Statuses</option>
                  {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            {/* Admin Grid Layout */}
            <div className="dashboard-layout">
              {/* Left Column: List of orders */}
              <div className="orders-pane">
                <div className="pane-header">
                  <span className="pane-title">All Registered Orders ({orders.length})</span>
                  <button onClick={() => fetchOrders()} className="btn btn-outline" style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}>
                    <RefreshCw size={14} /> Refresh
                  </button>
                </div>

                {loading ? (
                  <div style={{ padding: '4rem', textAlign: 'center' }}>
                    <RefreshCw size={32} className="spin" style={{ margin: '0 auto 1rem' }} />
                    <p style={{ color: 'var(--text-muted)' }}>Fetching live database streams...</p>
                  </div>
                ) : orders.length === 0 ? (
                  <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <Package size={48} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
                    <p>No matching orders found in the database.</p>
                  </div>
                ) : (
                  <div className="orders-list">
                    {orders.map(order => (
                      <div 
                        key={order.orderId}
                        className={`order-item ${selectedOrder?.orderId === order.orderId ? 'selected' : ''}`}
                        onClick={() => setSelectedOrder(order)}
                      >
                        <div className="order-row-main">
                          <span className="order-code">{order.orderId}</span>
                          <span className={getStatusBadgeClass(order.status)}>{order.status}</span>
                        </div>
                        <div className="order-cust">
                          <User size={13} /> {order.customerName} ({order.city})
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className="order-meta-info">
                            Updated: {new Date(order.updatedAt).toLocaleTimeString()}
                          </span>
                          <strong className="order-price">₹{order.totalAmount?.toLocaleString('en-IN')}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column: Order Detail & Actions Panel */}
              <div className="details-pane">
                {selectedOrder ? (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
                      <div>
                        <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>{selectedOrder.orderId}</h3>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Created: {new Date(selectedOrder.createdAt).toLocaleString()}</p>
                      </div>
                      <span className={getStatusBadgeClass(selectedOrder.status)}>{selectedOrder.status}</span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '1rem', marginBottom: '1.5rem', fontSize: '0.85rem' }}>
                      <div>
                        <span style={{ color: 'var(--text-muted)', display: 'block' }}>Customer Name</span>
                        <strong>{selectedOrder.customerName}</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)', display: 'block' }}>Delivery Address</span>
                        <strong>{selectedOrder.deliveryAddress} ({selectedOrder.city})</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)', display: 'block' }}>Delivery Agent Assignee</span>
                        <strong>
                          {selectedOrder.deliveryPartner?.name 
                            ? `${selectedOrder.deliveryPartner.name} (${selectedOrder.deliveryPartner.phone})`
                            : 'Unassigned (No delivery partner currently tracking)'}
                        </strong>
                      </div>
                    </div>

                    {/* Order Items Table */}
                    <div style={{ marginBottom: '1.5rem' }}>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.5rem' }}>Product Breakdowns</h4>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)', textAlign: 'left' }}>
                            <th style={{ padding: '0.35rem 0' }}>Item Name</th>
                            <th style={{ padding: '0.35rem 0', textAlign: 'center' }}>Qty</th>
                            <th style={{ padding: '0.35rem 0', textAlign: 'right' }}>Price</th>
                            <th style={{ padding: '0.35rem 0', textAlign: 'right' }}>Subtotal</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedOrder.items?.map((item, idx) => (
                            <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                              <td style={{ padding: '0.5rem 0' }}>{item.name}</td>
                              <td style={{ padding: '0.5rem 0', textAlign: 'center' }}>{item.quantity}</td>
                              <td style={{ padding: '0.5rem 0', textAlign: 'right' }}>₹{item.price?.toLocaleString('en-IN')}</td>
                              <td style={{ padding: '0.5rem 0', textAlign: 'right' }}>₹{(item.price * item.quantity).toLocaleString('en-IN')}</td>
                            </tr>
                          ))}
                          <tr>
                            <td colSpan="3" style={{ padding: '0.5rem 0', fontWeight: 'bold', textAlign: 'right' }}>Total amount:</td>
                            <td style={{ padding: '0.5rem 0', fontWeight: 'bold', textAlign: 'right', color: 'var(--accent-green)' }}>₹{selectedOrder.totalAmount?.toLocaleString('en-IN')}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* Update Section */}
                    <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.25rem', marginBottom: '1.5rem' }}>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '1rem' }}>Dispatch & Status Controls</h4>

                      <div className="form-group">
                        <label className="form-label">Modify Status</label>
                        <select 
                          className="select-input"
                          style={{ width: '100%' }}
                          value={updateStatus}
                          onChange={(e) => setUpdateStatus(e.target.value)}
                        >
                          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                        <div className="form-group">
                          <label className="form-label">Delivery Agent Name</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            value={updatePartnerName} 
                            onChange={(e) => setUpdatePartnerName(e.target.value)}
                            placeholder="e.g. Ramesh Kumar"
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Delivery Agent Phone</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            value={updatePartnerPhone} 
                            onChange={(e) => setUpdatePartnerPhone(e.target.value)}
                            placeholder="e.g. +91 9988776655"
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label className="form-label">Activity Description / Dispatch Notes</label>
                        <input 
                          type="text" 
                          className="form-input" 
                          placeholder="e.g. Arrived at Delhi sorting hub"
                          value={updateNotes}
                          onChange={(e) => setUpdateNotes(e.target.value)}
                        />
                      </div>

                      <button 
                        onClick={() => handleStatusUpdate(selectedOrder.orderId, 'Admin')}
                        className="btn btn-primary"
                        style={{ width: '100%', marginTop: '0.25rem' }}
                      >
                        Apply Updates & Sync
                      </button>
                    </div>

                    {/* Timeline */}
                    <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.25rem' }}>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.75rem' }}>Tracking History Trace</h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {selectedOrder.statusHistory?.slice().reverse().map((log, index) => (
                          <div key={index} style={{ fontSize: '0.78rem', padding: '0.5rem', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: '4px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                              <span>{log.status}</span>
                              <span style={{ color: 'var(--text-muted)' }}>
                                {new Date(log.timestamp).toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <div style={{ color: 'var(--text-secondary)', marginTop: '0.15rem' }}>{log.notes}</div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.15rem', fontStyle: 'italic' }}>Modified By: {log.updatedBy}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="empty-details">
                    <Info className="empty-icon" />
                    <p>Select any shipment from the table to manage assignees, dispatch notes, and transitions.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      </main>

      {/* CREATE ORDER MODAL (ADMIN) */}
      {isCreateModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <button className="modal-close" onClick={() => setIsCreateModalOpen(false)}>
              <X size={20} />
            </button>
            <h3 className="modal-title">Register New Shipment</h3>
            
            <form onSubmit={handleCreateOrder}>
              <div className="form-group">
                <label className="form-label">Customer Full Name *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required 
                  placeholder="e.g. Rajesh Patel"
                  value={newOrderForm.customerName}
                  onChange={(e) => setNewOrderForm(prev => ({ ...prev, customerName: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Select City Hub *</label>
                <select 
                  className="select-input" 
                  style={{ width: '100%' }}
                  value={newOrderForm.city}
                  onChange={(e) => setNewOrderForm(prev => ({ ...prev, city: e.target.value }))}
                >
                  {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Delivery Address *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required 
                  placeholder="e.g. 102, Silicon Heights, Bandra East"
                  value={newOrderForm.deliveryAddress}
                  onChange={(e) => setNewOrderForm(prev => ({ ...prev, deliveryAddress: e.target.value }))}
                />
              </div>

              {/* Items Section */}
              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <label className="form-label" style={{ marginBottom: 0 }}>Package Contents *</label>
                  <button type="button" onClick={addFormItem} className="btn btn-outline" style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}>
                    + Add Item
                  </button>
                </div>

                {newOrderForm.items.map((item, index) => (
                  <div key={index} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', alignItems: 'center' }}>
                    <input 
                      type="text" 
                      placeholder="Item name" 
                      className="form-input" 
                      style={{ flex: 2 }}
                      value={item.name}
                      onChange={(e) => handleItemChange(index, 'name', e.target.value)}
                      required
                    />
                    <input 
                      type="number" 
                      placeholder="Qty" 
                      min="1" 
                      className="form-input" 
                      style={{ flex: 0.6 }}
                      value={item.quantity}
                      onChange={(e) => handleItemChange(index, 'quantity', parseInt(e.target.value) || 1)}
                      required
                    />
                    <input 
                      type="number" 
                      placeholder="Price" 
                      min="1" 
                      className="form-input" 
                      style={{ flex: 1 }}
                      value={item.price}
                      onChange={(e) => handleItemChange(index, 'price', parseInt(e.target.value) || 0)}
                      required
                    />
                    {newOrderForm.items.length > 1 && (
                      <button 
                        type="button" 
                        onClick={() => removeFormItem(index)}
                        style={{ background: 'none', border: 'none', color: 'var(--accent-red)', cursor: 'pointer', padding: '0.25rem' }}
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div className="form-group">
                  <label className="form-label">Delivery Partner Name</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="e.g. Ramesh Kumar"
                    value={newOrderForm.deliveryPartnerName}
                    onChange={(e) => setNewOrderForm(prev => ({ ...prev, deliveryPartnerName: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Partner Phone</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="e.g. +91 9988776655"
                    value={newOrderForm.deliveryPartnerPhone}
                    onChange={(e) => setNewOrderForm(prev => ({ ...prev, deliveryPartnerPhone: e.target.value }))}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.5rem' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Create Order
                </button>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setIsCreateModalOpen(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer style={{ marginTop: 'auto', borderTop: '1px solid var(--border)', padding: '1.5rem 2rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', backgroundColor: 'var(--bg-secondary)' }}>
        <p>© 2026 IndiaExpress Deliveries. All Rights Reserved. Powered by MERN + Vercel Serverless.</p>
        <p style={{ marginTop: '0.25rem' }}>Live tracking operational across Mumbai, Delhi, Bangalore, Kolkata, Chennai, Hyderabad, Pune, and Jaipur.</p>
      </footer>
    </div>
  );
}

export default App;
