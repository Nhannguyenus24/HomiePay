package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/nhan-nguyen19/homiepay-backend/db"
	"github.com/nhan-nguyen19/homiepay-backend/engine"
	"github.com/nhan-nguyen19/homiepay-backend/models"
)

func GetSettlement(w http.ResponseWriter, r *http.Request) {
	groupIDStr := chi.URLParam(r, "groupId")
	groupID, _ := strconv.ParseInt(groupIDStr, 10, 64)

	// 1. Get all members of the group
	memberRows, err := db.DB.Query(`
		SELECT u.id, u.full_name, u.nickname, u.phone_number, u.email, u.created_at 
		FROM users u
		JOIN group_members gm ON u.id = gm.user_id
		WHERE gm.group_id = ?`, groupID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer memberRows.Close()

	members := []models.User{}
	for memberRows.Next() {
		var u models.User
		memberRows.Scan(&u.ID, &u.FullName, &u.Nickname, &u.PhoneNumber, &u.Email, &u.CreatedAt)
		members = append(members, u)
	}

	// 2. Get all expenses and their splits
	expenseRows, err := db.DB.Query(`
		SELECT id, paid_by_id, amount, split_method FROM expenses WHERE group_id = ?`, groupID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer expenseRows.Close()

	expenses := []models.Expense{}
	for expenseRows.Next() {
		var e models.Expense
		expenseRows.Scan(&e.ID, &e.PaidByID, &e.Amount, &e.SplitMethod)

		// Get splits for this expense
		splitRows, err := db.DB.Query(`SELECT user_id, amount FROM splits WHERE expense_id = ?`, e.ID)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		
		splits := []models.Split{}
		for splitRows.Next() {
			var s models.Split
			splitRows.Scan(&s.UserID, &s.Amount)
			splits = append(splits, s)
		}
		splitRows.Close()
		e.Splits = splits
		expenses = append(expenses, e)
	}

	// 3. Run simplification engine to produce suggested settlements
	settlements := engine.SimplifyDebts(expenses, members)

	// 4. Get existing payments for this group
	paymentRows, err := db.DB.Query(`SELECT id, group_id, from_user_id, to_user_id, amount, status, attachment, created_at FROM payments WHERE group_id = ? ORDER BY created_at DESC`, groupID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer paymentRows.Close()

	payments := []models.Payment{}
	for paymentRows.Next() {
		var p models.Payment
		if err := paymentRows.Scan(&p.ID, &p.GroupID, &p.FromUserID, &p.ToUserID, &p.Amount, &p.Status, &p.Attachment, &p.CreatedAt); err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		payments = append(payments, p)
	}

	resp := struct {
		Suggested []engine.Settlement   `json:"suggested"`
		Payments  []models.Payment      `json:"payments"`
	}{
		Suggested: settlements,
		Payments:  payments,
	}

	json.NewEncoder(w).Encode(resp)
}
