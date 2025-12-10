# Fix SMS 401 Authentication Error

## Error: "Request failed with status code 401"

This error means your **Africa's Talking API credentials are invalid or missing**.

## What This Means

A **401 Unauthorized** error from Africa's Talking API indicates:
- ❌ Invalid API Key
- ❌ Invalid Username  
- ❌ Missing credentials
- ❌ Credentials not set in environment variables

## How to Fix

### Step 1: Verify Environment Variables

Make sure these are set in your **Vercel environment variables** (or `.env.local` for local development):

```bash
AFRICASTALKING_API_KEY=your_api_key_here
AFRICASTALKING_USERNAME=your_username_here
AFRICASTALKING_ENV=sandbox  # or 'production'
AFRICASTALKING_SENDER_ID=your_sender_id  # optional
```

### Step 2: Get Your Credentials

1. **Sign in** to [Africa's Talking Dashboard](https://account.africastalking.com/)
2. **Go to Settings** → **API Keys**
3. **Copy your API Key**
4. **Copy your Username** (usually your account username)
5. **Check if you're in Sandbox or Production**

### Step 3: Set Environment Variables in Vercel

1. Go to **Vercel Dashboard** → Your Project → **Settings** → **Environment Variables**
2. Add each variable:
   - `AFRICASTALKING_API_KEY` = Your API key
   - `AFRICASTALKING_USERNAME` = Your username
   - `AFRICASTALKING_ENV` = `sandbox` or `production`
3. **Redeploy** your application

### Step 4: Verify Credentials

After setting environment variables, check the server logs when sending SMS. You should see:

```
✅ SMS credentials validated
🔑 Africa's Talking credentials found
✅ Africa's Talking client initialized successfully
```

If you see warnings about missing credentials, the environment variables aren't set correctly.

## Common Issues

### Issue 1: Credentials Not Set
**Symptom:** Error says "Missing credentials"  
**Fix:** Add environment variables in Vercel

### Issue 2: Wrong Credentials
**Symptom:** 401 error even with credentials set  
**Fix:** 
- Double-check API key and username
- Make sure you're using the correct environment (sandbox vs production)
- Regenerate API key if needed

### Issue 3: Sandbox vs Production
**Symptom:** Works in one environment but not the other  
**Fix:** 
- Set `AFRICASTALKING_ENV=sandbox` for testing
- Set `AFRICASTALKING_ENV=production` for live

### Issue 4: API Key Expired
**Symptom:** Was working, now getting 401  
**Fix:** Generate a new API key in Africa's Talking dashboard

## Testing Your Credentials

You can test your credentials using the debug endpoint:

1. Visit: `/api/sms/debug` (if available)
2. Or check server logs when sending SMS
3. Look for credential validation messages

## After Fixing

Once credentials are set correctly:
1. ✅ Redeploy your application
2. ✅ Try sending an SMS again
3. ✅ Check server logs for confirmation
4. ✅ You should see "✅ SMS credentials validated"

## Need Help?

If you're still getting 401 errors after setting credentials:
1. Check Vercel environment variables are set correctly
2. Verify credentials in Africa's Talking dashboard
3. Check server logs for detailed error messages
4. Ensure you've redeployed after adding environment variables

