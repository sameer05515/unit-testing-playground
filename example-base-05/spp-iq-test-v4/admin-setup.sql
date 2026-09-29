-- Run after registering your account in the application.
-- Replace the email with the email address used during registration.
UPDATE users
SET role = 'admin'
WHERE email = 'your-email@example.com';

-- Verify the account role.
SELECT id, name, email, role
FROM users
WHERE email = 'your-email@example.com';
