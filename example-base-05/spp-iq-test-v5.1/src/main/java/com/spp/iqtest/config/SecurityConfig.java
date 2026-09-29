package com.spp.iqtest.config;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.jdbc.core.JdbcTemplate;
@Configuration
public class SecurityConfig {
 @Bean PasswordEncoder passwordEncoder(){return new BCryptPasswordEncoder(12);}
 @Bean SecurityFilterChain filterChain(HttpSecurity http, JdbcTemplate db)throws Exception{
  http.authorizeHttpRequests(a->a.requestMatchers("/login","/register","/forgot-password","/forgot-password/**","/css/**","/error").permitAll().requestMatchers("/admin/**").hasRole("ADMIN").anyRequest().authenticated())
   .formLogin(f->f.loginPage("/login").loginProcessingUrl("/login").defaultSuccessUrl("/dashboard",true).failureUrl("/login?error"))
   .logout(l->l.logoutUrl("/logout").addLogoutHandler((request,response,authentication)->{if(authentication!=null){try{Long id=db.queryForObject("select id from users where lower(email)=lower(?)",Long.class,authentication.getName());db.update("insert into security_audit_logs(actor_user_id,target_user_id,event_type,ip_address,user_agent,details) values(?,?,'LOGOUT',?,?,'{}'::jsonb)",id,id,request.getRemoteAddr(),request.getHeader("User-Agent"));}catch(Exception ignored){}}}).logoutSuccessUrl("/login?logout").invalidateHttpSession(true).deleteCookies("JSESSIONID"))
   .csrf(c->{});
  return http.build();
 }
}
