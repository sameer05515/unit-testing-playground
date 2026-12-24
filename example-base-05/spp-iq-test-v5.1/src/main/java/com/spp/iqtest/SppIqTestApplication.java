package com.spp.iqtest;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.session.jdbc.config.annotation.web.http.EnableJdbcHttpSession;
@SpringBootApplication
@EnableJdbcHttpSession
public class SppIqTestApplication { public static void main(String[] args){SpringApplication.run(SppIqTestApplication.class,args);} }
