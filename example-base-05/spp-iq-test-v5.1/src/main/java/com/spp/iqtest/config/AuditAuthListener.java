package com.spp.iqtest.config;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.event.*;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
@Component
public class AuditAuthListener {
 private final JdbcTemplate db; private final HttpServletRequest request;
 public AuditAuthListener(JdbcTemplate db,HttpServletRequest request){this.db=db;this.request=request;}
 private void log(String email,String event){try{Long id=db.query("select id from users where lower(email)=lower(?)",rs->rs.next()?rs.getLong(1):null,email);db.update("insert into security_audit_logs(actor_user_id,target_user_id,event_type,ip_address,user_agent,details) values(?,?,?,?,?,'{}'::jsonb)",id,id,event,request.getRemoteAddr(),request.getHeader("User-Agent"));}catch(Exception ignored){}}
 @EventListener public void success(AuthenticationSuccessEvent e){log(e.getAuthentication().getName(),"LOGIN_SUCCESS");}
 @EventListener public void failure(AbstractAuthenticationFailureEvent e){log(e.getAuthentication().getName(),"LOGIN_FAILED");}
}
