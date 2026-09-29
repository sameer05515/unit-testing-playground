package com.spp.expensemanager.transaction.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import com.spp.expensemanager.transaction.entity.FinancialTransaction;

public interface FinancialTransactionRepository extends JpaRepository<FinancialTransaction, UUID> {
    List<FinancialTransaction> findAllByUser_IdOrderByTransactionDateDescCreatedAtDesc(UUID userId);
    Optional<FinancialTransaction> findByIdAndUser_Id(UUID id, UUID userId);
}
