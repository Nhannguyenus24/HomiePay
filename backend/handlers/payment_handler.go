package handlers

import (
    "encoding/json"
    "net/http"
    "strconv"
    "time"

    "github.com/go-chi/chi/v5"
    "github.com/nhan-nguyen19/homiepay-backend/db"
    "github.com/nhan-nguyen19/homiepay-backend/models"
)

func CreatePayment(w http.ResponseWriter, r *http.Request) {
    groupIDStr := chi.URLParam(r, "groupId")
    groupID, _ := strconv.ParseInt(groupIDStr, 10, 64)

    var p models.Payment
    if err := json.NewDecoder(r.Body).Decode(&p); err != nil {
        http.Error(w, err.Error(), http.StatusBadRequest)
        return
    }
    p.GroupID = groupID

    // Basic validation
    if p.Amount <= 0 || p.FromUserID == 0 || p.ToUserID == 0 {
        http.Error(w, "invalid payment payload", http.StatusBadRequest)
        return
    }

    res, err := db.DB.Exec(`INSERT INTO payments (group_id, from_user_id, to_user_id, amount, status, attachment) VALUES (?, ?, ?, ?, 'PENDING', ?)`,
        p.GroupID, p.FromUserID, p.ToUserID, p.Amount, p.Attachment)
    if err != nil {
        http.Error(w, err.Error(), http.StatusInternalServerError)
        return
    }

    id, _ := res.LastInsertId()
    p.ID = id
    w.WriteHeader(http.StatusCreated)
    json.NewEncoder(w).Encode(p)
}

func GetPaymentsByGroup(w http.ResponseWriter, r *http.Request) {
    groupIDStr := chi.URLParam(r, "groupId")
    groupID, _ := strconv.ParseInt(groupIDStr, 10, 64)

    rows, err := db.DB.Query(`SELECT id, group_id, from_user_id, to_user_id, amount, status, attachment, created_at FROM payments WHERE group_id = ? ORDER BY created_at DESC`, groupID)
    if err != nil {
        http.Error(w, err.Error(), http.StatusInternalServerError)
        return
    }
    defer rows.Close()

    payments := []models.Payment{}
    for rows.Next() {
        var p models.Payment
        if err := rows.Scan(&p.ID, &p.GroupID, &p.FromUserID, &p.ToUserID, &p.Amount, &p.Status, &p.Attachment, &p.CreatedAt); err != nil {
            http.Error(w, err.Error(), http.StatusInternalServerError)
            return
        }
        payments = append(payments, p)
    }

    json.NewEncoder(w).Encode(payments)
}

func ApprovePayment(w http.ResponseWriter, r *http.Request) {
	paymentIDStr := chi.URLParam(r, "paymentId")
	paymentID, _ := strconv.ParseInt(paymentIDStr, 10, 64)

	tx, err := db.DB.Begin()
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer tx.Rollback()

	// Get payment details
	var p models.Payment
	err = tx.QueryRow(`SELECT from_user_id, created_at FROM payments WHERE id = ?`, paymentID).Scan(&p.FromUserID, &p.CreatedAt)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	// Set status to SETTLED
	_, err = tx.Exec(`UPDATE payments SET status = 'SETTLED' WHERE id = ?`, paymentID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	// Calculate payment speed (in hours)
	importTime := p.CreatedAt
	duration := time.Since(importTime).Hours()

	// Update user's payment_speed and reputation_score
	// For simplicity, we'll just update the average. 
	// To be truly accurate we'd need count of payments, but we can approximate or just add a column for payment_count.
	// Let's just update reputation for now.
	_, err = tx.Exec(`UPDATE users SET reputation_score = reputation_score + 10, payment_speed = (payment_speed + ?) / 2.0 WHERE id = ?`, duration, p.FromUserID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	if err := tx.Commit(); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
	w.Write([]byte("Payment approved"))
}

func DisputePayment(w http.ResponseWriter, r *http.Request) {
    paymentIDStr := chi.URLParam(r, "paymentId")
    paymentID, _ := strconv.ParseInt(paymentIDStr, 10, 64)

    // Set status to DISPUTED
    _, err := db.DB.Exec(`UPDATE payments SET status = 'DISPUTED' WHERE id = ?`, paymentID)
    if err != nil {
        http.Error(w, err.Error(), http.StatusInternalServerError)
        return
    }

    w.WriteHeader(http.StatusOK)
    w.Write([]byte("Payment disputed"))
}
