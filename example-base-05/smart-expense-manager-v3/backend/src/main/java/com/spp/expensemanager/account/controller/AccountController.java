package com.spp.expensemanager.account.controller;

import java.net.URI;
import java.util.List;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.spp.expensemanager.account.dto.AccountRequest;
import com.spp.expensemanager.account.dto.AccountResponse;
import com.spp.expensemanager.account.service.AccountService;
import com.spp.expensemanager.auth.security.AppUserPrincipal;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/v1/accounts")
public class AccountController {

    private final AccountService accountService;

    public AccountController(AccountService accountService) {
        this.accountService = accountService;
    }

    @GetMapping
    public List<AccountResponse> findAll(
        @AuthenticationPrincipal AppUserPrincipal principal
    ) {
        return accountService.findAll(principal.getId());
    }

    @GetMapping("/{accountId}")
    public AccountResponse findById(
        @AuthenticationPrincipal AppUserPrincipal principal,
        @PathVariable UUID accountId
    ) {
        return accountService.findById(principal.getId(), accountId);
    }

    @PostMapping
    public ResponseEntity<AccountResponse> create(
        @AuthenticationPrincipal AppUserPrincipal principal,
        @Valid @RequestBody AccountRequest request
    ) {
        AccountResponse created = accountService.create(principal.getId(), request);
        return ResponseEntity.created(URI.create("/api/v1/accounts/" + created.id())).body(created);
    }

    @PutMapping("/{accountId}")
    public AccountResponse update(
        @AuthenticationPrincipal AppUserPrincipal principal,
        @PathVariable UUID accountId,
        @Valid @RequestBody AccountRequest request
    ) {
        return accountService.update(principal.getId(), accountId, request);
    }

    @DeleteMapping("/{accountId}")
    public ResponseEntity<Void> archive(
        @AuthenticationPrincipal AppUserPrincipal principal,
        @PathVariable UUID accountId
    ) {
        accountService.archive(principal.getId(), accountId);
        return ResponseEntity.noContent().build();
    }
}
