package com.foodcourt.qrticket;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.foodcourt.common.exception.BusinessRuleException;
import com.foodcourt.common.exception.ResourceNotFoundException;
import com.foodcourt.order.Order;
import com.foodcourt.order.OrderMapper;
import com.foodcourt.order.OrderResponse;
import com.foodcourt.order.OrderStatus;
import com.foodcourt.order.PaymentStatus;
import com.foodcourt.queue.QueueService;
import com.foodcourt.stall.Stall;
import com.foodcourt.stall.StallRepository;
import java.security.SecureRandom;
import java.util.Base64;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class QrTicketService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final QrTicketRepository qrTicketRepository;
    private final StallRepository stallRepository;
    private final QueueService queueService;
    private final OrderMapper orderMapper;
    private final ObjectMapper objectMapper;

    public QrTicketService(
            QrTicketRepository qrTicketRepository,
            StallRepository stallRepository,
            QueueService queueService,
            OrderMapper orderMapper,
            ObjectMapper objectMapper
    ) {
        this.qrTicketRepository = qrTicketRepository;
        this.stallRepository = stallRepository;
        this.queueService = queueService;
        this.orderMapper = orderMapper;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public QrTicket issueTicket(Order order) {
        return qrTicketRepository.findByOrderId(order.getId())
                .orElseGet(() -> {
                    String token = generateUniqueToken();
                    return qrTicketRepository.save(new QrTicket(order, token));
                });
    }

    @Transactional
    public void syncOrderStatus(Order order) {
        qrTicketRepository.findByOrderId(order.getId()).ifPresent(ticket -> {
            if (order.getOrderStatus() == OrderStatus.COLLECTED && ticket.getStatus() == QrTicketStatus.ACTIVE) {
                ticket.markVerified(order.getStall().getName() + " Counter");
            } else if (order.getOrderStatus() == OrderStatus.CANCELLED) {
                ticket.invalidate();
            }
        });
    }

    /**
     * Read-only validation check so the vendor UI can preview ticket validity before handing over food.
     */
    @Transactional(readOnly = true)
    public PickupVerificationResponse inspectTicket(Long stallId, String qrInput) {
        Stall stall = stallRepository.findById(stallId)
                .orElseThrow(() -> new ResourceNotFoundException("Stall not found: " + stallId));

        ParsedQr parsed = parseQrInput(qrInput);
        QrTicket ticket = qrTicketRepository.findDetailedByUniqueToken(parsed.token())
                .orElseThrow(() -> new BusinessRuleException("Invalid QR ticket: unrecognized ticket token"));

        ValidationOutcome outcome = validateTicketState(stall, parsed, ticket);
        OrderResponse orderResp = orderMapper.toResponse(ticket.getOrder(), ticket);

        return new PickupVerificationResponse(
                outcome.valid(),
                outcome.code(),
                outcome.message(),
                orderResp
        );
    }

    /**
     * Atomically validates the QR ticket against the order's current state and marks the order COLLECTED.
     */
    @Transactional
    public PickupVerificationResponse verifyAndCollect(Long stallId, String qrInput) {
        Stall stall = stallRepository.findById(stallId)
                .orElseThrow(() -> new ResourceNotFoundException("Stall not found: " + stallId));

        ParsedQr parsed = parseQrInput(qrInput);
        QrTicket ticket = qrTicketRepository.findDetailedByUniqueToken(parsed.token())
                .orElseThrow(() -> new BusinessRuleException("Invalid QR ticket: unrecognized ticket token"));

        ValidationOutcome outcome = validateTicketState(stall, parsed, ticket);
        if (!outcome.valid()) {
            throw new BusinessRuleException(outcome.message());
        }

        Order order = ticket.getOrder();
        boolean wasCounterDue = order.getPaymentStatus() == PaymentStatus.COUNTER_DUE;
        if (wasCounterDue) {
            order.markCounterPaid();
        }
        order.transitionTo(OrderStatus.COLLECTED);
        queueService.syncStatus(order.getId(), OrderStatus.COLLECTED);
        ticket.markVerified(stall.getName() + " Counter");

        OrderResponse orderResp = orderMapper.toResponse(order, ticket);
        String msg = wasCounterDue
                ? "Counter payment collected & Queue #" + order.getQueueNumber() + " (" + order.getOrderCode() + ") marked as COLLECTED."
                : "Verified! Queue #" + order.getQueueNumber() + " (" + order.getOrderCode() + ") marked as COLLECTED.";
        return new PickupVerificationResponse(
                true,
                "VERIFIED",
                msg,
                orderResp
        );
    }

    private ValidationOutcome validateTicketState(Stall stall, ParsedQr parsed, QrTicket ticket) {
        Order order = ticket.getOrder();

        if (parsed.orderCode() != null && !parsed.orderCode().equalsIgnoreCase(order.getOrderCode())) {
            return new ValidationOutcome(false, "CODE_MISMATCH", "QR ticket token does not match order code.");
        }

        if (!order.getStall().getId().equals(stall.getId())) {
            return new ValidationOutcome(
                    false,
                    "WRONG_STALL",
                    "Ticket belongs to " + order.getStall().getName() + ", not " + stall.getName() + "."
            );
        }

        if (ticket.getStatus() == QrTicketStatus.VERIFIED || order.getOrderStatus() == OrderStatus.COLLECTED) {
            return new ValidationOutcome(
                    false,
                    "ALREADY_COLLECTED",
                    "Ticket already redeemed — order #" + order.getQueueNumber() + " was already collected."
            );
        }

        if (ticket.getStatus() == QrTicketStatus.EXPIRED || ticket.getStatus() == QrTicketStatus.INVALIDATED) {
            return new ValidationOutcome(
                    false,
                    "TICKET_INACTIVE",
                    "QR ticket is " + ticket.getStatus().name().toLowerCase() + " and cannot be used."
            );
        }

        if (order.getPaymentStatus() != PaymentStatus.SIMULATED_PAID
                && order.getPaymentStatus() != PaymentStatus.PAID
                && order.getPaymentStatus() != PaymentStatus.COUNTER_DUE) {
            return new ValidationOutcome(
                    false,
                    "UNPAID",
                    "Order payment is incomplete (" + order.getPaymentStatus() + ")."
            );
        }

        if (order.getOrderStatus() != OrderStatus.READY) {
            return new ValidationOutcome(
                    false,
                    "NOT_READY",
                    "Order #" + order.getQueueNumber() + " is currently " + order.getOrderStatus() + " — mark it READY before pickup."
            );
        }

        if (order.getPaymentStatus() == PaymentStatus.COUNTER_DUE) {
            return new ValidationOutcome(
                    true,
                    "VALID_COUNTER_DUE",
                    "Valid ticket — Collect ₹" + order.getTotalAmount() + " at counter before handing over."
            );
        }

        return new ValidationOutcome(
                true,
                "VALID_READY",
                "Valid ticket for Queue #" + order.getQueueNumber() + " (" + order.getCustomer().getName() + ")."
        );
    }

    private ParsedQr parseQrInput(String rawInput) {
        if (rawInput == null || rawInput.isBlank()) {
            throw new BusinessRuleException("QR payload or token cannot be empty");
        }
        String trimmed = rawInput.trim();

        // Format 1: SWIGGYEVENTS:v1:<orderCode>:<token> (also accepts legacy CAMPUSBITE:v1:)
        if (trimmed.startsWith("SWIGGYEVENTS:v1:") || trimmed.startsWith("CAMPUSBITE:v1:")) {
            String[] parts = trimmed.split(":", 4);
            if (parts.length == 4 && !parts[3].isBlank()) {
                return new ParsedQr(parts[2].trim(), parts[3].trim());
            }
            throw new BusinessRuleException("Malformed SwiggyEvents QR payload");
        }

        // Format 2: JSON payload {"orderCode":"...","token":"..."}
        if (trimmed.startsWith("{")) {
            try {
                JsonNode node = objectMapper.readTree(trimmed);
                String token = node.path("token").asText("");
                String orderCode = node.hasNonNull("orderCode") ? node.get("orderCode").asText() : null;
                if (!token.isBlank()) {
                    return new ParsedQr(orderCode, token.trim());
                }
            } catch (Exception ignored) {
                throw new BusinessRuleException("Malformed JSON QR payload");
            }
        }

        // Format 3: Raw unique token (FCQR-...)
        return new ParsedQr(null, trimmed);
    }

    private String generateUniqueToken() {
        byte[] bytes = new byte[15];
        RANDOM.nextBytes(bytes);
        return "FCQR-" + Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private record ParsedQr(String orderCode, String token) {
    }

    private record ValidationOutcome(boolean valid, String code, String message) {
    }
}
