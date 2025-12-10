# Pesapal Payment Testing Guide

## 🔍 Configuration Check Results

### ✅ **Configuration Status**

**Primary Method: Environment Variables** (Used by `/api/pesapal/create-order`)
- ✅ Uses `PESAPAL_CONSUMER_KEY` and `PESAPAL_CONSUMER_SECRET`
- ✅ Environment: `PESAPAL_ENVIRONMENT` (sandbox/production)
- ✅ App URL: `NEXT_PUBLIC_APP_URL`

**Secondary Method: Database Settings** (Used by `/api/pesapal/status` and other routes)
- ⚠️ Requires `pesapal_settings` table
- ⚠️ Uses encrypted credentials per tenant
- ⚠️ Managed via Admin UI

### ⚠️ **Inconsistency Found**

**Issue:** Different routes use different configuration methods:
- `create-order` → Uses environment variables ✅
- `status` → Uses database settings (PesapalService) ⚠️
- `test-connection` → Uses database settings ⚠️
- `register-ipn` → Uses database settings ⚠️

**Impact:** If you only set environment variables, the status check and other features won't work.

**Recommendation:** 
1. **Option A:** Set up database settings via Admin UI at `/dashboard/admin/pesapal`
2. **Option B:** Update status route to also use environment variables (code change needed)

---

## 🧪 Testing Steps

### **Step 1: Verify Environment Variables**

Check in Vercel Dashboard → Settings → Environment Variables:

```bash
Required Variables:
✅ PESAPAL_CONSUMER_KEY
✅ PESAPAL_CONSUMER_SECRET  
✅ PESAPAL_ENVIRONMENT (sandbox or production)
✅ NEXT_PUBLIC_APP_URL (e.g., https://yourdomain.vercel.app)
```

### **Step 2: Test Connection**

**Method 1: Via Admin UI**
1. Navigate to: `https://yourdomain.vercel.app/dashboard/admin/pesapal`
2. Enter your Pesapal credentials
3. Select environment (sandbox/production)
4. Click "Save Configuration"
5. Click "Test Connection"
6. Should show "Connected" ✅

**Method 2: Via API**
```bash
curl -X POST https://yourdomain.vercel.app/api/pesapal/test-connection
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Connection successful"
}
```

### **Step 3: Test Payment Flow (Sandbox)**

1. **Create a Test Sale:**
   - Go to Sales page
   - Add items to cart
   - Select "M-Pesa" or "Card" payment method
   - Click "Process Payment"

2. **Expected Behavior:**
   - ✅ Sale record created with status "pending"
   - ✅ Redirect to Pesapal payment page
   - ✅ URL should be: `https://cybqa.pesapal.com/...` (sandbox)

3. **Complete Payment:**
   - Use Pesapal sandbox test credentials
   - Complete payment
   - Should redirect to: `/payment/pending?orderTrackingId=...`

4. **Verify Payment:**
   - Page should check payment status
   - If successful → redirect to `/payment/success`
   - If failed → redirect to `/payment/failed`

### **Step 4: Verify Database Updates**

After successful payment, check:

1. **Sale Record:**
   ```sql
   SELECT * FROM sales 
   WHERE sale_number = 'SALE-...' 
   ORDER BY created_at DESC LIMIT 1;
   ```
   - Status should be `completed`
   - Should have `pesapal_order_id`

2. **Product Stock:**
   ```sql
   SELECT id, name, current_stock FROM products 
   WHERE id IN (SELECT product_id FROM sale_items WHERE sale_id = '...');
   ```
   - Stock should be reduced

3. **Payment Record** (if `pesapal_payments` table exists):
   ```sql
   SELECT * FROM pesapal_payments 
   WHERE order_tracking_id = '...';
   ```

### **Step 5: Test IPN (Background Notification)**

1. **Check IPN Registration:**
   - After first order, IPN should auto-register
   - Check logs for: `✅ IPN registered successfully`
   - IPN ID should be stored

2. **Simulate IPN** (if needed):
   ```bash
   curl -X GET "https://yourdomain.vercel.app/api/pesapal/ipn?OrderTrackingId=xxx&OrderMerchantReference=xxx&OrderNotificationType=PAYMENT"
   ```

3. **Verify IPN Processing:**
   - Check server logs
   - Sale should be updated
   - IPN log should be created (if table exists)

---

## 🐛 Common Issues & Solutions

### **Issue 1: "Pesapal credentials not configured"**

**Cause:** Environment variables not set

**Solution:**
1. Go to Vercel Dashboard
2. Project → Settings → Environment Variables
3. Add:
   - `PESAPAL_CONSUMER_KEY`
   - `PESAPAL_CONSUMER_SECRET`
   - `PESAPAL_ENVIRONMENT`
   - `NEXT_PUBLIC_APP_URL`
4. Redeploy

### **Issue 2: "Tenant not found" (Status Check)**

**Cause:** Status route requires tenant_id from database

**Solution:**
1. Ensure user has a profile with `tenant_id`
2. Or update status route to use environment variables

### **Issue 3: Payment redirects but status check fails**

**Cause:** Status route uses PesapalService which needs database settings

**Solution:**
1. Configure Pesapal via Admin UI: `/dashboard/admin/pesapal`
2. Or modify status route to use environment variables

### **Issue 4: IPN not working**

**Cause:** IPN URL not accessible or not registered

**Solution:**
1. Verify `NEXT_PUBLIC_APP_URL` is correct
2. Check IPN URL is publicly accessible: `https://yourdomain.vercel.app/api/pesapal/ipn`
3. Re-register IPN via Admin UI

### **Issue 5: Stock not updating after payment**

**Cause:** Stock update logic in callback handler

**Solution:**
1. Check callback handler: `/api/pesapal/callback`
2. Verify sale_items are created
3. Check database permissions

---

## 📊 Monitoring & Logs

### **Key Log Points:**

1. **Order Creation:**
   ```
   🔄 Received order request
   🔐 Getting Pesapal access token...
   ✅ Pesapal auth successful
   📦 Creating Pesapal order...
   ✅ Pesapal order created successfully
   ```

2. **Payment Status:**
   ```
   Checking payment status...
   Payment status: completed/failed
   ```

3. **IPN Processing:**
   ```
   IPN received: OrderTrackingId=xxx
   ✅ Payment status updated via IPN
   ✅ Sale status updated to completed
   ```

### **Vercel Logs:**
- Go to Vercel Dashboard → Your Project → Logs
- Filter by: `pesapal`, `payment`, `order`

---

## ✅ Success Criteria

Payment flow is working correctly if:

1. ✅ Order creation succeeds
2. ✅ Redirect to Pesapal works
3. ✅ Payment completion redirects correctly
4. ✅ Sale status updates to "completed"
5. ✅ Product stock is reduced
6. ✅ Receipt is generated
7. ✅ IPN notifications are received (optional)

---

## 🚀 Production Checklist

Before going live:

- [ ] Test in sandbox mode first
- [ ] Verify all environment variables are set
- [ ] Test complete payment flow end-to-end
- [ ] Verify IPN is registered
- [ ] Check callback URLs are correct
- [ ] Test with small real amount
- [ ] Monitor logs for errors
- [ ] Set up error alerts
- [ ] Document credentials securely
- [ ] Switch to production environment
- [ ] Update `PESAPAL_ENVIRONMENT` to `production`
- [ ] Use production credentials

---

**Last Updated:** $(date)

