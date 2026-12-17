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

- `account`: cash, bank, and wallet accounts
- `category`: income and expense categories
- `transaction`: income, expense, and transfer records
- `budget`: monthly and category budgets
- `report`: summaries and analytics

`common` is reserved for genuinely shared cross-cutting concerns, not business logic.

## Data ownership

This is a personal expense manager for an individual user. The first version does not implement multi-tenant SaaS behavior. User authentication and ownership rules will be designed before exposing personal financial data through APIs.

## Database change management

Flyway is included as the intended schema migration tool. Hibernate schema auto-generation is disabled (`ddl-auto: none`). Add versioned SQL migrations under:

`backend/src/main/resources/db/migration/`

## API conventions

- API prefix: `/api`
- REST resources use plural nouns
- Request/response DTOs are separate from JPA entities
- Validate incoming request payloads
- Use `BigDecimal` for monetary amounts; never use floating-point types for money
