package com.spp.expensemanager.common;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1")
public class ApiInfoController {

    @GetMapping("/info")
    public Map<String, String> info() {
        return Map.of(
            "application", "smart-expense-manager",
            "status", "running",
            "version", "0.1.0"
        );
    }
}
