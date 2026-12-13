package com.foodcourt.queue;

import com.foodcourt.order.Order;
import com.foodcourt.order.OrderStatus;
import com.foodcourt.stall.Stall;
import java.util.EnumSet;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class QueueService {

    public static final Set<QueueEntryStatus> ACTIVE_QUEUE_STATUSES =
            EnumSet.of(QueueEntryStatus.WAITING, QueueEntryStatus.IN_PREP);

    private final QueueEntryRepository queueEntryRepository;

    public QueueService(QueueEntryRepository queueEntryRepository) {
        this.queueEntryRepository = queueEntryRepository;
    }

    /**
     * Assigns a unique queue number and current queue position for a stall.
     * Caller must hold a pessimistic lock on the Stall row.
     */
    @Transactional
    public QueueEntry assignToQueue(Stall lockedStall, Order order, int orderPrepMinutes) {
        int activeCountBefore = (int) queueEntryRepository.countByStallIdAndStatusIn(
                lockedStall.getId(),
                ACTIVE_QUEUE_STATUSES
        );
        int queueNumber = lockedStall.allocateNextQueueNumber();
        int position = activeCountBefore + 1;

        // Rough stall-level wait estimate: base item prep + incremental queue load
        int estimatedWaitMinutes = Math.max(orderPrepMinutes, lockedStall.getAvgPrepMinutes())
                + (activeCountBefore * 3);

        order.assignQueue(queueNumber, estimatedWaitMinutes);

        QueueEntry entry = new QueueEntry(
                lockedStall,
                order,
                queueNumber,
                position,
                QueueEntryStatus.WAITING
        );
        return queueEntryRepository.save(entry);
    }

    @Transactional
    public void syncStatus(Long orderId, OrderStatus orderStatus) {
        queueEntryRepository.findByOrderId(orderId).ifPresent(entry -> {
            QueueEntryStatus mapped = switch (orderStatus) {
                case PLACED, ACCEPTED -> QueueEntryStatus.WAITING;
                case PREPARING -> QueueEntryStatus.IN_PREP;
                case READY -> QueueEntryStatus.READY;
                case COLLECTED, CANCELLED -> QueueEntryStatus.COMPLETED;
            };
            entry.setStatus(mapped);
        });
    }

    @Transactional(readOnly = true)
    public int getCurrentPositionAhead(Long stallId, Long orderId) {
        return queueEntryRepository.findByOrderId(orderId)
                .map(QueueEntry::getPosition)
                .orElse(0);
    }

    @Transactional(readOnly = true)
    public int getActiveCountForStall(Long stallId) {
        return (int) queueEntryRepository.countByStallIdAndStatusIn(stallId, ACTIVE_QUEUE_STATUSES);
    }
}
