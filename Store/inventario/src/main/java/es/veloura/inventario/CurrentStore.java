package es.veloura.inventario;

import org.springframework.web.context.request.*;

public final class CurrentStore {

    public static String name() {
        var request = RequestContextHolder.getRequestAttributes();
        Object store = request == null
                ? null
                : request.getAttribute("store", RequestAttributes.SCOPE_SESSION);
        return store == null ? "tetouan" : store.toString();
    }
}