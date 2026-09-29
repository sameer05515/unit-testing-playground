package com.spp.iqtest.service;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.userdetails.*;
import org.springframework.stereotype.Service;
@Service
public class DatabaseUserDetailsService implements UserDetailsService {
 private final JdbcTemplate jdbc;
 public DatabaseUserDetailsService(JdbcTemplate jdbc){this.jdbc=jdbc;}
 @Override public UserDetails loadUserByUsername(String email){
  var rows=jdbc.query("select id,email,password_hash,role,name from users where lower(email)=lower(?)",(rs,n)->new Object[]{rs.getLong("id"),rs.getString("email"),rs.getString("password_hash"),rs.getString("role"),rs.getString("name")},email);
  if(rows.isEmpty()) throw new UsernameNotFoundException("Account not found"); Object[] u=rows.get(0);
  return User.withUsername((String)u[1]).password((String)u[2]).roles(((String)u[3]).toUpperCase()).build();
 }
}
