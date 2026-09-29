package com.spp.expensemanager.transaction.service;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.spp.expensemanager.account.entity.Account;
import com.spp.expensemanager.account.repository.AccountRepository;
import com.spp.expensemanager.auth.repository.AppUserRepository;
import com.spp.expensemanager.category.entity.Category;
import com.spp.expensemanager.category.entity.CategoryType;
import com.spp.expensemanager.category.repository.CategoryRepository;
import com.spp.expensemanager.transaction.dto.TransactionRequest;
import com.spp.expensemanager.transaction.dto.TransactionResponse;
import com.spp.expensemanager.transaction.entity.FinancialTransaction;
import com.spp.expensemanager.transaction.entity.TransactionType;
import com.spp.expensemanager.transaction.repository.FinancialTransactionRepository;

@Service
@Transactional
public class TransactionService {
    private final FinancialTransactionRepository transactions;
    private final AccountRepository accounts;
    private final CategoryRepository categories;
    private final AppUserRepository users;
    public TransactionService(FinancialTransactionRepository transactions, AccountRepository accounts, CategoryRepository categories, AppUserRepository users) {
        this.transactions=transactions; this.accounts=accounts; this.categories=categories; this.users=users;
    }

    @Transactional(readOnly=true)
    public List<TransactionResponse> findAll(UUID userId, TransactionType type, UUID accountId, UUID categoryId, LocalDate from, LocalDate to) {
        Stream<FinancialTransaction> stream = transactions.findAllByUser_IdOrderByTransactionDateDescCreatedAtDesc(userId).stream();
        if (type != null) stream=stream.filter(t -> t.getType()==type);
        if (accountId != null) stream=stream.filter(t -> t.getAccount().getId().equals(accountId) || (t.getDestinationAccount()!=null && t.getDestinationAccount().getId().equals(accountId)));
        if (categoryId != null) stream=stream.filter(t -> t.getCategory()!=null && t.getCategory().getId().equals(categoryId));
        if (from != null) stream=stream.filter(t -> !t.getTransactionDate().isBefore(from));
        if (to != null) stream=stream.filter(t -> !t.getTransactionDate().isAfter(to));
        return stream.map(this::response).toList();
    }
    public TransactionResponse create(UUID userId, TransactionRequest request) {
        Account source=ownedAccount(userId, request.accountId());
        Account destination=resolveDestination(userId, request, source);
        Category category=resolveCategory(userId, request);
        var user=users.findById(userId).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,"User no longer exists"));
        FinancialTransaction tx=new FinancialTransaction(user,request.type(),request.amount(),source.getCurrency(),source,destination,category,
            request.transactionDate(),request.description().trim(),clean(request.notes()));
        return response(transactions.save(tx));
    }
    public TransactionResponse update(UUID userId, UUID id, TransactionRequest request) {
        FinancialTransaction tx=transactions.findByIdAndUser_Id(id,userId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,"Transaction not found"));
        Account source=ownedAccount(userId,request.accountId());
        Account destination=resolveDestination(userId,request,source);
        Category category=resolveCategory(userId,request);
        tx.update(request.type(),request.amount(),source.getCurrency(),source,destination,category,request.transactionDate(),request.description().trim(),clean(request.notes()));
        return response(transactions.save(tx));
    }
    public void delete(UUID userId, UUID id) {
        FinancialTransaction tx=transactions.findByIdAndUser_Id(id,userId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,"Transaction not found"));
        transactions.delete(tx);
    }
    private Account ownedAccount(UUID userId, UUID id) {
        return accounts.findByIdAndUser_IdAndArchivedFalse(id,userId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,"Account not found"));
    }
    private Account resolveDestination(UUID userId, TransactionRequest r, Account source) {
        if (r.type()!=TransactionType.TRANSFER) {
            if (r.destinationAccountId()!=null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Destination account is only valid for transfers");
            return null;
        }
        if (r.destinationAccountId()==null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Destination account is required for transfers");
        Account destination=ownedAccount(userId,r.destinationAccountId());
        if (source.getId().equals(destination.getId())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Source and destination accounts must be different");
        if (!source.getCurrency().equals(destination.getCurrency())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Transfers require accounts with the same currency");
        return destination;
    }
    private Category resolveCategory(UUID userId, TransactionRequest r) {
        if (r.type()==TransactionType.TRANSFER) {
            if (r.categoryId()!=null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Transfers cannot have a category");
            return null;
        }
        if (r.categoryId()==null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Category is required");
        Category category=categories.findByIdAndUser_IdAndArchivedFalse(r.categoryId(),userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,"Category not found"));
        CategoryType expected=r.type()==TransactionType.INCOME?CategoryType.INCOME:CategoryType.EXPENSE;
        if (category.getType()!=expected) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Category type must match transaction type");
        return category;
    }
    private String clean(String s){return s==null||s.isBlank()?null:s.trim();}
    private TransactionResponse response(FinancialTransaction t) {
        return new TransactionResponse(t.getId(),t.getType(),t.getAmount(),t.getCurrency(),t.getAccount().getId(),t.getAccount().getName(),
            t.getDestinationAccount()==null?null:t.getDestinationAccount().getId(),t.getDestinationAccount()==null?null:t.getDestinationAccount().getName(),
            t.getCategory()==null?null:t.getCategory().getId(),t.getCategory()==null?null:t.getCategory().getName(),t.getTransactionDate(),t.getDescription(),t.getNotes(),t.getCreatedAt());
    }
}
