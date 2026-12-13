package com.foodcourt.menu;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MenuItemRepository extends JpaRepository<MenuItem, Long> {
    List<MenuItem> findByStallIdOrderByCategoryAscIdAsc(Long stallId);

    List<MenuItem> findAllByOrderByIdAsc();
}
