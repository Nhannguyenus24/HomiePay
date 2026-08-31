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

func GetGlobalSettlement(w http.ResponseWriter, r *http.Request) {
	userIDStr := chi.URLParam(r, "id")
	userID, _ := strconv.ParseInt(userIDStr, 10, 64)

	// 1. Find all groups this user belongs to. Drain the cursor fully before
	// issuing any per-group queries: holding this cursor open while querying
	// inside the loop would deadlock the single-connection SQLite pool.
	groupRows, err := db.DB.Query(`SELECT group_id FROM group_members WHERE user_id = ?`, userID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	groupIDs := []int64{}
	for groupRows.Next() {
		var groupID int64
		groupRows.Scan(&groupID)
		groupIDs = append(groupIDs, groupID)
	}
	groupRows.Close()

	var totalOwe int64
	var totalOwed int64

	for _, groupID := range groupIDs {
		// For each group, calculate settlements
		// This is a bit heavy but ensures consistency

		// Get all members
		memberRows, _ := db.DB.Query(`SELECT u.id FROM users u JOIN group_members gm ON u.id = gm.user_id WHERE gm.group_id = ?`, groupID)
		members := []models.User{}
		for memberRows.Next() {
			var u models.User
			memberRows.Scan(&u.ID)
			members = append(members, u)
		}
		memberRows.Close()

		// Get all expenses for the group
		expenseRows, _ := db.DB.Query(`SELECT id, paid_by_id, amount FROM expenses WHERE group_id = ?`, groupID)
		expenses := []models.Expense{}
		expenseIndex := make(map[int64]int)
		for expenseRows.Next() {
			var e models.Expense
			expenseRows.Scan(&e.ID, &e.PaidByID, &e.Amount)
			expenseIndex[e.ID] = len(expenses)
			expenses = append(expenses, e)
		}
		expenseRows.Close()

		// Fetch all splits for the group in one query (avoids nested N+1)
		splitRows, _ := db.DB.Query(`
			SELECT s.expense_id, s.user_id, s.amount
			FROM splits s
			JOIN expenses e ON s.expense_id = e.id
			WHERE e.group_id = ?`, groupID)
		for splitRows.Next() {
			var s models.Split
			splitRows.Scan(&s.ExpenseID, &s.UserID, &s.Amount)
			if idx, ok := expenseIndex[s.ExpenseID]; ok {
				expenses[idx].Splits = append(expenses[idx].Splits, s)
			}
		}
		splitRows.Close()

		// Get payments for this group so settled debts are discounted
		paymentRows, _ := db.DB.Query(`SELECT id, group_id, from_user_id, to_user_id, amount, status FROM payments WHERE group_id = ?`, groupID)
		payments := []models.Payment{}
		for paymentRows.Next() {
			var p models.Payment
			paymentRows.Scan(&p.ID, &p.GroupID, &p.FromUserID, &p.ToUserID, &p.Amount, &p.Status)
			payments = append(payments, p)
		}
		paymentRows.Close()

		settlements := engine.SimplifyDebts(expenses, members, payments)

		// Filter for our user
		for _, s := range settlements {
			if s.FromUserID == userID {
				totalOwe += s.Amount
			}
			if s.ToUserID == userID {
				totalOwed += s.Amount
			}
		}
	}

	resp := struct {
		TotalOwe  int64 `json:"total_owe"`
		TotalOwed int64 `json:"total_owed"`
	}{
		TotalOwe:  totalOwe,
		TotalOwed: totalOwed,
	}

	json.NewEncoder(w).Encode(resp)
}
