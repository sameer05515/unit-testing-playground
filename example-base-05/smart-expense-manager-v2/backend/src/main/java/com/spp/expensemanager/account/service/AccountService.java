package com.spp.expensemanager.account.service;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.spp.expensemanager.account.dto.AccountRequest;
import com.spp.expensemanager.account.dto.AccountResponse;
import com.spp.expensemanager.account.entity.Account;
import com.spp.expensemanager.account.repository.AccountRepository;
import com.spp.expensemanager.auth.repository.AppUserRepository;

@Service
@Transactional
public class AccountService {

    private final AccountRepository accountRepository;
    private final AppUserRepository userRepository;

    public AccountService(
        AccountRepository accountRepository,
        AppUserRepository userRepository
    ) {
        this.accountRepository = accountRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<AccountResponse> findAll(UUID userId) {
        return accountRepository.findAllByUser_IdAndArchivedFalseOrderByCreatedAtDesc(userId)
            .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public AccountResponse findById(UUID userId, UUID accountId) {
        return toResponse(getOwnedAccount(userId, accountId));
    }

    public AccountResponse create(UUID userId, AccountRequest request) {
        ensureNameAvailable(userId, request.name(), null);
        var user = userRepository.findById(userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User no longer exists"));

        Account account = new Account(
            user,
            request.name().trim(),
            request.accountType(),
            request.currency(),
            request.openingBalance(),
            normalizeNotes(request.notes())
        );
        return toResponse(accountRepository.save(account));
    }

    public AccountResponse update(UUID userId, UUID accountId, AccountRequest request) {
        Account account = getOwnedAccount(userId, accountId);
        ensureNameAvailable(userId, request.name(), accountId);
        account.update(
            request.name().trim(),
            request.accountType(),
            request.currency(),
            request.openingBalance(),
            normalizeNotes(request.notes())
        );
        return toResponse(accountRepository.save(account));
    }

    public void archive(UUID userId, UUID accountId) {
        Account account = getOwnedAccount(userId, accountId);
        account.archive();
        accountRepository.save(account);
    }

    private Account getOwnedAccount(UUID userId, UUID accountId) {
        return accountRepository.findByIdAndUser_IdAndArchivedFalse(accountId, userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
    }

    private void ensureNameAvailable(UUID userId, String name, UUID currentAccountId) {
        boolean duplicate = accountRepository.existsByUser_IdAndNameIgnoreCaseAndArchivedFalse(userId, name.trim())
            && (currentAccountId == null || accountRepository
                .findByIdAndUser_IdAndArchivedFalse(currentAccountId, userId)
                .map(existing -> !existing.getName().equalsIgnoreCase(name.trim()))
                .orElse(true));
        if (duplicate) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An active account with this name already exists");
        }
    }

    private String normalizeNotes(String notes) {
        return notes == null || notes.isBlank() ? null : notes.trim();
    }

    private AccountResponse toResponse(Account account) {
        return new AccountResponse(
            account.getId(),
            account.getName(),
            account.getAccountType(),
            account.getCurrency(),
            account.getOpeningBalance(),
            account.getNotes(),
            account.getCreatedAt(),
            account.getUpdatedAt()
        );
    }
}
