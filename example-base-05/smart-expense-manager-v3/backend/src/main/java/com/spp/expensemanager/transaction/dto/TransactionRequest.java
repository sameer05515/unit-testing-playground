package com.spp.expensemanager.transaction.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;
import com.spp.expensemanager.transaction.entity.TransactionType;
import jakarta.validation.constraints.*;

public record TransactionRequest(
    @NotNull TransactionType type,
    @NotNull @DecimalMin(value="0.01") @Digits(integer=17, fraction=2) BigDecimal amount,
    @NotNull UUID accountId,
    UUID destinationAccountId,
    UUID categoryId,
    @NotNull LocalDate transactionDate,
    @NotBlank @Size(max=150) String description,
    @Size(max=500) String notes
) {}
