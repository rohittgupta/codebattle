# CodeBattle Security Verification Checklist

## XSS Prevention
- [ ] Try creating contest with title: `<script>alert('xss')</script>`
      → Should be stripped/escaped, no alert
- [ ] Try problem description: `<img src=x onerror=alert(1)>`
      → Should be stripped
- [ ] Try username: `<script>document.cookie</script>`
      → Should be rejected by alphanumeric validation
- [ ] Check Content-Security-Policy header in response
      → curl -I http://localhost:5000/api/health

## CSRF Prevention
- [ ] sameSite=strict on auth cookie → Check in browser DevTools → Application → Cookies
- [ ] httpOnly=true on auth cookie → Should NOT appear in document.cookie
- [ ] In production, CSRF token required for POST/PUT/DELETE

## NoSQL Injection
- [ ] Try login with: {"email": {"$gt": ""}, "password": "anything"}
      → Should return 401, not leak data
- [ ] Try query param: /api/contests?status[$gt]=
      → Should be sanitized

## Authentication
- [ ] Access /api/auth/me without token → 401
- [ ] Access protected routes without token → 401
- [ ] Tampered JWT token → 401
- [ ] After logout, old cookie doesn't work → 401

## Authorization
- [ ] User 2 can't update User 1's contest → 403
- [ ] User 2 can't add problems to User 1's contest → 403
- [ ] User 2 can't access admin panel of User 1's contest → 403
- [ ] User 2 can't flag users in User 1's contest → 403

## Rate Limiting
- [ ] 100+ rapid requests to /api → 429 after limit
- [ ] 10+ rapid login attempts → 429 after limit
- [ ] Check X-RateLimit headers in response

## Input Validation
- [ ] Empty required fields → 400
- [ ] Too long strings → 400
- [ ] Invalid email format → 400
- [ ] Negative duration → 400
- [ ] Invalid enum values → 400

## Headers (check with: curl -I http://localhost:5000/api/health)
- [ ] X-Content-Type-Options: nosniff
- [ ] X-Frame-Options: SAMEORIGIN
- [ ] Content-Security-Policy present
- [ ] X-XSS-Protection present