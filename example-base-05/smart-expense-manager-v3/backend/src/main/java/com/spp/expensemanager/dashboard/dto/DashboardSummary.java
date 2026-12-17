package com.spp.expensemanager.dashboard.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record DashboardSummary(LocalDate periodStart, LocalDate periodEnd, String currency,
    BigDecimal totalBalance, BigDecimal totalIncome, BigDecimal totalExpense, BigDecimal netCashFlow,
    long transactionCount, List<MonthlySummary> monthlyTrend, List<CategoryExpense> expenseByCategory,
    List<AccountBalance> accounts) {
    public record MonthlySummary(String month, BigDecimal income, BigDecimal expense) {}
    public record CategoryExpense(UUID categoryId, String categoryName, BigDecimal amount) {}
    public record AccountBalance(UUID accountId, String accountName, BigDecimal balance) {}
}
