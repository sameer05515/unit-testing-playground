package com.spp.expensemanager.category.dto;

import java.time.Instant;
import java.util.UUID;
import com.spp.expensemanager.category.entity.CategoryType;

public record CategoryResponse(UUID id, String name, CategoryType type, String color, String icon, Instant createdAt) {}
