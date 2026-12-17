package com.spp.expensemanager.transaction.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import com.spp.expensemanager.account.entity.Account;
import com.spp.expensemanager.auth.entity.AppUser;
import com.spp.expensemanager.category.entity.Category;
import jakarta.persistence.*;

@Entity
@Table(name = "transactions", indexes = {
    @Index(name = "idx_transactions_user_date", columnList = "user_id, transaction_date"),
    @Index(name = "idx_transactions_account", columnList = "account_id"),
    @Index(name = "idx_transactions_category", columnList = "category_id")
})
public class FinancialTransaction {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private TransactionType type;
    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal amount;
    @Column(nullable = false, length = 3)
    private String currency;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "account_id", nullable = false)
    private Account account;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "destination_account_id")
    private Account destinationAccount;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "category_id")
    private Category category;
    @Column(name = "transaction_date", nullable = false)
    private LocalDate transactionDate;
    @Column(nullable = false, length = 150)
    private String description;
    @Column(length = 500)
    private String notes;
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected FinancialTransaction() {}
    public FinancialTransaction(AppUser user, TransactionType type, BigDecimal amount, String currency, Account account,
        Account destinationAccount, Category category, LocalDate transactionDate, String description, String notes) {
        this.user=user; this.type=type; this.amount=amount; this.currency=currency; this.account=account;
        this.destinationAccount=destinationAccount; this.category=category; this.transactionDate=transactionDate;
        this.description=description; this.notes=notes;
    }
    @PrePersist void onCreate() { Instant now=Instant.now(); createdAt=now; updatedAt=now; }
    @PreUpdate void onUpdate() { updatedAt=Instant.now(); }
    public void update(TransactionType type, BigDecimal amount, String currency, Account account, Account destinationAccount,
        Category category, LocalDate transactionDate, String description, String notes) {
        this.type=type; this.amount=amount; this.currency=currency; this.account=account; this.destinationAccount=destinationAccount;
        this.category=category; this.transactionDate=transactionDate; this.description=description; this.notes=notes;
    }
    public UUID getId(){return id;} public TransactionType getType(){return type;} public BigDecimal getAmount(){return amount;}
    public String getCurrency(){return currency;} public Account getAccount(){return account;} public Account getDestinationAccount(){return destinationAccount;}
    public Category getCategory(){return category;} public LocalDate getTransactionDate(){return transactionDate;} public String getDescription(){return description;}
    public String getNotes(){return notes;} public Instant getCreatedAt(){return createdAt;}
}
