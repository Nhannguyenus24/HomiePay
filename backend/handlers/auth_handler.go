package handlers

import (
    "encoding/json"
    "net/http"
    "os"
    "time"

    "github.com/golang-jwt/jwt/v4"
    "golang.org/x/crypto/bcrypt"
    "github.com/nhan-nguyen19/homiepay-backend/db"
    "github.com/nhan-nguyen19/homiepay-backend/models"
)

type authRequest struct {
    FullName    string `json:"full_name,omitempty"`
    Nickname    string `json:"nickname,omitempty"`
    PhoneNumber string `json:"phone_number,omitempty"`
    Email       string `json:"email,omitempty"`
    Password    string `json:"password"`
}

func Register(w http.ResponseWriter, r *http.Request) {
    var req authRequest
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        http.Error(w, err.Error(), http.StatusBadRequest)
        return
    }

    // Hash password
    hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
    if err != nil {
        http.Error(w, "failed to hash password", http.StatusInternalServerError)
        return
    }

    // Store empty phone/email as NULL: both columns are UNIQUE, and SQLite
    // treats NULLs as distinct, so multiple users may omit them.
    result, err := db.DB.Exec("INSERT INTO users (full_name, nickname, phone_number, email, password_hash) VALUES (?, ?, NULLIF(?, ''), NULLIF(?, ''), ?)",
        req.FullName, req.Nickname, req.PhoneNumber, req.Email, string(hash))
    if err != nil {
        http.Error(w, err.Error(), http.StatusInternalServerError)
        return
    }

    id, _ := result.LastInsertId()
    user := models.User{ID: id, FullName: req.FullName, Nickname: req.Nickname, PhoneNumber: req.PhoneNumber, Email: req.Email}
    w.WriteHeader(http.StatusCreated)
    json.NewEncoder(w).Encode(user)
}

func Login(w http.ResponseWriter, r *http.Request) {
    var req authRequest
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        http.Error(w, err.Error(), http.StatusBadRequest)
        return
    }

    var id int64
    var passwordHash string
    var fullName, nickname, phone, email string
    err := db.DB.QueryRow("SELECT id, full_name, nickname, COALESCE(phone_number, ''), COALESCE(email, ''), password_hash FROM users WHERE email = ?", req.Email).
        Scan(&id, &fullName, &nickname, &phone, &email, &passwordHash)
    if err != nil {
        http.Error(w, "invalid credentials", http.StatusUnauthorized)
        return
    }

    if err := bcrypt.CompareHashAndPassword([]byte(passwordHash), []byte(req.Password)); err != nil {
        http.Error(w, "invalid credentials", http.StatusUnauthorized)
        return
    }

    // Create JWT
    secret := os.Getenv("JWT_SECRET")
    if secret == "" {
        secret = "dev-secret"
    }

    claims := jwt.MapClaims{
        "sub": id,
        "exp": time.Now().Add(72 * time.Hour).Unix(),
    }
    token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
    ss, err := token.SignedString([]byte(secret))
    if err != nil {
        http.Error(w, "failed to create token", http.StatusInternalServerError)
        return
    }

    resp := map[string]interface{}{
        "token": ss,
        "user": map[string]interface{}{
            "id": id,
            "full_name": fullName,
            "nickname": nickname,
            "phone_number": phone,
            "email": email,
        },
    }
    json.NewEncoder(w).Encode(resp)
}
