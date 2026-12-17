# Architecture

## Architectural style

Modular monolith. The application is deployed as one backend initially, while business capabilities remain separated by module.

## Backend module conventions

Each module should own its vertical slice:

```text
<module>/
  controller/
  service/
  repository/
  entity/
  dto/
```

Initial modules:

- `auth`: registration, login, JWT access tokens, and refresh-token rotation
- `account`: cash, bank, wallet, credit-card, and investment accounts
- `category`: user-owned income and expense categories
- `transaction`: income, expense, and transfer records
- `dashboard`: current summaries, trends, and category analytics
- `report`: date-range financial summaries

`common` is reserved for genuinely shared cross-cutting concerns, not business logic.

## Data ownership

This is a personal expense manager rather than a multi-tenant SaaS product. Every financial record is associated with the authenticated user's UUID; services derive ownership from the JWT principal and do not accept a client-supplied userId.

## Database change management

Flyway is included as the intended schema migration tool. Hibernate schema generation is set to validation only (`ddl-auto: validate`); Flyway owns all schema changes. Add versioned SQL migrations under:

`backend/src/main/resources/db/migration/`

## API conventions

- API prefix: `/api`
- REST resources use plural nouns
- Request/response DTOs are separate from JPA entities
- Validate incoming request payloads
- Use `BigDecimal` for monetary amounts; never use floating-point types for money
