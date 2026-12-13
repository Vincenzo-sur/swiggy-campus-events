package com.foodcourt.stall;

import com.foodcourt.common.exception.ResourceNotFoundException;
import com.foodcourt.menu.MenuItem;
import com.foodcourt.menu.MenuItemRepository;
import com.foodcourt.queue.QueueEntryRepository;
import com.foodcourt.queue.QueueService;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StallService {

    private final StallRepository stallRepository;
    private final QueueEntryRepository queueEntryRepository;
    private final MenuItemRepository menuItemRepository;

    public StallService(
            StallRepository stallRepository,
            QueueEntryRepository queueEntryRepository,
            MenuItemRepository menuItemRepository
    ) {
        this.stallRepository = stallRepository;
        this.queueEntryRepository = queueEntryRepository;
        this.menuItemRepository = menuItemRepository;
    }

    @Transactional(readOnly = true)
    public List<StallDto> getAllStalls() {
        Map<Long, Integer> activeCounts = new HashMap<>();
        for (Object[] row : queueEntryRepository.countActiveByStall(QueueService.ACTIVE_QUEUE_STATUSES)) {
            Long stallId = (Long) row[0];
            Long count = (Long) row[1];
            activeCounts.put(stallId, count.intValue());
        }

        Map<Long, List<MenuItem>> itemsByStall = new HashMap<>();
        for (MenuItem item : menuItemRepository.findAllByOrderByIdAsc()) {
            itemsByStall.computeIfAbsent(item.getStall().getId(), k -> new ArrayList<>()).add(item);
        }

        return stallRepository.findAllByOrderByIdAsc()
                .stream()
                .map(stall -> toDto(
                        stall,
                        activeCounts.getOrDefault(stall.getId(), 0),
                        itemsByStall.getOrDefault(stall.getId(), List.of())
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public StallDto getStall(Long stallId) {
        Stall stall = stallRepository.findById(stallId)
                .orElseThrow(() -> new ResourceNotFoundException("Stall not found: " + stallId));
        int activeCount = (int) queueEntryRepository.countByStallIdAndStatusIn(
                stallId,
                QueueService.ACTIVE_QUEUE_STATUSES
        );
        List<MenuItem> items = menuItemRepository.findByStallIdOrderByCategoryAscIdAsc(stallId);
        return toDto(stall, activeCount, items);
    }

    @Transactional
    public StallDto updateStallStatus(Long stallId, StallStatus status) {
        Stall stall = stallRepository.findById(stallId)
                .orElseThrow(() -> new ResourceNotFoundException("Stall not found: " + stallId));
        stall.setStatus(status);
        int activeCount = (int) queueEntryRepository.countByStallIdAndStatusIn(
                stallId,
                QueueService.ACTIVE_QUEUE_STATUSES
        );
        List<MenuItem> items = menuItemRepository.findByStallIdOrderByCategoryAscIdAsc(stallId);
        return toDto(stall, activeCount, items);
    }

    @Transactional
    public StallDto updateStallCapacity(Long stallId, int maxCapacity) {
        Stall stall = stallRepository.findById(stallId)
                .orElseThrow(() -> new ResourceNotFoundException("Stall not found: " + stallId));
        stall.setMaxCapacity(maxCapacity);
        int activeCount = (int) queueEntryRepository.countByStallIdAndStatusIn(
                stallId,
                QueueService.ACTIVE_QUEUE_STATUSES
        );
        List<MenuItem> items = menuItemRepository.findByStallIdOrderByCategoryAscIdAsc(stallId);
        return toDto(stall, activeCount, items);
    }

    private StallDto toDto(Stall stall, int activeQueueCount, List<MenuItem> items) {
        int estimatedWait = stall.getStatus() == StallStatus.CLOSED || stall.getStatus() == StallStatus.PAUSED
                ? 0
                : stall.getAvgPrepMinutes() + (activeQueueCount * 3);

        BigDecimal startingPrice = items.stream()
                .filter(MenuItem::isAvailable)
                .map(MenuItem::getPrice)
                .min(BigDecimal::compareTo)
                .orElse(null);

        List<String> highlightItems = items.stream()
                .filter(MenuItem::isAvailable)
                .limit(2)
                .map(MenuItem::getName)
                .toList();

        boolean hasVegOptions = items.stream().anyMatch(i -> i.isAvailable() && i.isVeg());

        return new StallDto(
                stall.getId(),
                stall.getName(),
                stall.getDescription(),
                stall.getCategory(),
                stall.getStatus(),
                stall.getLocation(),
                stall.getEmoji(),
                stall.getAccentColor(),
                stall.getAvgPrepMinutes(),
                stall.getEffectiveMaxCapacity(),
                activeQueueCount,
                estimatedWait,
                startingPrice,
                highlightItems,
                hasVegOptions
        );
    }
}
