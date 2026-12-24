package es.veloura.servidor;

import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

@RestControllerAdvice
public class Errors {

  @ExceptionHandler(IllegalArgumentException.class)
  @ResponseStatus(HttpStatus.BAD_REQUEST)
  public Map<String, String> invalid(IllegalArgumentException e) {
    return Map.of("message", e.getMessage());
  }

  @ExceptionHandler({
    MethodArgumentNotValidException.class,
    HttpMessageNotReadableException.class,
  })
  @ResponseStatus(HttpStatus.BAD_REQUEST)
  public Map<String, String> validation() {
    return Map.of(
      "message",
      "Revisa los campos obligatorios, cantidades y precios."
    );
  }

  @ExceptionHandler(DataIntegrityViolationException.class)
  @ResponseStatus(HttpStatus.CONFLICT)
  public Map<String, String> conflict() {
    return Map.of(
      "message",
      "Categoría, SKU o variante duplicados, o registro vinculado a otros datos."
    );
  }
}
