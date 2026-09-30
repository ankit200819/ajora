# 🛒 Ajora Collection — Backend & Meta WhatsApp Cloud API Setup Guide

This is the production-ready Node.js + Express backend for **Ajora Collection**. It handles order processing, MongoDB database storage, and automatic order notifications to your WhatsApp business number using the **official Meta WhatsApp Business Cloud API**.

---

## 📑 Table of Contents

1. [Prerequisites & Node.js Installation](#1-prerequisites--nodejs-installation)
2. [Project Overview & Directory Structure](#2-project-overview--directory-structure)
3. [Installing Dependencies](#3-installing-dependencies)
4. [Setting Up MongoDB (Local or Free MongoDB Atlas Cloud)](#4-setting-up-mongodb)
5. [Creating a Meta Developer App](#5-creating-a-meta-developer-app)
6. [Setting Up WhatsApp Business Cloud API](#6-setting-up-whatsapp-business-cloud-api)
7. [Getting Phone Number ID & Business Account ID](#7-getting-phone-number-id--business-account-id)
8. [Generating Access Tokens (Temporary & Permanent System User Token)](#8-generating-access-tokens)
9. [Configuring Your WhatsApp Recipient Number](#9-configuring-your-whatsapp-recipient-number)
10. [Creating and Configuring `.env`](#10-creating-and-configuring-env)
11. [Starting the Backend Server](#11-starting-the-backend-server)
12. [Testing the API with Postman or cURL](#12-testing-the-api-with-postman-or-curl)
13. [Connecting the Frontend Website](#13-connecting-the-frontend-website)
14. [API Reference & Endpoints](#14-api-reference--endpoints)

---

## 1. Prerequisites & Node.js Installation

1. Check if you have Node.js installed:
   ```bash
   node -v
   npm -v
   ```
2. If not installed, download the **LTS version (v18 or higher)** from [nodejs.org](https://nodejs.org/).

---

## 2. Project Overview & Directory Structure

```
backend/
├── config/
│   └── db.js                 # MongoDB connection & reconnect logic
├── controllers/
│   └── orderController.js    # Order processing & notification dispatcher
├── models/
│   └── Order.js              # Mongoose Order Schema with validation
├── routes/
│   └── orderRoutes.js        # REST API endpoints
├── services/
│   ├── whatsappService.js    # Official Meta WhatsApp Cloud API integration
│   └── emailService.js       # Customer confirmation & Admin email alerts
├── middleware/
│   ├── errorHandler.js       # Centralized 404 & Error Handler
│   ├── validateOrder.js      # Input validation & sanitization
│   └── rateLimiter.js        # Rate limiting (brute-force/spam protection)
├── utils/
│   ├── logger.js             # Formatted logs with sensitive credential masking
│   └── generateOrderId.js    # Unique Order ID generator (AJR-XXXXX)
├── .env                      # Your private credentials (DO NOT commit to git)
├── .env.example              # Template with descriptive comments
├── server.js                 # Express server entry point
├── package.json              # Project dependencies
└── README.md                 # Setup documentation
```

---

## 3. Installing Dependencies

Open a terminal in the `backend` folder and run:

```bash
cd backend
npm install
```

This installs:
- `express` — Fast web framework
- `mongoose` — MongoDB object modeling
- `axios` — HTTP client for Meta Graph API calls
- `dotenv` — Environment variables loader
- `cors` — Cross-Origin Resource Sharing
- `helmet` — Security headers
- `express-rate-limit` — Rate limiting for checkout and API
- `morgan` — Request logging
- `nodemailer` — Customer email confirmation (optional)
- `nodemon` — Auto-restart server during development

---

## 4. Setting Up MongoDB

You can use either a **Local MongoDB** or a **Free Cloud MongoDB Atlas cluster**.

### Option A: MongoDB Atlas (Cloud - Recommended)
1. Go to [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) and sign up for a free account.
2. Create a new **Free Shared Cluster (M0 Sandbox)**.
3. In **Database Access**, create a database user (e.g. `ajoraAdmin`) with a password.
4. In **Network Access**, click **Add IP Address** and choose **Allow Access from Anywhere** (`0.0.0.0/0`) or your server's IP.
5. In **Database > Clusters**, click **Connect > Drivers (Node.js)** and copy your connection string:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/ajora_collection?retryWrites=true&w=majority
   ```

### Option B: Local MongoDB
If you have MongoDB installed locally:
```env
MONGODB_URI=mongodb://127.0.0.1:27017/ajora_collection
```

---

## 5. Creating a Meta Developer App

To use the official **WhatsApp Business Cloud API**, you need a Meta (Facebook) Developer account:

1. Go to [developers.facebook.com](https://developers.facebook.com/) and log in with your Facebook account.
2. Click **My Apps** (top right) → **Create App**.
3. Select **Other** as the use case → Click **Next**.
4. Select **Business** as the app type → Click **Next**.
5. Enter an **App name** (e.g. `Ajora Collection Store`), your email, and associate your Meta Business Account if prompted → Click **Create App**.

---

## 6. Setting Up WhatsApp Business Cloud API

1. In your Meta App Dashboard, scroll down to **Add products to your app**.
2. Find **WhatsApp** and click **Set up**.
3. Meta will create a test WhatsApp Business Account and take you to the **API Setup** page.

---

## 7. Getting Phone Number ID & Business Account ID

On the **WhatsApp > API Setup** page:

1. Look for **Step 1: Select phone numbers**.
2. You will see:
   - **Phone number ID:** (e.g., `109283746519283`) ➡️ Copy this into `WHATSAPP_PHONE_NUMBER_ID` in `.env`.
   - **WhatsApp Business Account ID:** (e.g., `987654321012345`) ➡️ Copy this into `WHATSAPP_BUSINESS_ACCOUNT_ID` in `.env`.

---

## 8. Generating Access Tokens

### A. Temporary Access Token (For Testing - Valid 24 Hours)
- On the **API Setup** page, copy the **Temporary access token** and paste it into `META_ACCESS_TOKEN` in `.env`.

### B. Permanent System User Access Token (For Production)
Temporary tokens expire after 24 hours. For permanent production use:

1. Go to [business.facebook.com/settings](https://business.facebook.com/settings).
2. Under **Users**, click **System Users** → Click **Add**.
3. Name it (e.g. `Ajora WhatsApp Bot`) with the role **Admin**.
4. Click **Assign Assets** → Select **Apps** → Choose your app and grant **Full Control (Manage App)**.
5. Click **Generate New Token** → Select your App.
6. Under permissions, check:
   - `whatsapp_business_messaging`
   - `whatsapp_business_management`
7. Set Token Expiration to **Never** → Click **Generate Token**.
8. Copy this permanent token into `META_ACCESS_TOKEN` in `.env`.

---

## 9. Configuring Your WhatsApp Recipient Number

When using Meta's test sandbox phone number:
1. In the **API Setup** page, locate **Step 1: Select phone numbers > To field**.
2. Click **Manage phone number list** and add your personal WhatsApp number (e.g. `+91 9876543210`).
3. Meta will send a 6-digit verification code to your WhatsApp. Enter the code to verify.
4. Set `MY_WHATSAPP_NUMBER` in `.env` with country code and digits only:
   ```env
   MY_WHATSAPP_NUMBER=919876543210
   ```

*(Note: When you go live with your own official WhatsApp Business phone number, you can message any customer or admin without sandbox verification!)*

---

## 10. Creating and Configuring `.env`

Create a file named `.env` inside the `backend/` folder (or copy `.env.example`):

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5500,http://127.0.0.1:5500,http://localhost:3000

# MongoDB
MONGODB_URI=mongodb://127.0.0.1:27017/ajora_collection

# Meta WhatsApp Cloud API
META_ACCESS_TOKEN=EAAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
WHATSAPP_PHONE_NUMBER_ID=109283746519283
WHATSAPP_BUSINESS_ACCOUNT_ID=987654321012345
MY_WHATSAPP_NUMBER=919876543210
META_GRAPH_VERSION=v21.0

# Email (Optional)
ENABLE_EMAIL_NOTIFICATIONS=false
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
EMAIL_FROM="Ajora Collection" <orders@ajoracollection.com>
ADMIN_EMAIL=
```

---

## 11. Starting the Backend Server

Start development mode (with auto-restart):
```bash
npm run dev
```

Or production mode:
```bash
npm start
```

Expected output:
```
[INFO] MongoDB Connected: 127.0.0.1/ajora_collection
[SUCCESS] 🚀 Server running in development mode on port 5000
[INFO] Health check available at: http://localhost:5000/api/health
```

---

## 12. Testing the API with Postman or cURL

### 1. Health Check
```bash
curl http://localhost:5000/api/health
```

### 2. Create Order (POST `/api/orders`)
**cURL Example:**
```bash
curl -X POST http://localhost:5000/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customerName": "Ankit Kumar",
    "customerPhone": "9876543210",
    "customerEmail": "ankit@example.com",
    "deliveryAddress": {
      "fullAddress": "Flat 402, Royal Palms, Mall Road, Ludhiana, Punjab - 141001",
      "city": "Ludhiana",
      "pincode": "141001"
    },
    "products": [
      {
        "productId": "p1",
        "name": "Kundan Choker Necklace",
        "qty": 1,
        "price": 2499
      },
      {
        "productId": "p2",
        "name": "Gold Plated Earrings",
        "qty": 2,
        "price": 599
      }
    ],
    "subtotal": 3697,
    "shippingFee": 0,
    "totalAmount": 3697,
    "paymentMethod": "Cash on Delivery"
  }'
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "Order placed successfully!",
  "order": {
    "orderId": "AJR-48201",
    "customerName": "Ankit Kumar",
    "customerPhone": "9876543210",
    "customerEmail": "ankit@example.com",
    "totalAmount": 3697,
    "paymentMethod": "Cash on Delivery",
    "status": "New Order",
    "notificationStatus": {
      "whatsapp": {
        "sent": true,
        "messageId": "wamid.HBgMOTE...",
        "error": null
      }
    }
  }
}
```

---

## 13. Connecting the Frontend Website

In your existing JavaScript (`js/script.js`), send the checkout payload to `http://localhost:5000/api/orders`:

```javascript
const API_BASE_URL = 'http://localhost:5000/api';

async function submitOrderToBackend(orderPayload) {
  try {
    const response = await fetch(`${API_BASE_URL}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(orderPayload)
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || 'Failed to place order');
    }

    return data.order;
  } catch (error) {
    console.error('Order submission failed:', error);
    throw error;
  }
}
```

---

## 14. API Reference & Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Backend and database health status |
| `POST` | `/api/orders` | Create order, save to DB, send WhatsApp notification |
| `GET` | `/api/orders` | List orders (filters: `?status=New Order`, `?search=AJR`) |
| `GET` | `/api/orders/:id` | Get single order by `orderId` (e.g. `AJR-10293`) or `_id` |
| `PUT` | `/api/orders/:id/status` | Update status (`New Order`, `Processing`, `Shipped`, `Delivered`, `Cancelled`) |
| `DELETE` | `/api/orders/:id` | Delete/Cancel an order |

---

## 🔒 Security Best Practices Implemented

- **Credential Masking**: Meta access tokens, SMTP passwords, and secrets are automatically masked in console logs.
- **Helmet Security Headers**: Protects Express against common web vulnerabilities.
- **Rate Limiting**: Limits checkout order submissions to 20 requests per 10 minutes per IP.
- **Input Sanitization & Schema Validation**: Rejects invalid payloads before hitting the database.
- **Non-blocking Notifications**: WhatsApp API calls run asynchronously so customer checkout response time is always under 100ms.
