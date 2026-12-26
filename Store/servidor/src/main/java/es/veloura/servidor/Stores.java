package es.veloura.servidor;

import com.zaxxer.hikari.HikariDataSource;
import jakarta.annotation.PreDestroy;
import java.util.Map;
import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.lookup.AbstractRoutingDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.web.context.request.*;

@Configuration
public class Stores {

    private HikariDataSource tetouan, martil;

    @Bean
    public DataSource dataSource(@Value("${spring.datasource.url}") String url) {
        tetouan = open(url);
        martil = open(url.replace("/.veloura/store;", "/.veloura/martil;"));
        new ResourceDatabasePopulator(new ClassPathResource("schema.sql")).execute(martil);
        var routing = new AbstractRoutingDataSource() {
            @Override
            protected Object determineCurrentLookupKey() {
                if (!(RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes web))
                    return null;
                String path = web.getRequest().getServletPath();
                if (path.startsWith("/api/auth") || path.equals("/api/admin/users")) return null;
                var session = web.getRequest().getSession(false);
                return session == null ? null : session.getAttribute("store");
            }
        };
        routing.setTargetDataSources(Map.<Object, Object>of("tetouan", tetouan, "martil", martil));
        routing.setDefaultTargetDataSource(tetouan);
        return routing;
    }

    private HikariDataSource open(String url) {
        var source = new HikariDataSource();
        source.setJdbcUrl(url);
        return source;
    }

    @PreDestroy
    void close() {
        tetouan.close();
        martil.close();
    }
}