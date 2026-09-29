package com.spp.expensemanager.account.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import com.spp.expensemanager.auth.entity.AppUser;
import jakarta.persistence.*;

@Entity
@Table(
    name = "accounts",
    indexes = @Index(name = "idx_accounts_user_active", columnList = "user_id, archived")
)
public class Account {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(nullable = false, length = 100)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "account_type", nullable = false, length = 30)
    private AccountType accountType;

    @Column(nullable = false, length = 3)
    private String currency;

    @Column(name = "opening_balance", nullable = false, precision = 19, scale = 2)
    private BigDecimal openingBalance;

    @Column(length = 500)
    private String notes;

    @Column(nullable = false)
    private boolean archived;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Account() {}

    public Account(
        AppUser user,
        String name,
        AccountType accountType,
        String currency,
        BigDecimal openingBalance,
        String notes
    ) {
        this.user = user;
        this.name = name;
        this.accountType = accountType;
        this.currency = currency;
        this.openingBalance = openingBalance;
        this.notes = notes;
        this.archived = false;
    }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public void update(
        String name,
        AccountType accountType,
        String currency,
        BigDecimal openingBalance,
        String notes
    ) {
        this.name = name;
        this.accountType = accountType;
        this.currency = currency;
        this.openingBalance = openingBalance;
        this.notes = notes;
    }

    public void archive() { this.archived = true; }

    public UUID getId() { return id; }
    public String getName() { return name; }
    public AccountType getAccountType() { return accountType; }
    public String getCurrency() { return currency; }
    public BigDecimal getOpeningBalance() { return openingBalance; }
    public String getNotes() { return notes; }
    public boolean isArchived() { return archived; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
