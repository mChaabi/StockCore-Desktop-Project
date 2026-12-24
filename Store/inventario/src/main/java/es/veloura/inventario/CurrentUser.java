package es.veloura.inventario;

import org.springframework.web.context.request.*;

public final class CurrentUser {

    public static String name() {
        var request = RequestContextHolder.getRequestAttributes();
        Object user = request == null
                ? null
                : request.getAttribute("user", RequestAttributes.SCOPE_SESSION);
        return user == null ? "system" : user.toString();
    }
}