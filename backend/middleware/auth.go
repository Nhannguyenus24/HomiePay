package middleware

import (
    "context"
    "net/http"
    "os"
    "strings"

    "github.com/golang-jwt/jwt/v4"
)

type ctxKey string

const ContextUserID ctxKey = "user_id"

func JWTAuth(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        auth := r.Header.Get("Authorization")
        if auth == "" {
            next.ServeHTTP(w, r)
            return
        }

        parts := strings.SplitN(auth, " ", 2)
        if len(parts) != 2 || strings.ToLower(parts[0]) != "bearer" {
            http.Error(w, "invalid auth header", http.StatusUnauthorized)
            return
        }

        tokenStr := parts[1]
        secret := os.Getenv("JWT_SECRET")
        if secret == "" {
            secret = "dev-secret"
        }

        token, err := jwt.Parse(tokenStr, func(t *jwt.Token) (interface{}, error) {
            return []byte(secret), nil
        })
        if err != nil || !token.Valid {
            http.Error(w, "invalid token", http.StatusUnauthorized)
            return
        }

        if claims, ok := token.Claims.(jwt.MapClaims); ok {
            if sub, ok := claims["sub"].(float64); ok {
                ctx := context.WithValue(r.Context(), ContextUserID, int64(sub))
                next.ServeHTTP(w, r.WithContext(ctx))
                return
            }
        }

        http.Error(w, "invalid token claims", http.StatusUnauthorized)
    })
}
