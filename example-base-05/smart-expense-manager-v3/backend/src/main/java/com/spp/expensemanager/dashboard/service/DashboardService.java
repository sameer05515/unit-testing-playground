package com.spp.expensemanager.dashboard.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.spp.expensemanager.account.entity.Account;
import com.spp.expensemanager.account.repository.AccountRepository;
import com.spp.expensemanager.dashboard.dto.DashboardSummary;
import com.spp.expensemanager.transaction.entity.FinancialTransaction;
import com.spp.expensemanager.transaction.entity.TransactionType;
import com.spp.expensemanager.transaction.repository.FinancialTransactionRepository;

@Service
@Transactional(readOnly=true)
public class DashboardService {
    private static final BigDecimal ZERO=BigDecimal.ZERO;
    private final AccountRepository accounts;
    private final FinancialTransactionRepository transactions;
    public DashboardService(AccountRepository accounts, FinancialTransactionRepository transactions){this.accounts=accounts;this.transactions=transactions;}

    public DashboardSummary summary(UUID userId, LocalDate from, LocalDate to) {
        //LocalDate today=LocalDate.now();
        //LocalDate start=from==null?today.withDayOfMonth(1):from;
        LocalDate today = LocalDate.now();

LocalDate start = from == null
        ? today.withDayOfMonth(1)
        : from;

LocalDate end = to == null
        ? today
        : to;
        if(end.isBefore(start)) throw new IllegalArgumentException("End date must be on or after start date");
        List<Account> userAccounts=accounts.findAllByUser_IdAndArchivedFalseOrderByCreatedAtDesc(userId);
        List<FinancialTransaction> all=transactions.findAllByUser_IdOrderByTransactionDateDescCreatedAtDesc(userId);
        Map<UUID,BigDecimal> balances=new HashMap<>();
        for(Account account:userAccounts) balances.put(account.getId(),account.getOpeningBalance());
        for(FinancialTransaction tx:all){
            if("INR".equals(tx.getCurrency())) {
                UUID source=tx.getAccount().getId();
                if(balances.containsKey(source)) balances.compute(source,(k,v)->v.add(tx.getType()==TransactionType.INCOME?tx.getAmount():tx.getAmount().negate()));
                if(tx.getType()==TransactionType.TRANSFER && tx.getDestinationAccount()!=null && balances.containsKey(tx.getDestinationAccount().getId()))
                    balances.compute(tx.getDestinationAccount().getId(),(k,v)->v.add(tx.getAmount()));
            }
        }
        BigDecimal totalBalance=userAccounts.stream().filter(a->"INR".equals(a.getCurrency())).map(a->balances.getOrDefault(a.getId(),ZERO)).reduce(ZERO,BigDecimal::add);
        List<FinancialTransaction> period=all.stream().filter(t->!t.getTransactionDate().isBefore(start)&&!t.getTransactionDate().isAfter(end)&&"INR".equals(t.getCurrency())).toList();
        BigDecimal income=sum(period,TransactionType.INCOME), expense=sum(period,TransactionType.EXPENSE);
        Map<YearMonth,BigDecimal[]> monthly=new TreeMap<>();
        YearMonth first=from==null && to==null ? YearMonth.from(today).minusMonths(5) : YearMonth.from(start);
        YearMonth last=from==null && to==null ? YearMonth.from(today) : YearMonth.from(end);
        for(YearMonth m=first;!m.isAfter(last);m=m.plusMonths(1)) monthly.put(m,new BigDecimal[]{ZERO,ZERO});
        for(FinancialTransaction tx:all){
            YearMonth m=YearMonth.from(tx.getTransactionDate()); BigDecimal[] vals=monthly.get(m);
            if(vals!=null && "INR".equals(tx.getCurrency())) {
                if(tx.getType()==TransactionType.INCOME) vals[0]=vals[0].add(tx.getAmount());
                if(tx.getType()==TransactionType.EXPENSE) vals[1]=vals[1].add(tx.getAmount());
            }
        }
        List<DashboardSummary.MonthlySummary> trend=monthly.entrySet().stream().map(e->new DashboardSummary.MonthlySummary(e.getKey().toString(),e.getValue()[0],e.getValue()[1])).toList();
        Map<UUID,BigDecimal> categoryTotals=new HashMap<>();
        Map<UUID,String> categoryNames=new HashMap<>();
        for(FinancialTransaction tx:period){
            if(tx.getType()==TransactionType.EXPENSE && tx.getCategory()!=null){
                UUID categoryId=tx.getCategory().getId();
                categoryTotals.merge(categoryId,tx.getAmount(),BigDecimal::add);
                categoryNames.put(categoryId,tx.getCategory().getName());
            }
        }
        List<DashboardSummary.CategoryExpense> byCategory=categoryTotals.entrySet().stream().sorted(Map.Entry.<UUID,BigDecimal>comparingByValue().reversed())
            .map(e->new DashboardSummary.CategoryExpense(e.getKey(),categoryNames.get(e.getKey()),e.getValue())).toList();
        List<DashboardSummary.AccountBalance> accountBalances=userAccounts.stream().filter(a->"INR".equals(a.getCurrency()))
            .map(a->new DashboardSummary.AccountBalance(a.getId(),a.getName(),balances.getOrDefault(a.getId(),ZERO))).toList();
        return new DashboardSummary(start,end,"INR",totalBalance,income,expense,income.subtract(expense),period.size(),trend,byCategory,accountBalances);
    }
    private BigDecimal sum(List<FinancialTransaction> txs,TransactionType type){return txs.stream().filter(t->t.getType()==type).map(FinancialTransaction::getAmount).reduce(ZERO,BigDecimal::add);}
}
