package com.spp.expensemanager.category.dto;

import com.spp.expensemanager.category.entity.CategoryType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CategoryRequest(
    @NotBlank @Size(max = 80) String name,
    @NotNull CategoryType type,
    @Size(max = 24) String color,
    @Size(max = 32) String icon
) {}
