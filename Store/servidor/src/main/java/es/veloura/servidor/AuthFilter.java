package es.veloura.servidor;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class AuthFilter extends OncePerRequestFilter {

    @Override
    protected boolean shouldNotFilter(HttpServletRequest req) {
        return !req.getServletPath().startsWith("/api/admin/");
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest req,
            HttpServletResponse res,
            FilterChain chain
    ) throws ServletException, IOException {
        var session = req.getSession(false);
        if (session == null || session.getAttribute("user") == null) {
            res.setStatus(401);
            res.setContentType("application/json");
            res.getWriter().write("{\"message\":\"Please log in.\"}");
            return;
        }
        String path = req.getServletPath();
        Object role = session.getAttribute("role");
        boolean allowed = "OWNER".equals(role)
                || ("MANAGER".equals(role)
                && !path.equals("/api/admin/users") && !path.equals("/api/admin/backup"))
                || "GET".equals(req.getMethod())
                || path.equals("/api/admin/pos/sale")
                || path.matches("/api/admin/sales/\\d+/pay")
                || path.matches("/api/admin/sales/\\d+/collect")
                || path.equals("/api/admin/expenses");
        if (!allowed) {
            res.setStatus(403);
            res.setContentType("application/json");
            res.getWriter().write("{\"message\":\"Admin only.\"}");
            return;
        }
        chain.doFilter(req, res);
    }
}