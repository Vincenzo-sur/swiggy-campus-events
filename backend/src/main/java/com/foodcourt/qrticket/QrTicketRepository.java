package com.foodcourt.qrticket;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QrTicketRepository extends JpaRepository<QrTicket, Long> {

    Optional<QrTicket> findByOrderId(Long orderId);

    List<QrTicket> findByOrderIdIn(Collection<Long> orderIds);

    @EntityGraph(attributePaths = {"order", "order.stall", "order.customer", "order.items", "order.items.menuItem"})
    Optional<QrTicket> findDetailedByUniqueToken(String uniqueToken);
}
