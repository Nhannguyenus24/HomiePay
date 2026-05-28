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

	// 1. Find all groups this user belongs to
	groupRows, err := db.DB.Query(`SELECT group_id FROM group_members WHERE user_id = ?`, userID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer groupRows.Close()

	var totalOwe int64
	var totalOwed int64

	for groupRows.Next() {
		var groupID int64
		groupRows.Scan(&groupID)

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

		// Get all expenses
		expenseRows, _ := db.DB.Query(`SELECT id, paid_by_id, amount FROM expenses WHERE group_id = ?`, groupID)
		expenses := []models.Expense{}
		for expenseRows.Next() {
			var e models.Expense
			expenseRows.Scan(&e.ID, &e.PaidByID, &e.Amount)

			splitRows, _ := db.DB.Query(`SELECT user_id, amount FROM splits WHERE expense_id = ?`, e.ID)
			for splitRows.Next() {
				var s models.Split
				splitRows.Scan(&s.UserID, &s.Amount)
				e.Splits = append(e.Splits, s)
			}
			splitRows.Close()
			expenses = append(expenses, e)
		}
		expenseRows.Close()

		settlements := engine.SimplifyDebts(expenses, members)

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
