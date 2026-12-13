package com.foodcourt.menu;

import com.foodcourt.common.model.BaseEntity;
import com.foodcourt.stall.Stall;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(
        name = "menu_items",
        indexes = {
                @Index(name = "idx_menu_items_stall", columnList = "stall_id")
        }
)
public class MenuItem extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "stall_id", nullable = false, foreignKey = @ForeignKey(name = "fk_menu_items_stall"))
    private Stall stall;

    @Column(nullable = false, length = 140)
    private String name;

    @Column(nullable = false, length = 500)
    private String description;

    @Column(nullable = false, length = 80)
    private String category;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Column(nullable = false)
    private boolean available = true;

    @Column(nullable = false)
    private boolean veg = true;

    @Column(name = "prep_minutes", nullable = false)
    private int prepMinutes = 8;

    @Column(name = "customization_options_json", columnDefinition = "TEXT")
    private String customizationOptionsJson;

    protected MenuItem() {
    }

    public MenuItem(
            Stall stall,
            String name,
            String description,
            String category,
            BigDecimal price,
            boolean available,
            boolean veg,
            int prepMinutes,
            String customizationOptionsJson
    ) {
        this.stall = stall;
        this.name = name;
        this.description = description;
        this.category = category;
        this.price = price;
        this.available = available;
        this.veg = veg;
        this.prepMinutes = prepMinutes;
        this.customizationOptionsJson = customizationOptionsJson;
    }

    public Long getId() {
        return id;
    }

    public Stall getStall() {
        return stall;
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

    public BigDecimal getPrice() {
        return price;
    }

    public boolean isAvailable() {
        return available;
    }

    public void setAvailable(boolean available) {
        this.available = available;
    }

    public boolean isVeg() {
        return veg;
    }

    public int getPrepMinutes() {
        return prepMinutes;
    }

    public String getCustomizationOptionsJson() {
        return customizationOptionsJson;
    }
}
