package com.spp.expensemanager.category.entity;

import java.time.Instant;
import java.util.UUID;

import com.spp.expensemanager.auth.entity.AppUser;
import jakarta.persistence.*;

@Entity
@Table(name = "categories", indexes = @Index(name = "idx_categories_user_active", columnList = "user_id, archived"))
public class Category {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(nullable = false, length = 80)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CategoryType type;

    @Column(length = 24)
    private String color;

    @Column(length = 32)
    private String icon;

    @Column(nullable = false)
    private boolean archived;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Category() {}

    public Category(AppUser user, String name, CategoryType type, String color, String icon) {
        this.user = user; this.name = name; this.type = type; this.color = color; this.icon = icon;
    }

    @PrePersist void onCreate() { Instant now = Instant.now(); createdAt = now; updatedAt = now; }
    @PreUpdate void onUpdate() { updatedAt = Instant.now(); }
    public void update(String name, CategoryType type, String color, String icon) {
        this.name = name; this.type = type; this.color = color; this.icon = icon;
    }
    public void archive() { archived = true; }
    public UUID getId() { return id; }
    public String getName() { return name; }
    public CategoryType getType() { return type; }
    public String getColor() { return color; }
    public String getIcon() { return icon; }
    public boolean isArchived() { return archived; }
    public Instant getCreatedAt() { return createdAt; }
}
