package com.spp.expensemanager.account.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import com.spp.expensemanager.account.entity.AccountType;

public record AccountResponse(
    UUID id,
    String name,
    AccountType accountType,
    String currency,
    BigDecimal openingBalance,
    String notes,
    Instant createdAt,
    Instant updatedAt
) {}
