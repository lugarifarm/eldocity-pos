# Africa's Talking Username Examples

## What is AFRICASTALKING_USERNAME?

The `AFRICASTALKING_USERNAME` is your **account/app username** in Africa's Talking, not your email address.

## Examples

### Sandbox (Testing) Environment

For **sandbox/testing**, the username is usually:

```
sandbox
```

This is the default username for sandbox accounts.

**Full example:**
```bash
AFRICASTALKING_USERNAME=sandbox
```

### Production Environment

For **production**, the username is usually your **app name** or **company name**:

**Examples:**
```
bonnymann
eldocity
myhardwarestore
bonnymann_hardware
eldocity_paints
```

**Full examples:**
```bash
# Example 1: Simple company name
AFRICASTALKING_USERNAME=bonnymann

# Example 2: App name
AFRICASTALKING_USERNAME=myapp

# Example 3: With underscore
AFRICASTALKING_USERNAME=bonnymann_hardware

# Example 4: All lowercase
AFRICASTALKING_USERNAME=eldocitypaints
```

## How to Find Your Username

### Method 1: Dashboard → API Keys
1. Sign in to [Africa's Talking Dashboard](https://account.africastalking.com/)
2. Go to **Settings** → **API Keys**
3. Look for the **"Username"** field
4. Copy that exact value

### Method 2: Dashboard → Profile
1. Go to your **Account Profile**
2. Look for **"Username"** or **"App Name"**
3. Copy that value

### Method 3: When You Created Your App
- The username is the name you used when creating your Africa's Talking app
- It's the identifier for your application

## Important Notes

### ✅ Correct Format
- Can be lowercase: `bonnymann`
- Can be uppercase: `BONNYMANN`
- Can be mixed case: `BonnyMann`
- Can include underscores: `bonnymann_hardware`
- Can include numbers: `bonnymann123`
- Usually 3-20 characters

### ❌ Common Mistakes
- **NOT** your email: `user@example.com` ❌
- **NOT** your password ❌
- **NOT** your API key ❌
- **NOT** your full name ❌

## Real-World Examples

### Example 1: Sandbox Account
```bash
AFRICASTALKING_USERNAME=sandbox
AFRICASTALKING_ENV=sandbox
```

### Example 2: Production Account - Company Name
```bash
AFRICASTALKING_USERNAME=bonnymann
AFRICASTALKING_ENV=production
```

### Example 3: Production Account - App Name
```bash
AFRICASTALKING_USERNAME=hardware_pos
AFRICASTALKING_ENV=production
```

## Verification

After setting your username, check the server logs when sending SMS. You should see:

```
📤 Direct API: Request details: {
  username: "sandbox",  // or your actual username
  ...
}
```

If you see `username: "not set"`, the environment variable isn't being read.

## Still Not Sure?

1. **Check your Africa's Talking dashboard** - The username is displayed in the API Keys section
2. **Check your account creation email** - It usually contains your username
3. **Contact Africa's Talking support** - They can tell you your username
4. **Try "sandbox"** - If you're testing, this is usually the default

## Summary

- **Sandbox**: Usually `sandbox`
- **Production**: Your app/company name (e.g., `bonnymann`, `eldocity`)
- **Format**: Alphanumeric, can include underscores
- **Length**: Usually 3-20 characters
- **Case**: Can be any case (lowercase, uppercase, mixed)

