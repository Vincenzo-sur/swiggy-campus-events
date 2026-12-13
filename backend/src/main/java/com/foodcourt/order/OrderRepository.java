package com.foodcourt.order;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderRepository extends JpaRepository<Order, Long> {

    @EntityGraph(attributePaths = {"stall", "customer", "items", "items.menuItem"})
    Optional<Order> findDetailedById(Long id);

    @EntityGraph(attributePaths = {"stall", "customer", "items", "items.menuItem"})
    Optional<Order> findDetailedByOrderCode(String orderCode);

    Optional<Order> findByIdempotencyKey(String idempotencyKey);

    @EntityGraph(attributePaths = {"stall", "customer", "items", "items.menuItem"})
    List<Order> findByStallIdOrderByCreatedAtDesc(Long stallId);

    @EntityGraph(attributePaths = {"stall", "customer", "items", "items.menuItem"})
    List<Order> findAllByOrderByCreatedAtDesc();
}
