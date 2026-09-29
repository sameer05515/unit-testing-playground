package com.spp.expensemanager.transaction.controller;

import java.net.URI;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import com.spp.expensemanager.auth.security.AppUserPrincipal;
import com.spp.expensemanager.transaction.dto.TransactionRequest;
import com.spp.expensemanager.transaction.dto.TransactionResponse;
import com.spp.expensemanager.transaction.entity.TransactionType;
import com.spp.expensemanager.transaction.service.TransactionService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/v1/transactions")
public class TransactionController {
    private final TransactionService service;
    public TransactionController(TransactionService service){this.service=service;}
    @GetMapping public List<TransactionResponse> findAll(@AuthenticationPrincipal AppUserPrincipal user,
        @RequestParam(required=false) TransactionType type, @RequestParam(required=false) UUID accountId,
        @RequestParam(required=false) UUID categoryId, @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate from,
        @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate to) {
        return service.findAll(user.getId(),type,accountId,categoryId,from,to);
    }
    @PostMapping public ResponseEntity<TransactionResponse> create(@AuthenticationPrincipal AppUserPrincipal user,@Valid @RequestBody TransactionRequest request){
        TransactionResponse created=service.create(user.getId(),request); return ResponseEntity.created(URI.create("/api/v1/transactions/"+created.id())).body(created);
    }
    @PutMapping("/{id}") public TransactionResponse update(@AuthenticationPrincipal AppUserPrincipal user,@PathVariable UUID id,@Valid @RequestBody TransactionRequest request){return service.update(user.getId(),id,request);}
    @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@AuthenticationPrincipal AppUserPrincipal user,@PathVariable UUID id){service.delete(user.getId(),id);return ResponseEntity.noContent().build();}
}
