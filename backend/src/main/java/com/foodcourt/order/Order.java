package com.foodcourt.order;

import com.foodcourt.common.exception.BusinessRuleException;
import com.foodcourt.common.model.BaseEntity;
import com.foodcourt.stall.Stall;
import com.foodcourt.user.User;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
        name = "orders",
        indexes = {
                @Index(name = "idx_orders_stall_status", columnList = "stall_id, order_status"),
                @Index(name = "idx_orders_code", columnList = "order_code", unique = true),
                @Index(name = "idx_orders_idempotency", columnList = "idempotency_key", unique = true)
        }
)
public class Order extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_code", nullable = false, unique = true, length = 32)
    private String orderCode;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false, foreignKey = @ForeignKey(name = "fk_orders_customer"))
    private User customer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "stall_id", nullable = false, foreignKey = @ForeignKey(name = "fk_orders_stall"))
    private Stall stall;

    @Column(name = "total_amount", nullable = false, precision = 10, scale = 2)
    private BigDecimal totalAmount;

    @Enumerated(EnumType.STRING)
    @Column(name = "order_status", nullable = false, length = 24)
    private OrderStatus orderStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", nullable = false, length = 24)
    private PaymentStatus paymentStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method", length = 24)
    private PaymentMethod paymentMethod = PaymentMethod.UPI_PREPAY;

    @Column(name = "rejection_reason", length = 250)
    private String rejectionReason;

    @Column(name = "queue_number")
    private Integer queueNumber;

    @Column(name = "estimated_wait_minutes")
    private Integer estimatedWaitMinutes;

    @Column(name = "idempotency_key", unique = true, length = 80)
    private String idempotencyKey;

    @Column(length = 300)
    private String notes;

    @Column(name = "accepted_at")
    private Instant acceptedAt;

    @Column(name = "preparing_at")
    private Instant preparingAt;

    @Column(name = "ready_at")
    private Instant readyAt;

    @Column(name = "collected_at")
    private Instant collectedAt;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderItem> items = new ArrayList<>();

    protected Order() {
    }

    public Order(
            String orderCode,
            User customer,
            Stall stall,
            BigDecimal totalAmount,
            PaymentStatus paymentStatus,
            PaymentMethod paymentMethod,
            String idempotencyKey,
            String notes
    ) {
        this.orderCode = orderCode;
        this.customer = customer;
        this.stall = stall;
        this.totalAmount = totalAmount;
        this.orderStatus = OrderStatus.PLACED;
        this.paymentStatus = paymentStatus;
        this.paymentMethod = paymentMethod != null ? paymentMethod : PaymentMethod.UPI_PREPAY;
        this.idempotencyKey = idempotencyKey;
        this.notes = notes;
    }

    public void reject(String reason) {
        if (this.orderStatus != OrderStatus.PLACED && this.orderStatus != OrderStatus.ACCEPTED) {
            throw new BusinessRuleException(
                    "Only PLACED or ACCEPTED orders can be rejected (current: " + this.orderStatus + ")"
            );
        }
        this.orderStatus = OrderStatus.CANCELLED;
        this.rejectionReason = (reason != null && !reason.isBlank())
                ? reason.trim()
                : "Rejected by stall counter due to rush or unavailability";
        if (this.paymentStatus == PaymentStatus.SIMULATED_PAID || this.paymentStatus == PaymentStatus.PAID) {
            this.paymentStatus = PaymentStatus.REFUNDED;
        }
    }

    public void markCounterPaid() {
        if (this.paymentStatus == PaymentStatus.COUNTER_DUE) {
            this.paymentStatus = PaymentStatus.PAID;
        }
    }

    public void addItem(OrderItem item) {
        items.add(item);
        item.setOrder(this);
    }

    public void assignQueue(int queueNumber, int estimatedWaitMinutes) {
        this.queueNumber = queueNumber;
        this.estimatedWaitMinutes = estimatedWaitMinutes;
    }

    /**
     * Enforces valid forward lifecycle transitions:
     * PLACED -> ACCEPTED -> PREPARING -> READY -> COLLECTED
     * (Also allows PLACED -> PREPARING directly for busy counter workflows.)
     */
    public void transitionTo(OrderStatus next) {
        if (next == null) {
            throw new BusinessRuleException("Target order status is required");
        }
        if (this.orderStatus == next) {
            return;
        }

        Instant now = Instant.now();
        switch (this.orderStatus) {
            case PLACED -> {
                if (next == OrderStatus.ACCEPTED) {
                    this.orderStatus = OrderStatus.ACCEPTED;
                    this.acceptedAt = now;
                } else if (next == OrderStatus.PREPARING) {
                    this.orderStatus = OrderStatus.PREPARING;
                    this.acceptedAt = now;
                    this.preparingAt = now;
                } else if (next == OrderStatus.CANCELLED) {
                    this.orderStatus = OrderStatus.CANCELLED;
                } else {
                    throw invalidTransition(next);
                }
            }
            case ACCEPTED -> {
                if (next == OrderStatus.PREPARING) {
                    this.orderStatus = OrderStatus.PREPARING;
                    this.preparingAt = now;
                } else if (next == OrderStatus.CANCELLED) {
                    this.orderStatus = OrderStatus.CANCELLED;
                } else {
                    throw invalidTransition(next);
                }
            }
            case PREPARING -> {
                if (next == OrderStatus.READY) {
                    this.orderStatus = OrderStatus.READY;
                    this.readyAt = now;
                } else {
                    throw invalidTransition(next);
                }
            }
            case READY -> {
                if (next == OrderStatus.COLLECTED) {
                    this.orderStatus = OrderStatus.COLLECTED;
                    this.collectedAt = now;
                } else {
                    throw invalidTransition(next);
                }
            }
            case COLLECTED, CANCELLED -> throw invalidTransition(next);
        }
    }

    private BusinessRuleException invalidTransition(OrderStatus next) {
        return new BusinessRuleException(
                "Invalid order status transition from " + this.orderStatus + " to " + next
        );
    }

    public Long getId() {
        return id;
    }

    public String getOrderCode() {
        return orderCode;
    }

    public User getCustomer() {
        return customer;
    }

    public Stall getStall() {
        return stall;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public OrderStatus getOrderStatus() {
        return orderStatus;
    }

    public PaymentStatus getPaymentStatus() {
        return paymentStatus;
    }

    public PaymentMethod getPaymentMethod() {
        return paymentMethod != null ? paymentMethod : PaymentMethod.UPI_PREPAY;
    }

    public String getRejectionReason() {
        return rejectionReason;
    }

    public Integer getQueueNumber() {
        return queueNumber;
    }

    public Integer getEstimatedWaitMinutes() {
        return estimatedWaitMinutes;
    }

    public String getIdempotencyKey() {
        return idempotencyKey;
    }

    public String getNotes() {
        return notes;
    }

    public Instant getAcceptedAt() {
        return acceptedAt;
    }

    public Instant getPreparingAt() {
        return preparingAt;
    }

    public Instant getReadyAt() {
        return readyAt;
    }

    public Instant getCollectedAt() {
        return collectedAt;
    }

    public List<OrderItem> getItems() {
        return items;
    }
}
