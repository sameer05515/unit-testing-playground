# Phase 2 — Authentication

## Flow

1. Register: validate input, normalize email, BCrypt-hash password, persist user.
2. Login: Spring Security `AuthenticationManager` verifies email/password.
3. Access token: signed HS256 JWT, 15-minute lifetime, user ID claim.
4. Refresh token: cryptographically random opaque token; only its SHA-256 hash is stored.
5. Refresh: validate stored token, revoke old token, issue a new access/refresh pair.
6. Logout: revoke the submitted refresh token.

## Endpoints

- `POST /v1/auth/register`
- `POST /v1/auth/login`
- `POST /v1/auth/refresh`
- `POST /v1/auth/logout`
- `GET /v1/auth/me`

## Security implementation notes

- BCrypt strength is configured to 12.
- API is stateless; server-side HTTP sessions are disabled.
- Refresh tokens are rotated.
- JWT signature and expiration are verified by JJWT.
- Use a secret of at least 32 random bytes, Base64-encoded, supplied via `JWT_SECRET` outside local development.
- Browser token persistence is localStorage in this development scaffold; use HttpOnly secure cookies before production.
