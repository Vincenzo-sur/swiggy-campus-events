package com.foodcourt.menu;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.foodcourt.common.exception.ResourceNotFoundException;
import com.foodcourt.stall.StallRepository;
import java.util.Collections;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MenuService {

    private final MenuItemRepository menuItemRepository;
    private final StallRepository stallRepository;
    private final ObjectMapper objectMapper;

    public MenuService(
            MenuItemRepository menuItemRepository,
            StallRepository stallRepository,
            ObjectMapper objectMapper
    ) {
        this.menuItemRepository = menuItemRepository;
        this.stallRepository = stallRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<MenuItemDto> getMenuForStall(Long stallId) {
        if (!stallRepository.existsById(stallId)) {
            throw new ResourceNotFoundException("Stall not found: " + stallId);
        }
        return menuItemRepository.findByStallIdOrderByCategoryAscIdAsc(stallId)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public MenuItemDto updateAvailability(Long itemId, boolean available) {
        MenuItem item = menuItemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Menu item not found: " + itemId));
        item.setAvailable(available);
        return toDto(item);
    }

    public List<CustomizationGroupDto> parseCustomizationGroups(String json) {
        if (json == null || json.isBlank()) {
            return Collections.emptyList();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception ex) {
            return Collections.emptyList();
        }
    }

    private MenuItemDto toDto(MenuItem item) {
        return new MenuItemDto(
                item.getId(),
                item.getStall().getId(),
                item.getName(),
                item.getDescription(),
                item.getCategory(),
                item.getPrice(),
                item.isAvailable(),
                item.isVeg(),
                item.getPrepMinutes(),
                parseCustomizationGroups(item.getCustomizationOptionsJson())
        );
    }
}
