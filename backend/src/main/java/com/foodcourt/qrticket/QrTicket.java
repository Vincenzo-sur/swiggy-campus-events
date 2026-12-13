package com.foodcourt.qrticket;

import com.foodcourt.common.model.BaseEntity;
import com.foodcourt.order.Order;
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
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(
        name = "qr_tickets",
        indexes = {
                @Index(name = "idx_qr_tickets_token", columnList = "unique_token", unique = true),
                @Index(name = "idx_qr_tickets_order", columnList = "order_id", unique = true)
        }
)
public class QrTicket extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false, unique = true, foreignKey = @ForeignKey(name = "fk_qr_tickets_order"))
    private Order order;

    @Column(name = "unique_token", nullable = false, unique = true, length = 64)
    private String uniqueToken;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private QrTicketStatus status;

    @Column(name = "verified_at")
    private Instant verifiedAt;

    @Column(name = "verified_by", length = 120)
    private String verifiedBy;

    protected QrTicket() {
    }

    public QrTicket(Order order, String uniqueToken) {
        this.order = order;
        this.uniqueToken = uniqueToken;
        this.status = QrTicketStatus.ACTIVE;
    }

    public void markVerified(String verifiedBy) {
        this.status = QrTicketStatus.VERIFIED;
        this.verifiedAt = Instant.now();
        this.verifiedBy = verifiedBy;
    }

    public void invalidate() {
        if (this.status == QrTicketStatus.ACTIVE) {
            this.status = QrTicketStatus.INVALIDATED;
        }
    }

    public Long getId() {
        return id;
    }

    public Order getOrder() {
        return order;
    }

    public String getUniqueToken() {
        return uniqueToken;
    }

    public QrTicketStatus getStatus() {
        return status;
    }

    public Instant getVerifiedAt() {
        return verifiedAt;
    }

    public String getVerifiedBy() {
        return verifiedBy;
    }
}
