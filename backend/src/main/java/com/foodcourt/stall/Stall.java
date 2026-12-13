package com.foodcourt.stall;

import com.foodcourt.common.model.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "stalls")
public class Stall extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, length = 400)
    private String description;

    @Column(nullable = false, length = 80)
    private String category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StallStatus status;

    @Column(nullable = false, length = 120)
    private String location;

    @Column(nullable = false, length = 16)
    private String emoji;

    @Column(name = "accent_color", nullable = false, length = 30)
    private String accentColor;

    @Column(name = "avg_prep_minutes", nullable = false)
    private int avgPrepMinutes;

    /**
     * Monotonic per-stall ticket counter incremented inside a pessimistic DB lock
     * so concurrent checkouts never receive duplicate queue numbers.
     */
    @Column(name = "next_queue_number", nullable = false)
    private int nextQueueNumber = 101;

    @Column(name = "max_capacity")
    private Integer maxCapacity = 15;

    protected Stall() {
    }

    public Stall(
            String name,
            String description,
            String category,
            StallStatus status,
            String location,
            String emoji,
            String accentColor,
            int avgPrepMinutes
    ) {
        this.name = name;
        this.description = description;
        this.category = category;
        this.status = status;
        this.location = location;
        this.emoji = emoji;
        this.accentColor = accentColor;
        this.avgPrepMinutes = avgPrepMinutes;
        this.nextQueueNumber = 101;
    }

    public int allocateNextQueueNumber() {
        int assigned = this.nextQueueNumber;
        this.nextQueueNumber = assigned + 1;
        return assigned;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public String getCategory() {
        return category;
    }

    public StallStatus getStatus() {
        return status;
    }

    public void setStatus(StallStatus status) {
        this.status = status;
    }

    public String getLocation() {
        return location;
    }

    public String getEmoji() {
        return emoji;
    }

    public String getAccentColor() {
        return accentColor;
    }

    public int getAvgPrepMinutes() {
        return avgPrepMinutes;
    }

    public int getNextQueueNumber() {
        return nextQueueNumber;
    }

    public int getEffectiveMaxCapacity() {
        return maxCapacity != null && maxCapacity > 0 ? maxCapacity : 15;
    }

    public void setMaxCapacity(int maxCapacity) {
        this.maxCapacity = maxCapacity;
    }
}
