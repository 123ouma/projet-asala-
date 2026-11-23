package com.hotelreservation.config;

import io.swagger.v3.oas.models.*;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.*;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.security.*;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.web.config.PageableHandlerMethodArgumentResolverCustomizer;

@Configuration
public class ApiConfig {
  @Bean
  OpenAPI openAPI() {
    return new OpenAPI()
        .info(
            new Info()
                .title("Palais d’Ambre")
                .version("1.0.0")
                .description(
                    "Périodes [arrivée, départ). Dates ISO 8601. Montants décimaux. Pagination :"
                        + " page, size (maximum 100), sort=nom,asc."))
        .components(
            new Components()
                .addSecuritySchemes(
                    "bearerAuth",
                    new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP)
                        .scheme("bearer")
                        .bearerFormat("JWT")))
        .addSecurityItem(new SecurityRequirement().addList("bearerAuth"));
  }

  @Bean
  OpenApiCustomizer errorsDocumentation() {
    return api ->
        api.getPaths()
            .forEach(
                (path, item) ->
                    item.readOperations()
                        .forEach(
                            op -> {
                              if (path.equals("/api/auth/login"))
                                op.setSecurity(java.util.List.of());
                              for (String code :
                                  java.util.List.of("400", "401", "403", "404", "409", "500")) {
                                op.getResponses()
                                    .addApiResponse(
                                        code,
                                        new ApiResponse()
                                            .description(
                                                switch (code) {
                                                  case "400" -> "Données invalides";
                                                  case "401" -> "Authentification requise";
                                                  case "403" -> "Rôle non autorisé";
                                                  case "404" -> "Ressource introuvable";
                                                  case "409" ->
                                                      "Conflit métier ou réservation concurrente";
                                                  default -> "Erreur interne";
                                                })
                                            .content(
                                                new Content()
                                                    .addMediaType(
                                                        "application/json",
                                                        new MediaType()
                                                            .schema(
                                                                new ObjectSchema()
                                                                    .addProperty(
                                                                        "timestamp",
                                                                        new StringSchema()
                                                                            .format("date-time"))
                                                                    .addProperty(
                                                                        "status",
                                                                        new IntegerSchema())
                                                                    .addProperty(
                                                                        "error", new StringSchema())
                                                                    .addProperty(
                                                                        "message",
                                                                        new StringSchema())
                                                                    .addProperty(
                                                                        "path", new StringSchema()))
                                                            .example(
                                                                java.util.Map.of(
                                                                    "timestamp",
                                                                    "2026-11-15T12:00:00Z",
                                                                    "status",
                                                                    Integer.parseInt(code),
                                                                    "error",
                                                                    "Erreur",
                                                                    "message",
                                                                    "Consultez la description du"
                                                                        + " code HTTP.",
                                                                    "path",
                                                                    path)))));
                              }
                            }));
  }

  @Bean
  PageableHandlerMethodArgumentResolverCustomizer pageable() {
    return resolver -> {
      resolver.setMaxPageSize(100);
      resolver.setFallbackPageable(PageRequest.of(0, 20));
    };
  }
}
