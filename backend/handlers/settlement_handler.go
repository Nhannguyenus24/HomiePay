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
		SELECT u.id, u.full_name, u.nickname, COALESCE(u.phone_number, ''), COALESCE(u.email, ''), u.created_at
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

	// 2. Get all expenses for the group
	expenseRows, err := db.DB.Query(`
		SELECT id, paid_by_id, amount, split_method FROM expenses WHERE group_id = ?`, groupID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	expenses := []models.Expense{}
	expenseIndex := make(map[int64]int) // expense id -> index in expenses slice
	for expenseRows.Next() {
		var e models.Expense
		expenseRows.Scan(&e.ID, &e.PaidByID, &e.Amount, &e.SplitMethod)
		expenseIndex[e.ID] = len(expenses)
		expenses = append(expenses, e)
	}
	expenseRows.Close()

	// 2b. Fetch every split for the group's expenses in one query and attach
	// them in memory (avoids the previous N+1: one splits query per expense).
	splitRows, err := db.DB.Query(`
		SELECT s.expense_id, s.user_id, s.amount
		FROM splits s
		JOIN expenses e ON s.expense_id = e.id
		WHERE e.group_id = ?`, groupID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	for splitRows.Next() {
		var s models.Split
		splitRows.Scan(&s.ExpenseID, &s.UserID, &s.Amount)
		if idx, ok := expenseIndex[s.ExpenseID]; ok {
			expenses[idx].Splits = append(expenses[idx].Splits, s)
		}
	}
	splitRows.Close()

	// 3. Get existing payments for this group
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

	// 4. Run simplification engine, discounting already-settled payments
	settlements := engine.SimplifyDebts(expenses, members, payments)

	resp := struct {
		Suggested []engine.Settlement   `json:"suggested"`
		Payments  []models.Payment      `json:"payments"`
	}{
		Suggested: settlements,
		Payments:  payments,
	}

	json.NewEncoder(w).Encode(resp)
}
