# Africa's Talking SMS Credentials - Complete List

## Required Credentials

These **MUST** be set for SMS to work:

### 1. `AFRICASTALKING_API_KEY`
- **What it is**: Your Africa's Talking API key
- **Where to find it**: 
  - Sign in to [Africa's Talking Dashboard](https://account.africastalking.com/)
  - Go to **Settings** → **API Keys** (or **Developers** → **API Keys**)
  - Copy your API Key
- **Format**: Long alphanumeric string (usually 30+ characters)
- **Example**: `a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0`
- **Note**: This is **NOT** your password or consumer key

### 2. `AFRICASTALKING_USERNAME`
- **What it is**: Your Africa's Talking account username
- **Where to find it**: 
  - Same dashboard → **Settings** → **API Keys**
  - Or your account profile
- **Format**: Usually your account name or app name
- **Examples**: 
  - Sandbox: `sandbox` (default sandbox username)
  - Production: `yourcompany` or `myapp` or `bonnymann` (your actual app/company name)
  - Can be lowercase, uppercase, or mixed case
- **Note**: This is your **username**, not your email address
- **How to find**: 
  - In dashboard, look for "Username" field in API Keys section
  - It's the name you used when creating your Africa's Talking app/account

### 3. `AFRICASTALKING_ENV`
- **What it is**: Environment setting (sandbox or production)
- **Options**: 
  - `sandbox` - For testing (free credits)
  - `production` - For live SMS sending
- **Default**: If not set, defaults to sandbox
- **Example**: `sandbox` or `production`

## Optional Credentials

These are **optional** but recommended:

### 4. `AFRICASTALKING_SENDER_ID`
- **What it is**: Your branded sender ID (what recipients see as the sender)
- **Where to find it**: 
  - Dashboard → **SMS** → **Sender IDs**
  - Or request one from Africa's Talking
- **Format**: Short text (usually 3-11 characters)
- **Example**: `ELDOCITY` or `BONNYMANN`
- **Note**: Must be approved by Africa's Talking. If not set, uses default/numeric sender ID
- **Status**: Optional - SMS will still work without it

## Complete Environment Variables List

Add these to your **Vercel Environment Variables**:

```bash
# REQUIRED - Must have these
AFRICASTALKING_API_KEY=your_api_key_here
AFRICASTALKING_USERNAME=your_username_here
AFRICASTALKING_ENV=sandbox

# OPTIONAL - Nice to have
AFRICASTALKING_SENDER_ID=your_sender_id_here
```

## How to Set in Vercel

1. Go to **Vercel Dashboard** → Your Project
2. Click **Settings** → **Environment Variables**
3. Click **Add New**
4. For each variable:
   - **Key**: `AFRICASTALKING_API_KEY` (exact name, case-sensitive)
   - **Value**: Your actual API key
   - **Environment**: Select `Production`, `Preview`, and `Development` (or just `Production`)
5. Click **Save**
6. **Repeat** for each credential
7. **Redeploy** your application (important!)

## Credential Verification Checklist

After setting credentials, verify:

- [ ] `AFRICASTALKING_API_KEY` is set and matches dashboard
- [ ] `AFRICASTALKING_USERNAME` is set and matches dashboard
- [ ] `AFRICASTALKING_ENV` matches your account type (sandbox/production)
- [ ] `AFRICASTALKING_SENDER_ID` is set (if you have one)
- [ ] All variables are spelled correctly (case-sensitive)
- [ ] No extra spaces before/after the `=` sign
- [ ] Application has been **redeployed** after adding variables

## Where to Get Credentials

### For Sandbox (Testing)
1. Sign up at [Africa's Talking](https://africastalking.com/)
2. Create a **Sandbox** account (free)
3. Go to Dashboard → **Settings** → **API Keys**
4. Copy **Sandbox API Key** and **Sandbox Username**

### For Production (Live)
1. Upgrade to **Production** account
2. Go to Dashboard → **Settings** → **API Keys**
3. Copy **Production API Key** and **Production Username**
4. Request a **Sender ID** (takes 1-2 business days for approval)

## Testing Your Credentials

After setting credentials and redeploying:

1. Try sending an SMS
2. Check **Vercel Logs** for:
   - `✅ SMS credentials validated` - Good!
   - `🔑 Africa's Talking credentials found` - Good!
   - `❌ Missing credentials` - Bad! Check env vars
   - `❌ 401 Unauthorized` - Bad! Wrong credentials

## Common Issues

### Issue: "Missing credentials"
**Solution**: Environment variables not set or not redeployed

### Issue: "401 Unauthorized"
**Solution**: 
- Wrong API key or username
- Using sandbox credentials with production env (or vice versa)
- Credentials copied incorrectly (extra spaces, typos)

### Issue: "Invalid sender ID"
**Solution**: 
- Sender ID not approved yet
- Sender ID doesn't match your account
- Leave `AFRICASTALKING_SENDER_ID` empty if you don't have one

## Security Notes

- ✅ **Never** commit credentials to Git
- ✅ **Always** use environment variables
- ✅ **Never** expose API keys in client-side code
- ✅ **Rotate** API keys if compromised
- ✅ **Use** different keys for sandbox and production

## Summary

**Minimum Required:**
- `AFRICASTALKING_API_KEY` ✅
- `AFRICASTALKING_USERNAME` ✅
- `AFRICASTALKING_ENV` ✅

**Optional:**
- `AFRICASTALKING_SENDER_ID` (for branded SMS)

**Total: 3 required, 1 optional**

