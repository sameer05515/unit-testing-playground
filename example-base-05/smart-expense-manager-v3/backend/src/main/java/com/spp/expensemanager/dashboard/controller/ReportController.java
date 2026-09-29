package com.spp.expensemanager.dashboard.controller;

import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import com.spp.expensemanager.auth.security.AppUserPrincipal;
import com.spp.expensemanager.dashboard.dto.DashboardSummary;
import com.spp.expensemanager.dashboard.service.DashboardService;

@RestController
@RequestMapping("/v1/reports")
public class ReportController {
    private final DashboardService service;
    public ReportController(DashboardService service){this.service=service;}
    @GetMapping("/summary") public DashboardSummary summary(@AuthenticationPrincipal AppUserPrincipal user,
        @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate from,
        @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate to){return service.summary(user.getId(),from,to);}
}
