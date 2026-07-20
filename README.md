# 📦 BharatExpress week-5 Tech Hub: Real-Time E-Commerce & Delivery Tracker

BharatExpress Tech Hub is a premium, full-stack e-commerce store and real-time logistics tracking platform. The application features a stunning glassmorphic dark-theme dashboard with dedicated, role-based workflows for **Customers**, **Delivery Partners**, and **Admins**. 

Customers can purchase high-end tech gear, track their orders via a real-time progress timeline, and watch status changes propagate instantly across the system as **Delivery Partners** pick up runs and **Admins** manage logistics from the Control Center.

---

## 🔗 Live Deployments

*   **Vercel Frontend Client**: [https://frontend-ten-lime-97.vercel.app](https://frontend-ten-lime-97.vercel.app)
*   **Vercel Backend API Gateway**: [https://backend-ten-tau-85.vercel.app](https://backend-ten-tau-85.vercel.app)
*   **System Health Check**: [https://backend-ten-tau-85.vercel.app/health](https://backend-ten-tau-85.vercel.app/health)

---

## 🏗️ Architecture Overview

The system utilizes a three-tier architecture:

```mermaid
graph TD
    A[React/Vite Frontend Client - Vercel] -->|REST APIs HTTP/JSON| B[Express/Node.js Serverless Backend - Vercel]
    B -->|Mongoose ODM| C[(MongoDB Atlas Cluster)]
    style A fill:#6366f1,stroke:#333,stroke-width:2px,color:#fff
    style B fill:#06b6d4,stroke:#333,stroke-width:2px,color:#fff
    style C fill:#10b981,stroke:#333,stroke-width:2px,color:#fff
```

### 1. Database Tier (MongoDB Atlas)
*   **Orders Collection**: Stores logistics records with sample Indian cities (`Mumbai`, `Delhi`, `Bengaluru`, `Hyderabad`, etc.), customer information, ordered tech items, and real-time delivery statuses.
*   **Model Schema**: Employs Mongoose validating enums, automated timestamps, and unique order ID generation (e.g. `DEL-XXXXXX`).

### 2. Logic Tier (Node.js & Express)
*   **Serverless Database Middleware**: Uses a connection-caching middleware wrapper that intercepts requests on Vercel to establish or reuse the MongoDB connection during cold-starts.
*   **Endpoints**:
    *   `GET /api/orders`: Query and filter orders by city, status, or search terms.
    *   `GET /api/orders/:id`: Find an order by its MongoDB ID or custom Order ID.
    *   `POST /api/orders`: Register a new tech purchase.
    *   `PUT /api/orders/:id`: Modify statuses and assign delivery partners.
    *   `DELETE /api/orders/:id`: Purge a record from the ledger.
    *   `POST /api/orders/seed`: Wipes and seeds database collections with 7 fresh Indian tech order profiles.

### 3. Presentation Tier (React & Vite)
*   **Design System**: Crafted with Vanilla CSS featuring CSS Custom Properties, Outfit & Plus Jakarta Sans typography, radial glassmorphic gradients, interactive micro-animations, and custom scrollbars.
*   **Product Catalog**: Features actual product photographs and descriptions for items:
    *   `QuantumPro ANC Headphones` - ₹14,999
    *   `AeroLite Mechanical Keyboard` - ₹8,499
    *   `NovaGrip Wireless Mouse` - ₹4,299
    *   `ApexView 27" Curved Monitor` - ₹24,999
    *   `ChargePad 3-in-1 Wireless Charger` - ₹3,499
*   **SVG Data Visualizations**: Custom, responsive administrative charts mapping order load and revenue per Indian metropolitan hub.
*   **State Hydration**: Periodic polling (configurable auto-refresh) keeps all active views in sync across different devices or tabs.

---

## 🛠️ Environment Variables Configuration

### Backend (`backend/.env` & Vercel Project Settings)
```ini
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxx.mongodb.net/studentdb
PORT=3000
```

### Frontend (`frontend/.env` & Vercel Project Settings)
```ini
VITE_API_URL=https://backend-ten-tau-85.vercel.app/api
```

---

## 🚀 Step-by-Step Deployment Steps

### Part 1: MongoDB Atlas Setup
1.  Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create a free tier Shared Cluster.
2.  In **Database Access**, create a user with read/write permissions.
3.  In **Network Access**, whitelist `0.0.0.0/0` (allow connections from anywhere) so that Vercel serverless functions can resolve queries.
4.  Copy the connection string (starting with `mongodb+srv://...`).

### Part 2: Backend Deployment (Vercel)
1.  Navigate into the `backend/` folder.
2.  Link the codebase to Vercel in non-interactive mode:
    ```bash
    npx vercel link --yes
    ```
3.  Register the database environment variable permanently:
    ```bash
    echo your_mongodb_atlas_connection_string | npx vercel env add MONGO_URI production
    ```
4.  Deploy to production:
    ```bash
    npx vercel --prod --yes
    ```
    This generates the live API gateway alias `https://backend-ten-tau-85.vercel.app`.

### Part 3: Frontend Deployment (Vercel)
1.  Navigate into the `frontend/` folder.
2.  Link the frontend codebase to Vercel:
    ```bash
    npx vercel link --yes
    ```
3.  Register the backend endpoint url variable permanently:
    ```bash
    echo https://backend-ten-tau-85.vercel.app/api| npx vercel env add VITE_API_URL production
    ```
4.  Deploy to production:
    ```bash
    npx vercel --prod --yes
    ```
    This builds the production build statically (injecting `VITE_API_URL` during Vite compilation) and publishes the static web app on Vercel at `https://frontend-ten-lime-97.vercel.app`.

---

## 🧪 How to Test the Live Data Flow

To witness the real-time order tracking and persona coordination:

### Step 1: Initialize Database
1.  Open the [Live Frontend](https://frontend-ten-lime-97.vercel.app).
2.  Click **Reset & Seed DB** in the header. You will see a success toast confirming that 7 Indian orders have been created in MongoDB Atlas.

### Step 2: Simulate a Customer placing an Order
1.  Ensure you are in the **Customer Portal** tab.
2.  Review the tech product catalog displaying actual photographs and descriptions.
3.  Under "Place a New Order", click one of the **Quick Combos** (e.g., *Pro Gaming Bundle*). The system will automatically configure the city to Mumbai and load the items.
4.  Enter a name (e.g. `Rohan Dev`) and click **Place Order**.
5.  Copy the newly generated **Order ID** (e.g., `DEL-123456`) displayed in the tracking panel.

### Step 3: Dispatch in the Delivery Partner Portal
1.  Click the **Delivery Partner** view tab at the top.
2.  Set your operational name to `Vikram Rao` and operational city route to `Mumbai`.
3.  You will see `Rohan Dev`'s order listed under the active list. Select it.
4.  Click **Accept & Start Preparing** -> Observe status changes to `Preparing`.
5.  Click **Go Out for Delivery** -> Observe status changes to `Out for Delivery` with your name assigned.

### Step 4: Monitor real-time status in Customer View
1.  Open another browser window or switch to the **Customer Portal**.
2.  Paste the Order ID `DEL-123456` in the tracking search bar and click **Track**.
3.  You will see a live glowing progress timeline stating that the package is `Out for Delivery` and showing `Vikram Rao` as the courier partner.

### Step 5: Oversee Operations in Admin Control Center
1.  Switch to the **Control Center (Admin)** view tab.
2.  Observe the metrics update (revenue total, active counts, delivered percentages).
3.  See the city bar charts adjust. Select the order and override the status to `Delivered`.
4.  Checking the Customer tracker again will show the order marked as completed (`Delivered` with a green checkmark).
