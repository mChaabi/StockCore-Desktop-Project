package es.veloura.servidor;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class LocalOnly extends OncePerRequestFilter {

  protected void doFilterInternal(
    HttpServletRequest req,
    HttpServletResponse res,
    FilterChain chain
  ) throws ServletException, IOException {
    String host = req.getServerName();
    String origin = req.getHeader("Origin");
    if (
      !("localhost".equals(host) || "127.0.0.1".equals(host)) ||
      (origin != null &&
        !origin.equals("http://" + req.getHeader("Host")) &&
        !"http://127.0.0.1:5173".equals(origin)) ||
      "cross-site".equals(req.getHeader("Sec-Fetch-Site"))
    ) {
      res.sendError(403);
      return;
    }
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; img-src 'self' https: http: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'"
    );
    chain.doFilter(req, res);
  }
}
