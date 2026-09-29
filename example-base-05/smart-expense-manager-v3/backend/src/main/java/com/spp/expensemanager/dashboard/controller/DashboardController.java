package com.spp.expensemanager.dashboard.controller;

import java.time.LocalDate;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import com.spp.expensemanager.auth.security.AppUserPrincipal;
import com.spp.expensemanager.dashboard.dto.DashboardSummary;
import com.spp.expensemanager.dashboard.service.DashboardService;

@RestController
@RequestMapping("/v1/dashboard")
public class DashboardController {
    private final DashboardService service;
    public DashboardController(DashboardService service){this.service=service;}
    @GetMapping("/summary") public DashboardSummary summary(@AuthenticationPrincipal AppUserPrincipal user,
        @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate from,
        @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate to){return service.summary(user.getId(),from,to);}
}
