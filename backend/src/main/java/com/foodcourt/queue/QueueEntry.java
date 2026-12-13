package com.foodcourt.queue;

import com.foodcourt.common.model.BaseEntity;
import com.foodcourt.order.Order;
import com.foodcourt.stall.Stall;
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
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(
        name = "queue_entries",
        indexes = {
                @Index(name = "idx_queue_stall_status", columnList = "stall_id, status, position"),
                @Index(name = "idx_queue_order", columnList = "order_id", unique = true)
        }
)
public class QueueEntry extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "stall_id", nullable = false, foreignKey = @ForeignKey(name = "fk_queue_stall"))
    private Stall stall;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false, unique = true, foreignKey = @ForeignKey(name = "fk_queue_order"))
    private Order order;

    @Column(name = "queue_number", nullable = false)
    private int queueNumber;

    @Column(nullable = false)
    private int position;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private QueueEntryStatus status;

    protected QueueEntry() {
    }

    public QueueEntry(Stall stall, Order order, int queueNumber, int position, QueueEntryStatus status) {
        this.stall = stall;
        this.order = order;
        this.queueNumber = queueNumber;
        this.position = position;
        this.status = status;
    }

    public Long getId() {
        return id;
    }

    public Stall getStall() {
        return stall;
    }

    public Order getOrder() {
        return order;
    }

    public int getQueueNumber() {
        return queueNumber;
    }

    public int getPosition() {
        return position;
    }

    public void setPosition(int position) {
        this.position = position;
    }

    public QueueEntryStatus getStatus() {
        return status;
    }

    public void setStatus(QueueEntryStatus status) {
        this.status = status;
    }
}
