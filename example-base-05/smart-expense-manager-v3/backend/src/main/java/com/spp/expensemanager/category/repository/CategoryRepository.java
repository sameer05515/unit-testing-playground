package com.spp.expensemanager.category.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import com.spp.expensemanager.category.entity.Category;
import com.spp.expensemanager.category.entity.CategoryType;

public interface CategoryRepository extends JpaRepository<Category, UUID> {
    List<Category> findAllByUser_IdAndArchivedFalseOrderByTypeAscNameAsc(UUID userId);
    Optional<Category> findByIdAndUser_IdAndArchivedFalse(UUID id, UUID userId);
    boolean existsByUser_IdAndTypeAndNameIgnoreCaseAndArchivedFalse(UUID userId, CategoryType type, String name);
}
