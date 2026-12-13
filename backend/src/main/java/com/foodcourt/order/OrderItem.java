package com.foodcourt.order;

import com.foodcourt.menu.MenuItem;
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
        name = "order_items",
        indexes = {
                @Index(name = "idx_order_items_order", columnList = "order_id")
        }
)
public class OrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false, foreignKey = @ForeignKey(name = "fk_order_items_order"))
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "menu_item_id", nullable = false, foreignKey = @ForeignKey(name = "fk_order_items_menu_item"))
    private MenuItem menuItem;

    @Column(name = "item_name_snapshot", nullable = false, length = 140)
    private String itemNameSnapshot;

    @Column(name = "unit_price_snapshot", nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPriceSnapshot;

    @Column(nullable = false)
    private int quantity;

    @Column(name = "customizations_json", columnDefinition = "TEXT")
    private String customizationsJson;

    @Column(name = "customizations_summary", length = 400)
    private String customizationsSummary;

    @Column(name = "dietary_notes", length = 200)
    private String dietaryNotes;

    @Column(name = "line_total", nullable = false, precision = 10, scale = 2)
    private BigDecimal lineTotal;

    protected OrderItem() {
    }

    public OrderItem(
            MenuItem menuItem,
            String itemNameSnapshot,
            BigDecimal unitPriceSnapshot,
            int quantity,
            String customizationsJson,
            String customizationsSummary,
            String dietaryNotes,
            BigDecimal lineTotal
    ) {
        this.menuItem = menuItem;
        this.itemNameSnapshot = itemNameSnapshot;
        this.unitPriceSnapshot = unitPriceSnapshot;
        this.quantity = quantity;
        this.customizationsJson = customizationsJson;
        this.customizationsSummary = customizationsSummary;
        this.dietaryNotes = dietaryNotes;
        this.lineTotal = lineTotal;
    }

    void setOrder(Order order) {
        this.order = order;
    }

    public Long getId() {
        return id;
    }

    public MenuItem getMenuItem() {
        return menuItem;
    }

    public String getItemNameSnapshot() {
        return itemNameSnapshot;
    }

    public BigDecimal getUnitPriceSnapshot() {
        return unitPriceSnapshot;
    }

    public int getQuantity() {
        return quantity;
    }

    public String getCustomizationsJson() {
        return customizationsJson;
    }

    public String getCustomizationsSummary() {
        return customizationsSummary;
    }

    public String getDietaryNotes() {
        return dietaryNotes;
    }

    public BigDecimal getLineTotal() {
        return lineTotal;
    }
}
