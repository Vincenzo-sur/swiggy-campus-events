package com.foodcourt.qrticket;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/vendor/stalls/{stallId}/pickup")
public class PickupController {

    private final QrTicketService qrTicketService;

    public PickupController(QrTicketService qrTicketService) {
        this.qrTicketService = qrTicketService;
    }

    @PostMapping("/inspect")
    public PickupVerificationResponse inspect(
            @PathVariable Long stallId,
            @Valid @RequestBody VerifyPickupRequest request
    ) {
        return qrTicketService.inspectTicket(stallId, request.qrInput());
    }

    @PostMapping("/verify")
    public PickupVerificationResponse verifyAndCollect(
            @PathVariable Long stallId,
            @Valid @RequestBody VerifyPickupRequest request
    ) {
        return qrTicketService.verifyAndCollect(stallId, request.qrInput());
    }
}
