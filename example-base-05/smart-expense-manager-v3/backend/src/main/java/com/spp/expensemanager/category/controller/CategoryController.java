package com.spp.expensemanager.category.controller;

import java.net.URI;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import com.spp.expensemanager.auth.security.AppUserPrincipal;
import com.spp.expensemanager.category.dto.CategoryRequest;
import com.spp.expensemanager.category.dto.CategoryResponse;
import com.spp.expensemanager.category.entity.CategoryType;
import com.spp.expensemanager.category.service.CategoryService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/v1/categories")
public class CategoryController {
    private final CategoryService service;
    public CategoryController(CategoryService service) { this.service = service; }
    @GetMapping public List<CategoryResponse> findAll(@AuthenticationPrincipal AppUserPrincipal user, @RequestParam(required=false) CategoryType type) {
        List<CategoryResponse> result = service.findAll(user.getId(), type);
        if (result.isEmpty() && type == null) return service.createDefaultsIfEmpty(user.getId());
        return result;
    }
    @PostMapping public ResponseEntity<CategoryResponse> create(@AuthenticationPrincipal AppUserPrincipal user, @Valid @RequestBody CategoryRequest request) {
        CategoryResponse created = service.create(user.getId(), request);
        return ResponseEntity.created(URI.create("/api/v1/categories/" + created.id())).body(created);
    }
    @PutMapping("/{id}") public CategoryResponse update(@AuthenticationPrincipal AppUserPrincipal user, @PathVariable UUID id, @Valid @RequestBody CategoryRequest request) {
        return service.update(user.getId(), id, request);
    }
    @DeleteMapping("/{id}") public ResponseEntity<Void> archive(@AuthenticationPrincipal AppUserPrincipal user, @PathVariable UUID id) {
        service.archive(user.getId(), id); return ResponseEntity.noContent().build();
    }
}
