package com.spp.expensemanager.account.dto;

import java.math.BigDecimal;

import com.spp.expensemanager.account.entity.AccountType;
import jakarta.validation.constraints.*;

public record AccountRequest(
    @NotBlank @Size(max = 100) String name,
    @NotNull AccountType accountType,
    @NotBlank @Pattern(regexp = "^[A-Z]{3}$", message = "Currency must be a 3-letter uppercase ISO code")
    String currency,
    @NotNull @Digits(integer = 17, fraction = 2) BigDecimal openingBalance,
    @Size(max = 500) String notes
) {}
