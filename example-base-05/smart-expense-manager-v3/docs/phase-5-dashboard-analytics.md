# Phase 5 — Dashboard and Analytics

## Dashboard
`GET /api/v1/dashboard/summary` returns current-month INR income, expense, net cash flow, transaction count, current INR account balances, six-month income/expense trend, and current-month expense-by-category totals.

## Reports
`GET /api/v1/reports/summary?from=YYYY-MM-DD&to=YYYY-MM-DD` returns date-range totals, category expense breakdown, and monthly income/expense breakdown.

## Currency policy
The dashboard/report monetary aggregates use INR transactions and INR accounts only. Amounts in other currencies are excluded rather than incorrectly summed without an FX conversion rate. Account pages still display each account in its own currency.
