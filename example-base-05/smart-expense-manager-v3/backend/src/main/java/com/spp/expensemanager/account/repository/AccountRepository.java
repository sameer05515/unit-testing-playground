package com.spp.expensemanager.account.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import com.spp.expensemanager.account.entity.Account;

public interface AccountRepository extends JpaRepository<Account, UUID> {
    List<Account> findAllByUser_IdAndArchivedFalseOrderByCreatedAtDesc(UUID userId);
    Optional<Account> findByIdAndUser_IdAndArchivedFalse(UUID id, UUID userId);
    boolean existsByUser_IdAndNameIgnoreCaseAndArchivedFalse(UUID userId, String name);
}
