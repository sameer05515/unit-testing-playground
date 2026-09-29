package com.spp.expensemanager.auth.controller;

import com.spp.expensemanager.auth.dto.AuthResponse;
import com.spp.expensemanager.auth.dto.LoginRequest;
import com.spp.expensemanager.auth.dto.RefreshRequest;
import com.spp.expensemanager.auth.dto.RegisterRequest;
import com.spp.expensemanager.auth.security.AppUserPrincipal;
import com.spp.expensemanager.auth.service.AuthService;

import jakarta.validation.Valid;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request.fullName(), request.email(), request.password());
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request.email(), request.password());
    }

    @PostMapping("/refresh")
    public AuthResponse refresh(@Valid @RequestBody RefreshRequest request) {
        return authService.refresh(request.refreshToken());
    }

    @PostMapping("/logout")
    public Map<String, String> logout(@RequestBody(required = false) RefreshRequest request) {
        authService.logout(request == null ? null : request.refreshToken());
        return Map.of("message", "Logged out successfully");
    }

    @GetMapping("/me")
    public AuthResponse.UserSummary me(@AuthenticationPrincipal AppUserPrincipal principal) {
        return new AuthResponse.UserSummary(principal.getId(), principal.getFullName(), principal.getUsername());
    }
}
