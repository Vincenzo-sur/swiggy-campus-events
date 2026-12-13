package com.foodcourt.queue;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface QueueEntryRepository extends JpaRepository<QueueEntry, Long> {

    long countByStallIdAndStatusIn(Long stallId, Collection<QueueEntryStatus> statuses);

    Optional<QueueEntry> findByOrderId(Long orderId);

    @Query("""
            SELECT q.stall.id, COUNT(q)
            FROM QueueEntry q
            WHERE q.status IN :statuses
            GROUP BY q.stall.id
            """)
    List<Object[]> countActiveByStall(@Param("statuses") Collection<QueueEntryStatus> statuses);
}
