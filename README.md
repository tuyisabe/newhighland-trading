# Newhighland Service & Trading — Online Shopping Platform

> **Freshness, Quality, and Convenience at Your Doorstep.**

A complete, full-stack, role-based e-commerce platform for supplying fresh **fruits**, **vegetables**, and **quality meat**, built with **React + Material UI (MUI)**, **Node.js + Express**, **MySQL** (with automatic persistent SQLite dev fallback via `sql.js`), **JWT Authentication**, **Cloudinary / local image uploads**, and **WhatsApp Business Cloud API** notifications.

---

## Demo Accounts (Seeded Automatically)

| Role | Email | Password | Portal |
| --- | --- | --- | --- |
| **Admin** | `admin@newhighland.rw` | `Admin@123` | `/admin` |
| **Agent** | `agent@newhighland.rw` | `Agent@123` | `/agent` |
| **Customer** | `customer@newhighland.rw` | `Customer@123` | `/customer` |

*(You can also click the quick-fill buttons on the Sign In page or register a new customer account at `/register`.)*

---

## Running Locally

### 1. Start the Backend API (port 5000)
```bash
cd backend
npm install
npm run dev
```

### 2. Start the Frontend (port 5173)
```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Switching to MySQL (Production)

The complete MySQL 8+ schema is located in [`backend/database/schema.sql`](backend/database/schema.sql).

1. Import the schema into MySQL:
   ```bash
   mysql -u root -p < backend/database/schema.sql
   ```
2. Update `backend/.env`:
   ```env
   DB_CLIENT=mysql
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=newhighland_db
   ```
3. Restart the backend — it will automatically connect via `mysql2/promise` and seed sample data on first run.

---

## WhatsApp Business Cloud API Configuration

Set these environment variables securely in `backend/.env` (**never** in frontend code):

```env
ADMIN_WHATSAPP_NUMBER=+250788000000
WHATSAPP_API_ENABLED=true
WHATSAPP_API_VERSION=v21.0
WHATSAPP_PHONE_NUMBER_ID=your_meta_phone_number_id
WHATSAPP_ACCESS_TOKEN=your_meta_system_user_access_token
```

When `WHATSAPP_API_ENABLED=false` (local dev), every automated order alert and status update is logged safely to the `whatsapp_logs` database table and visible inside **Admin → WhatsApp & Messages** and on each order review page.

---

## Cloudinary Image Storage (Optional)

Add these values to `backend/.env` to store uploaded product and agent-purchase photos in Cloudinary. If omitted, images save locally under `backend/uploads/`.

```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

---

## Core Business Workflow Implemented

1. **Customer** browses catalog, builds a shopping cart or saved shopping list, sets units (`kg`, `grams`, `pieces`, `bunches`, etc.), adds special instructions, and places an order.
2. **Instant Notifications**: Customer sees *"Your order has been received successfully. Please wait while our team prepares your order."* An automated WhatsApp notification is triggered to the Admin number and in-app alerts go to Admin.
3. **Agent** accepts the order (or Admin assigns it), shops the products, and manually records **actual purchase prices**, quantities, suppliers, notes, and optional images.
   - If an item is unavailable, the Agent suggests a **substitution** for the Customer to approve or reject.
   - Agents **cannot** set or edit official customer-facing selling prices.
4. **Admin** reviews every agent purchase submission, edits details if needed, sets the **official final selling price**, and approves/rejects/requests corrections. The backend automatically recalculates:
   - Actual purchase cost
   - Final selling subtotal
   - Delivery fee
   - Total customer payment
   - Gross profit
5. **Customer** receives a notification to review and confirm the final selling price before delivery and tracks the order across all **10 real-time statuses**.
