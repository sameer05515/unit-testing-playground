package com.spp.expensemanager.category.service;

import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.spp.expensemanager.auth.repository.AppUserRepository;
import com.spp.expensemanager.category.dto.CategoryRequest;
import com.spp.expensemanager.category.dto.CategoryResponse;
import com.spp.expensemanager.category.entity.Category;
import com.spp.expensemanager.category.entity.CategoryType;
import com.spp.expensemanager.category.repository.CategoryRepository;

@Service
@Transactional
public class CategoryService {
    private final CategoryRepository categories;
    private final AppUserRepository users;
    public CategoryService(CategoryRepository categories, AppUserRepository users) { this.categories = categories; this.users = users; }

    @Transactional(readOnly = true)
    public List<CategoryResponse> findAll(UUID userId, CategoryType type) {
        List<Category> found = categories.findAllByUser_IdAndArchivedFalseOrderByTypeAscNameAsc(userId);
        if (found.isEmpty()) return List.of();
        return found.stream().filter(c -> type == null || c.getType() == type).map(this::response).toList();
    }

    public List<CategoryResponse> createDefaultsIfEmpty(UUID userId) {
        if (!categories.findAllByUser_IdAndArchivedFalseOrderByTypeAscNameAsc(userId).isEmpty()) return findAll(userId, null);
        var user = users.findById(userId).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User no longer exists"));
        List<Category> defaults = List.of(
            new Category(user, "Salary", CategoryType.INCOME, "#16a36a", "💼"),
            new Category(user, "Freelance", CategoryType.INCOME, "#2684d9", "💻"),
            new Category(user, "Investment", CategoryType.INCOME, "#7b61c8", "📈"),
            new Category(user, "Food", CategoryType.EXPENSE, "#e58a35", "🍽️"),
            new Category(user, "Transport", CategoryType.EXPENSE, "#4389c9", "🚗"),
            new Category(user, "Shopping", CategoryType.EXPENSE, "#b56bc2", "🛍️"),
            new Category(user, "Bills", CategoryType.EXPENSE, "#d45d5d", "🧾"),
            new Category(user, "Health", CategoryType.EXPENSE, "#279b91", "💊"),
            new Category(user, "Education", CategoryType.EXPENSE, "#6374c9", "📚"),
            new Category(user, "Other", CategoryType.EXPENSE, "#7d8798", "•••")
        );
        categories.saveAll(defaults);
        return findAll(userId, null);
    }

    public CategoryResponse create(UUID userId, CategoryRequest request) {
        ensureUnique(userId, request.type(), request.name(), null);
        var user = users.findById(userId).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User no longer exists"));
        return response(categories.save(new Category(user, request.name().trim(), request.type(), clean(request.color()), clean(request.icon()))));
    }

    public CategoryResponse update(UUID userId, UUID id, CategoryRequest request) {
        Category category = owned(userId, id);
        ensureUnique(userId, request.type(), request.name(), id);
        category.update(request.name().trim(), request.type(), clean(request.color()), clean(request.icon()));
        return response(categories.save(category));
    }

    public void archive(UUID userId, UUID id) { Category category = owned(userId, id); category.archive(); categories.save(category); }

    private Category owned(UUID userId, UUID id) {
        return categories.findByIdAndUser_IdAndArchivedFalse(id, userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));
    }
    private void ensureUnique(UUID userId, CategoryType type, String name, UUID currentId) {
        boolean exists = categories.findAllByUser_IdAndArchivedFalseOrderByTypeAscNameAsc(userId).stream()
            .anyMatch(category -> !category.getId().equals(currentId)
                && category.getType() == type
                && category.getName().equalsIgnoreCase(name.trim()));
        if (exists) throw new ResponseStatusException(HttpStatus.CONFLICT, "Category already exists for this type");
    }
    private String clean(String value) { return value == null || value.isBlank() ? null : value.trim(); }
    private CategoryResponse response(Category c) { return new CategoryResponse(c.getId(), c.getName(), c.getType(), c.getColor(), c.getIcon(), c.getCreatedAt()); }
}
