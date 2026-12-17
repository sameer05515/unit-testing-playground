package com.spp.expensemanager.transaction.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import com.spp.expensemanager.transaction.entity.TransactionType;

public record TransactionResponse(UUID id, TransactionType type, BigDecimal amount, String currency,
    UUID accountId, String accountName, UUID destinationAccountId, String destinationAccountName,
    UUID categoryId, String categoryName, LocalDate transactionDate, String description, String notes, Instant createdAt) {}
