# Verify SMS Credentials - Step by Step Guide

## Current Error: 401 Unauthorized

This means your Africa's Talking API credentials are being rejected. Follow these steps to fix it.

## Step 1: Get Your Credentials from Africa's Talking

1. **Sign in** to [Africa's Talking Dashboard](https://account.africastalking.com/)
2. **Go to Settings** → **API Keys** (or **Developers** → **API Keys**)
3. **Copy your API Key** (it's a long string, usually starts with letters/numbers)
4. **Copy your Username** (this is your account username, not email)
5. **Note your environment**: Are you using **Sandbox** or **Production**?

## Step 2: Verify Credentials Format

### API Key
- Should be a long string (usually 30+ characters)
- Example format: `a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6`
- **NOT** your password
- **NOT** your consumer key/secret

### Username
- This is your **account username** (not email)
- Usually your account name or app name
- Example: `sandbox` or `your_app_name`

## Step 3: Set Environment Variables in Vercel

1. Go to **Vercel Dashboard** → Your Project
2. Click **Settings** → **Environment Variables**
3. Add these variables:

```
AFRICASTALKING_API_KEY=your_actual_api_key_here
AFRICASTALKING_USERNAME=your_actual_username_here
AFRICASTALKING_ENV=sandbox
```

**Important:**
- Use **exact** values from Africa's Talking dashboard
- No quotes around values
- No spaces before/after the `=`
- Case-sensitive

## Step 4: Check Environment

- **Sandbox**: For testing (free credits)
  - Set `AFRICASTALKING_ENV=sandbox`
  - Use sandbox API key and username
- **Production**: For live SMS
  - Set `AFRICASTALKING_ENV=production`
  - Use production API key and username

## Step 5: Redeploy

**CRITICAL:** After adding/updating environment variables:
1. Go to **Deployments** tab
2. Click **Redeploy** on the latest deployment
3. Wait for deployment to complete

Environment variables only take effect after redeployment!

## Step 6: Verify in Server Logs

After redeploying, try sending an SMS and check your **Vercel logs**:

1. Go to **Vercel Dashboard** → Your Project → **Logs**
2. Look for these messages:
   - `✅ SMS credentials validated`
   - `🔑 Africa's Talking credentials found`
   - `📤 Direct API: Request details:`

If you see:
- `❌ Missing credentials` → Environment variables not set
- `❌ 401 Unauthorized` → Credentials are wrong
- `✅ SMS credentials validated` → Credentials are correct

## Common Mistakes

### Mistake 1: Using Wrong Credentials
- ❌ Using email instead of username
- ❌ Using password instead of API key
- ✅ Use API Key and Username from dashboard

### Mistake 2: Not Redeploying
- ❌ Adding env vars but not redeploying
- ✅ Always redeploy after adding env vars

### Mistake 3: Wrong Environment
- ❌ Using sandbox credentials with production env
- ✅ Match credentials to environment

### Mistake 4: Typos in Variable Names
- ❌ `AFRICASTALKING_APIKEY` (missing underscore)
- ❌ `AFRICASTALKING_USER` (missing NAME)
- ✅ Exact names: `AFRICASTALKING_API_KEY` and `AFRICASTALKING_USERNAME`

## Testing Your Credentials

After setting up, the server logs will show:
```
📤 Direct API: Request details: {
  username: "your_username",
  apiKeyLength: 32,
  apiKeyPrefix: "abc12345...",
  ...
}
```

If you see `apiKeyLength: 0` or `username: "not set"`, the environment variables aren't being read.

## Still Getting 401?

1. **Double-check** credentials in Africa's Talking dashboard
2. **Verify** environment variables in Vercel (check for typos)
3. **Redeploy** your application
4. **Check** server logs for detailed error messages
5. **Try** regenerating your API key in Africa's Talking dashboard

## Need Help?

If credentials are correct but still getting 401:
- Check Africa's Talking account status
- Verify API key hasn't expired
- Contact Africa's Talking support with your API key prefix (first 8 characters)

