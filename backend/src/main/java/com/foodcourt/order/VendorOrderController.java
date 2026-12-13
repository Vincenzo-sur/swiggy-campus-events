package com.foodcourt.order;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/vendor")
public class VendorOrderController {

    private final OrderService orderService;

    public VendorOrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping("/stalls/{stallId}/orders")
    public List<OrderResponse> listStallOrders(@PathVariable Long stallId) {
        return orderService.getVendorOrders(stallId);
    }

    @PatchMapping("/orders/{orderId}/status")
    public OrderResponse updateOrderStatus(
            @PathVariable Long orderId,
            @Valid @RequestBody UpdateOrderStatusRequest request
    ) {
        return orderService.updateVendorOrderStatus(orderId, request.status());
    }

    @PatchMapping("/orders/{orderId}/reject")
    public OrderResponse rejectOrder(
            @PathVariable Long orderId,
            @Valid @RequestBody(required = false) RejectOrderRequest request
    ) {
        return orderService.rejectVendorOrder(orderId, request != null ? request.reason() : null);
    }
}
