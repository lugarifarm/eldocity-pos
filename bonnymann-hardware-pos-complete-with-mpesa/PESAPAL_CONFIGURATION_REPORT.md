# Pesapal Payment Configuration & Testing Report

## 📋 Configuration Status

### ✅ Configuration Methods Available

The system supports **TWO** configuration methods:

#### 1. **Environment Variables** (Primary - Used in `/api/pesapal/create-order`)
- `PESAPAL_CONSUMER_KEY` - Your Pesapal consumer key
- `PESAPAL_CONSUMER_SECRET` - Your Pesapal consumer secret  
- `PESAPAL_ENVIRONMENT` - Either `sandbox` or `production` (defaults to `production`)
- `NEXT_PUBLIC_APP_URL` - Your application URL (e.g., `https://yourdomain.com`)

#### 2. **Database Settings** (Alternative - Used in `PesapalService`)
- Table: `pesapal_settings`
- Stores encrypted credentials per tenant
- Managed via Admin UI at `/dashboard/admin/pesapal`

### 🔧 Current Implementation

**The `/api/pesapal/create-order` route uses Environment Variables:**
```typescript
const consumerKey = process.env.PESAPAL_CONSUMER_KEY
const consumerSecret = process.env.PESAPAL_CONSUMER_SECRET
const environment = process.env.PESAPAL_ENVIRONMENT || 'production'
```

**Base URLs:**
- Production: `https://pay.pesapal.com/v3`
- Sandbox: `https://cybqa.pesapal.com/pesapalv3`

---

## 🔄 Payment Flow

### **Step 1: Payment Initiation**
1. User selects payment method (M-Pesa or Card) in sales component
2. `handleMpesaPayment()` or `handleCardPayment()` is called
3. Sale record is created via `/api/sales` with status `pending`
4. `createPayment()` from `usePesapalPayment` hook is called
5. API call to `/api/pesapal/create-order` is made

### **Step 2: Pesapal Order Creation**
1. API authenticates with Pesapal using consumer key/secret
2. IPN URL is registered/retrieved: `${NEXT_PUBLIC_APP_URL}/api/pesapal/ipn`
3. Order is created with:
   - Merchant reference (sale number)
   - Amount and currency
   - Customer details
   - Callback URL: `/payment/pending?orderTrackingId={OrderTrackingId}&amount={amount}&currency={currency}`
4. Redirect URL is returned to frontend

### **Step 3: User Payment**
1. User is redirected to Pesapal payment page
2. User completes payment (M-Pesa or Card)
3. Pesapal redirects to callback URL: `/payment/pending`

### **Step 4: Payment Verification**
1. `/payment/pending` page checks payment status via `/api/pesapal/status`
2. Status API queries Pesapal for order status
3. If completed, redirects to `/payment/success`
4. If failed, redirects to `/payment/failed`

### **Step 5: IPN Notification** (Background)
1. Pesapal sends IPN to `/api/pesapal/ipn`
2. IPN handler verifies payment status
3. Updates sale record in database
4. Updates product stock if payment completed

---

## 🧪 Testing Checklist

### **Configuration Testing**

#### ✅ Test 1: Environment Variables
```bash
# Check if environment variables are set
echo $PESAPAL_CONSUMER_KEY
echo $PESAPAL_CONSUMER_SECRET
echo $PESAPAL_ENVIRONMENT
echo $NEXT_PUBLIC_APP_URL
```

**Expected:** All variables should be set with valid values

#### ✅ Test 2: Connection Test
- Navigate to: `/dashboard/admin/pesapal`
- Click "Test Connection" button
- Should show "Connected" status

**API Endpoint:** `/api/pesapal/test-connection`

#### ✅ Test 3: IPN Registration
- IPN should auto-register when creating first order
- Check logs for: `✅ IPN registered successfully`
- IPN URL: `${NEXT_PUBLIC_APP_URL}/api/pesapal/ipn`

### **Payment Flow Testing**

#### ✅ Test 4: Create Order
1. Go to Sales page
2. Add items to cart
3. Select "M-Pesa" or "Card" payment
4. Click "Process Payment"
5. Should redirect to Pesapal payment page

**Check:**
- Console logs show order creation
- Redirect URL is valid Pesapal URL
- Merchant reference matches sale number

#### ✅ Test 5: Payment Completion (Sandbox)
1. Use Pesapal sandbox test credentials
2. Complete payment on Pesapal page
3. Should redirect to `/payment/pending`
4. Should then redirect to `/payment/success`

**Check:**
- Sale status updated to `completed`
- Stock reduced for sold items
- Receipt generated

#### ✅ Test 6: IPN Processing
1. After payment, check server logs
2. Should see IPN received at `/api/pesapal/ipn`
3. Database should show payment status updated

**Check:**
- IPN logs in database (if `pesapal_ipn_logs` table exists)
- Sale record updated
- Payment record created

---

## 🐛 Potential Issues & Fixes

### **Issue 1: Missing Environment Variables**
**Symptom:** Error: "Pesapal credentials not configured"
**Fix:** Set environment variables in Vercel:
- `PESAPAL_CONSUMER_KEY`
- `PESAPAL_CONSUMER_SECRET`
- `PESAPAL_ENVIRONMENT` (sandbox/production)
- `NEXT_PUBLIC_APP_URL`

### **Issue 2: Authentication Failure**
**Symptom:** "Pesapal authentication failed: 401"
**Fix:** 
- Verify consumer key/secret are correct
- Check environment (sandbox vs production)
- Ensure credentials match the environment

### **Issue 3: IPN Not Working**
**Symptom:** Payment completes but sale not updated
**Fix:**
- Verify `NEXT_PUBLIC_APP_URL` is correct
- Check IPN URL is accessible (public)
- Verify IPN registration succeeded
- Check server logs for IPN requests

### **Issue 4: Callback Not Redirecting**
**Symptom:** Stuck on Pesapal page after payment
**Fix:**
- Verify callback URL in order creation
- Check `NEXT_PUBLIC_APP_URL` is set correctly
- Ensure callback route exists: `/api/pesapal/callback`

### **Issue 5: Stock Not Updating**
**Symptom:** Payment succeeds but stock unchanged
**Fix:**
- Check sale_items are created correctly
- Verify stock update logic in callback handler
- Check database permissions

---

## 📊 Database Tables Required

### **1. pesapal_settings** (Optional - for admin UI)
```sql
- id (uuid)
- tenant_id (uuid)
- consumer_key_encrypted (text)
- consumer_secret_encrypted (text)
- environment (text: 'sandbox' | 'production')
- ipn_url (text)
- callback_url (text)
- notification_id (text)
- is_active (boolean)
- created_at (timestamp)
- updated_at (timestamp)
```

### **2. pesapal_payments** (Optional - for tracking)
```sql
- id (uuid)
- tenant_id (uuid)
- sale_id (uuid, nullable)
- merchant_reference (text)
- order_tracking_id (text)
- amount (numeric)
- currency (text)
- status (text: 'pending' | 'completed' | 'failed' | 'cancelled')
- payment_method (text, nullable)
- confirmation_code (text, nullable)
- pesapal_data (jsonb, nullable)
- created_at (timestamp)
- updated_at (timestamp)
```

### **3. pesapal_ipn_logs** (Optional - for IPN tracking)
```sql
- id (uuid)
- order_tracking_id (text, nullable)
- merchant_reference (text, nullable)
- notification_type (text, nullable)
- raw_data (jsonb)
- processed (boolean)
- processed_at (timestamp, nullable)
- error_message (text, nullable)
- created_at (timestamp)
```

**Note:** The system works with just environment variables. Database tables are optional for enhanced tracking.

---

## 🚀 Quick Setup Guide

### **For Vercel Deployment:**

1. **Set Environment Variables:**
   ```
   PESAPAL_CONSUMER_KEY=your_consumer_key
   PESAPAL_CONSUMER_SECRET=your_consumer_secret
   PESAPAL_ENVIRONMENT=sandbox  # or production
   NEXT_PUBLIC_APP_URL=https://yourdomain.vercel.app
   ```

2. **Test Connection:**
   - Deploy to Vercel
   - Visit `/dashboard/admin/pesapal`
   - Click "Test Connection"

3. **Test Payment:**
   - Use sandbox mode first
   - Create a test sale
   - Select M-Pesa or Card
   - Complete payment with test credentials

4. **Go Live:**
   - Switch `PESAPAL_ENVIRONMENT` to `production`
   - Use production credentials
   - Test with small amount first

---

## 📝 API Endpoints

### **Payment Endpoints:**
- `POST /api/pesapal/create-order` - Create payment order
- `GET /api/pesapal/status?orderTrackingId={id}` - Check payment status
- `GET /api/pesapal/callback` - Payment callback handler
- `GET /api/pesapal/ipn` - IPN notification handler
- `POST /api/pesapal/register-ipn` - Register IPN URL
- `POST /api/pesapal/test-connection` - Test Pesapal connection

### **Payment Pages:**
- `/payment/pending` - Payment verification page
- `/payment/success` - Payment success page
- `/payment/failed` - Payment failure page

---

## ✅ Current Status

**Configuration Method:** Environment Variables ✅
**Payment Methods:** M-Pesa & Card via Pesapal ✅
**IPN Support:** Yes ✅
**Callback Support:** Yes ✅
**Admin UI:** Available at `/dashboard/admin/pesapal` ✅

---

## 🔍 Next Steps

1. **Verify Environment Variables** are set in Vercel
2. **Test Connection** using admin UI
3. **Test Payment Flow** in sandbox mode
4. **Monitor Logs** for any errors
5. **Switch to Production** when ready

---

**Last Updated:** $(date)
**Report Generated:** Automated analysis of codebase

