# IndiaExpress Tracker 🚚

A premium, full-stack, real-time order tracking application designed for a multi-city delivery service in India. The application features dedicated portals for **Customers**, **Delivery Agents**, and **Operations Administrators** to allow live status propagation and tracking updates.

---

## 🌟 Features

*   **📍 Customer Live Tracking View:**
    *   Search by Order ID to check shipment status.
    *   Visual progress timeline detailing exact timestamp, operator notes, and status transition history.
    *   Animated CSS route simulation illustrating package movements between warehouse and destination.
    *   Automatic live polling to fetch real-time database updates without page refresh.
*   **🛵 Delivery Agent Workspace:**
    *   Pill-based city selector to filter assignments to local areas (Mumbai, Delhi, Bangalore, etc.).
    *   View all active shipments assigned to the selected city hub.
    *   Agent registration inputs (Agent Name & Phone) to stamp identity on packages.
    *   Live state machine toggles: transition order status between `Dispatched`, `Out for Delivery`, `Delivered`, and `Cancelled`.
*   **📊 Operations Admin Dashboard:**
    *   Real-time statistics counter displaying summary totals (Total Shipments, Pending, Dispatched, Out for Delivery, Delivered, Cancelled).
    *   Multi-faceted filters (search by Order ID/Customer Name, filter by City, filter by Status).
    *   Comprehensive order management module (modify status, assign/update delivery partner name & phone, add dispatch logs).
    *   Integrated form wizard to register and generate new orders.
    *   **"Reset & Seed DB"** button to restore the entire database back to default Indian mock orders.
*   **🎨 Rich Aesthetics & UX:**
    *   Sleek dark-mode theme utilizing modern color accents, glassmorphic headers, neon highlight states, glowing animations, and custom scrollbars.
    *   Robust responsive design supporting desktop, tablet, and mobile screens.

---

## 🏗️ Architecture Design

```mermaid
graph TD
    Client[React Frontend / Vite] <-->|HTTP REST / JSON / Live Polling| ExpressApp[Node.js / Express Backend]
    ExpressApp <-->|Mongoose ODM| Atlas[MongoDB Atlas Cloud Database]
    
    subgraph Vercel Cloud Serverless
        ExpressApp
    end
    
    subgraph Client Browser
        Client
    end
```

### 1. Database Model (Mongoose Schema)
The Orders collection structure stores status modifications sequentially under a tracking history array to maintain trace evidence of the shipment's path:

*   `orderId` (String, unique key, e.g. `DEL-DEL-1002`)
*   `customerName` (String, recipient's name)
*   `city` (String, indexed delivery hub city)
*   `status` (String, enum: `Pending`, `Dispatched`, `Out for Delivery`, `Delivered`, `Cancelled`)
*   `deliveryAddress` (String, street address)
*   `deliveryPartner` (Subdocument containing `name` and `phone`)
*   `items` (Array of objects containing `name`, `quantity`, `price`)
*   `totalAmount` (Number, auto-calculated on order generation)
*   `statusHistory` (Array of subdocuments containing `status`, `timestamp`, `updatedBy`, `notes`)
*   `timestamps` (auto-generated MongoDB metadata)

---

## 🚀 Local Development Setup

### Prerequisites
*   [Node.js](https://nodejs.org/) (v16+ recommended)
*   A [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) database cluster or a local MongoDB database server.

---

### Step 1: Set up the Backend
1. Navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to create your environment variables:
   ```bash
   cp .env.example .env
   ```
4. Edit the newly created `.env` and replace `your_mongodb_atlas_connection_string` with your actual MongoDB connection string:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/order-tracker?retryWrites=true&w=majority
   PORT=5000
   ```
5. Run the database seed script to populate default Indian data:
   ```bash
   npm run seed
   ```
6. Start the Express API server:
   ```bash
   npm run dev
   ```
   The backend will start on [http://localhost:5000](http://localhost:5000).

---

### Step 2: Set up the Frontend
1. Open a new terminal and navigate to the `frontend/` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to set local api routing:
   ```bash
   cp .env.example .env.local
   ```
4. Ensure the `.env.local` contains the local backend URI:
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api
   ```
5. Start the Vite React development server:
   ```bash
   npm run dev
   ```
   The application will start on [http://localhost:5173](http://localhost:5173). Open this URL in your web browser.

---

## ☁️ Deployment Guide

### Part 1: MongoDB Atlas Setup
1. Log in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create a free Shared Cluster.
2. In **Database Access**, create a database user with read/write privileges (note the username and password).
3. In **Network Access**, add an IP Access list entry. Allow access from anywhere (`0.0.0.0/0`) since Vercel utilizes dynamic serverless IP ranges.
4. Click on **Connect** -> **Drivers** and copy the Connection String URI.

---

### Part 2: Backend Deployment on Vercel
The backend is pre-configured with a `vercel.json` file which directs all requests to the root index script running on Vercel's serverless Node environment.

1. Open your terminal at the `backend/` directory.
2. Install the Vercel CLI (if not already installed):
   ```bash
   npm install -g vercel
   ```
3. Run the deployment command:
   ```bash
   vercel
   ```
4. Authenticate, choose **"Create a new project"**, select your organization, and name your project (e.g. `order-tracker-backend`).
5. When prompted for environment variables, add `MONGODB_URI` and paste your MongoDB Atlas Connection String.
6. Trigger the production release:
   ```bash
   vercel --prod
   ```
7. Note down the public URL of your deployed backend (e.g., `https://order-tracker-backend.vercel.app`).

---

### Part 3: Frontend Deployment on Vercel
1. Open your terminal at the `frontend/` directory.
2. Run the deployment command:
   ```bash
   vercel
   ```
3. Choose **"Create a new project"**, name the project (e.g. `order-tracker-frontend`).
4. Keep the default settings (Vercel will detect Vite automatically and use the correct build/output directories).
5. When prompted to specify Environment Variables, add `VITE_API_BASE_URL` with the value set to your deployed backend API URL:
   ```env
   VITE_API_BASE_URL=https://order-tracker-backend.vercel.app/api
   ```
6. Deploy to production:
   ```bash
   vercel --prod
   ```
7. Click the public URL generated for your frontend to interact with the live deployed tracker!

---

## 🔌 API Documentation

| Method | Endpoint | Description | Payload Schema |
| :--- | :--- | :--- | :--- |
| **GET** | `/api/health` | Health Check endpoint | None |
| **GET** | `/api/orders` | List orders (supports filters: `city`, `status`, `search`) | None |
| **GET** | `/api/orders/:orderId` | Get detailed status trace logs for a specific order | None |
| **POST** | `/api/orders` | Register/Create a new shipment | `{ customerName, city, deliveryAddress, items: [{ name, price, quantity }], deliveryPartnerName?, deliveryPartnerPhone? }` |
| **PUT** | `/api/orders/:orderId/status` | Append a status update and write custom log notes | `{ status, updatedBy, notes?, deliveryPartnerName?, deliveryPartnerPhone? }` |
| **POST** | `/api/orders/reset` | Clear all custom modifications and re-seed with mock data | None |

---

## 🧪 Testing Live Operations Flow

To verify that the frontend, backend, and MongoDB are correctly sharing data:

1. **Seed the database:** Log into your deployed Admin Panel and click **"Reset & Seed DB"**. The database will populate with 8 Indian order presets.
2. **Confirm listings:** Navigate to the **Admin Panel** tab. You will see a list of orders (e.g., `DEL-DEL-1002`, `DEL-MUM-1001`) with correct Indian cities and prices.
3. **Trace customer tracking:** Click on **Track Order** tab, paste the ID `DEL-DEL-1002`, and click **Track**. You will see the timeline status is currently "Out for Delivery", and the vehicle graphic is active on the map.
4. **Transition live status:** Go to the **Delivery Partner** tab, select **Delhi** as the city, and select order `DEL-DEL-1002`. Enter your name, phone number, choose **Delivered** in status, add a comment like `"Delivered safely to neighbor's house."`, and click **Publish Update**.
5. **Observe immediate propagation:**
    *   Switch to the **Track Order** tab. You will see the timeline has instantly updated to **Delivered** with your name and custom comment logged at the top, and the simulation map updated.
    *   The Admin Panel statistics counts will automatically reflect one less active order and one more delivered order.
    *   Check your MongoDB Atlas database collection directly; the Order document will reflect the updated status and status history array elements in real-time.
