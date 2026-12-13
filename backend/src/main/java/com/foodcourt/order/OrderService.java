package com.foodcourt.order;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.foodcourt.common.exception.BusinessRuleException;
import com.foodcourt.common.exception.ResourceNotFoundException;
import com.foodcourt.menu.CustomizationGroupDto;
import com.foodcourt.menu.CustomizationOptionDto;
import com.foodcourt.menu.MenuItem;
import com.foodcourt.menu.MenuItemRepository;
import com.foodcourt.menu.MenuService;
import com.foodcourt.qrticket.QrTicket;
import com.foodcourt.qrticket.QrTicketRepository;
import com.foodcourt.qrticket.QrTicketService;
import com.foodcourt.queue.QueueService;
import com.foodcourt.stall.Stall;
import com.foodcourt.stall.StallRepository;
import com.foodcourt.stall.StallStatus;
import com.foodcourt.user.User;
import com.foodcourt.user.UserService;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {

    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final OrderRepository orderRepository;
    private final StallRepository stallRepository;
    private final MenuItemRepository menuItemRepository;
    private final MenuService menuService;
    private final UserService userService;
    private final QueueService queueService;
    private final QrTicketService qrTicketService;
    private final QrTicketRepository qrTicketRepository;
    private final OrderMapper orderMapper;
    private final ObjectMapper objectMapper;

    public OrderService(
            OrderRepository orderRepository,
            StallRepository stallRepository,
            MenuItemRepository menuItemRepository,
            MenuService menuService,
            UserService userService,
            QueueService queueService,
            QrTicketService qrTicketService,
            QrTicketRepository qrTicketRepository,
            OrderMapper orderMapper,
            ObjectMapper objectMapper
    ) {
        this.orderRepository = orderRepository;
        this.stallRepository = stallRepository;
        this.menuItemRepository = menuItemRepository;
        this.menuService = menuService;
        this.userService = userService;
        this.queueService = queueService;
        this.qrTicketService = qrTicketService;
        this.qrTicketRepository = qrTicketRepository;
        this.orderMapper = orderMapper;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public OrderResponse placeOrder(PlaceOrderRequest request) {
        String idempotencyKey = trimToNull(request.idempotencyKey());
        if (idempotencyKey != null) {
            var existing = orderRepository.findByIdempotencyKey(idempotencyKey);
            if (existing.isPresent()) {
                Order reloaded = orderRepository.findDetailedById(existing.get().getId())
                        .orElse(existing.get());
                return orderMapper.toResponse(reloaded);
            }
        }

        // Lock stall row so queue numbering across concurrent orders is strictly serialized
        Stall stall = stallRepository.findByIdForUpdate(request.stallId())
                .orElseThrow(() -> new ResourceNotFoundException("Stall not found: " + request.stallId()));

        if (stall.getStatus() == StallStatus.CLOSED) {
            throw new BusinessRuleException(stall.getName() + " is currently closed");
        }
        if (stall.getStatus() == StallStatus.PAUSED) {
            throw new BusinessRuleException(
                    stall.getName() + " has temporarily paused new orders due to rush"
            );
        }
        if (queueService.getActiveCountForStall(stall.getId()) >= stall.getEffectiveMaxCapacity()) {
            throw new BusinessRuleException(
                    stall.getName() + " has reached its active kitchen capacity ("
                            + stall.getEffectiveMaxCapacity() + " orders). Please try again shortly."
            );
        }

        User customer = userService.findOrCreateGuestCustomer(request.customerName(), request.customerPhone());

        List<OrderItem> resolvedItems = new ArrayList<>();
        BigDecimal totalAmount = BigDecimal.ZERO;
        int maxPrepMinutes = stall.getAvgPrepMinutes();

        for (OrderItemRequest itemReq : request.items()) {
            MenuItem menuItem = menuItemRepository.findById(itemReq.menuItemId())
                    .orElseThrow(() -> new ResourceNotFoundException("Menu item not found: " + itemReq.menuItemId()));

            if (!menuItem.getStall().getId().equals(stall.getId())) {
                throw new BusinessRuleException(
                        "Item '" + menuItem.getName() + "' does not belong to " + stall.getName()
                );
            }
            if (!menuItem.isAvailable()) {
                throw new BusinessRuleException("Item '" + menuItem.getName() + "' is currently sold out");
            }

            ResolvedCustomization customization = resolveCustomizations(menuItem, itemReq.customizations());
            BigDecimal unitPrice = menuItem.getPrice().add(customization.extraPrice());
            BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(itemReq.quantity()));
            totalAmount = totalAmount.add(lineTotal);
            maxPrepMinutes = Math.max(maxPrepMinutes, menuItem.getPrepMinutes());

            OrderItem orderItem = new OrderItem(
                    menuItem,
                    menuItem.getName(),
                    unitPrice,
                    itemReq.quantity(),
                    customization.canonicalJson(),
                    customization.summary(),
                    trimToNull(itemReq.dietaryNotes()),
                    lineTotal
            );
            resolvedItems.add(orderItem);
        }

        PaymentMethod paymentMethod = request.paymentMethod() != null
                ? request.paymentMethod()
                : PaymentMethod.UPI_PREPAY;
        PaymentStatus initialPaymentStatus = paymentMethod == PaymentMethod.COUNTER_FALLBACK
                ? PaymentStatus.COUNTER_DUE
                : PaymentStatus.SIMULATED_PAID;

        Order order = new Order(
                generateOrderCode(),
                customer,
                stall,
                totalAmount,
                initialPaymentStatus,
                paymentMethod,
                idempotencyKey,
                trimToNull(request.notes())
        );
        resolvedItems.forEach(order::addItem);

        Order saved = orderRepository.save(order);
        queueService.assignToQueue(stall, saved, maxPrepMinutes);
        QrTicket ticket = qrTicketService.issueTicket(saved);

        return orderMapper.toResponse(saved, ticket);
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrder(Long orderId) {
        Order order = orderRepository.findDetailedById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        return orderMapper.toResponse(order);
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrderByCode(String orderCode) {
        Order order = orderRepository.findDetailedByOrderCode(orderCode.trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderCode));
        return orderMapper.toResponse(order);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getVendorOrders(Long stallId) {
        if (!stallRepository.existsById(stallId)) {
            throw new ResourceNotFoundException("Stall not found: " + stallId);
        }
        List<Order> orders = orderRepository.findByStallIdOrderByCreatedAtDesc(stallId);
        Map<Long, QrTicket> ticketsByOrderId = qrTicketRepository
                .findByOrderIdIn(orders.stream().map(Order::getId).toList())
                .stream()
                .collect(Collectors.toMap(t -> t.getOrder().getId(), t -> t));

        return orders.stream()
                .map(order -> orderMapper.toResponse(order, ticketsByOrderId.get(order.getId())))
                .toList();
    }

    @Transactional
    public OrderResponse updateVendorOrderStatus(Long orderId, OrderStatus targetStatus) {
        Order order = orderRepository.findDetailedById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        order.transitionTo(targetStatus);
        queueService.syncStatus(order.getId(), order.getOrderStatus());
        qrTicketService.syncOrderStatus(order);
        return orderMapper.toResponse(order);
    }

    @Transactional
    public OrderResponse rejectVendorOrder(Long orderId, String reason) {
        Order order = orderRepository.findDetailedById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        order.reject(reason);
        queueService.syncStatus(order.getId(), order.getOrderStatus());
        qrTicketService.syncOrderStatus(order);
        return orderMapper.toResponse(order);
    }

    private ResolvedCustomization resolveCustomizations(
            MenuItem menuItem,
            Map<String, List<String>> requested
    ) {
        List<CustomizationGroupDto> groups = menuService.parseCustomizationGroups(
                menuItem.getCustomizationOptionsJson()
        );
        Map<String, List<String>> incoming = requested != null ? requested : Collections.emptyMap();

        // Use TreeMap + sorted option lists so identical selections always produce the exact same JSON
        Map<String, List<String>> canonical = new TreeMap<>();
        List<String> summaryParts = new ArrayList<>();
        BigDecimal extraPrice = BigDecimal.ZERO;

        for (CustomizationGroupDto group : groups) {
            List<String> chosen = incoming.getOrDefault(group.name(), Collections.emptyList())
                    .stream()
                    .filter(s -> s != null && !s.isBlank())
                    .map(String::trim)
                    .distinct()
                    .toList();

            if (group.required() && chosen.isEmpty()) {
                throw new BusinessRuleException(
                        "Selection required for '" + group.name() + "' on " + menuItem.getName()
                );
            }
            if (!group.multiSelect() && chosen.size() > 1) {
                throw new BusinessRuleException(
                        "Only one option allowed for '" + group.name() + "' on " + menuItem.getName()
                );
            }

            Map<String, CustomizationOptionDto> optionByLabel = group.options().stream()
                    .collect(Collectors.toMap(
                            CustomizationOptionDto::label,
                            o -> o,
                            (a, b) -> a,
                            LinkedHashMap::new
                    ));

            List<String> validatedLabels = new ArrayList<>();
            for (String label : chosen) {
                CustomizationOptionDto opt = optionByLabel.get(label);
                if (opt == null) {
                    throw new BusinessRuleException(
                            "Invalid customization '" + label + "' for " + menuItem.getName()
                    );
                }
                validatedLabels.add(opt.label());
                if (opt.priceDelta() != null) {
                    extraPrice = extraPrice.add(opt.priceDelta());
                }
            }

            if (!validatedLabels.isEmpty()) {
                Collections.sort(validatedLabels);
                canonical.put(group.name(), validatedLabels);
                summaryParts.add(group.name() + ": " + String.join(", ", validatedLabels));
            }
        }

        String json;
        try {
            json = objectMapper.writeValueAsString(canonical);
        } catch (JsonProcessingException ex) {
            json = "{}";
        }

        return new ResolvedCustomization(
                json,
                summaryParts.isEmpty() ? null : String.join(" | ", summaryParts),
                extraPrice
        );
    }

    private String generateOrderCode() {
        StringBuilder sb = new StringBuilder("FC-");
        for (int i = 0; i < 6; i++) {
            sb.append(CODE_CHARS.charAt(RANDOM.nextInt(CODE_CHARS.length())));
        }
        return sb.toString();
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private record ResolvedCustomization(
            String canonicalJson,
            String summary,
            BigDecimal extraPrice
    ) {
    }
}
