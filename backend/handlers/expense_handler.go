package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/nhan-nguyen19/homiepay-backend/db"
	"github.com/nhan-nguyen19/homiepay-backend/models"
)

func CreateExpense(w http.ResponseWriter, r *http.Request) {
	var expense models.Expense
	if err := json.NewDecoder(r.Body).Decode(&expense); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	// Validation
	if expense.Amount <= 0 {
		http.Error(w, "Amount must be greater than 0", http.StatusBadRequest)
		return
	}

	tx, err := db.DB.Begin()
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer tx.Rollback()

	// Insert Expense
	result, err := tx.Exec(`
		INSERT INTO expenses (group_id, paid_by_id, amount, description, category, split_method) 
		VALUES (?, ?, ?, ?, ?, ?)`,
		expense.GroupID, expense.PaidByID, expense.Amount, expense.Description, expense.Category, expense.SplitMethod)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	expenseID, _ := result.LastInsertId()
	expense.ID = expenseID

	// Handle Splits
	var totalSplitAmount int64
	for i := range expense.Splits {
		expense.Splits[i].ExpenseID = expenseID
		split := expense.Splits[i]

		_, err := tx.Exec(`
			INSERT INTO splits (expense_id, user_id, amount, reason) 
			VALUES (?, ?, ?, ?)`,
			expenseID, split.UserID, split.Amount, split.Reason)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		totalSplitAmount += split.Amount
	}

	// Verify total split matches expense amount
	if totalSplitAmount != expense.Amount {
		http.Error(w, "Total split amount does not match expense amount", http.StatusBadRequest)
		return
	}

	if err := tx.Commit(); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(expense)
}

func GetExpensesByGroup(w http.ResponseWriter, r *http.Request) {
	groupIDStr := chi.URLParam(r, "groupId")
	groupID, _ := strconv.ParseInt(groupIDStr, 10, 64)

	rows, err := db.DB.Query(`
		SELECT id, group_id, paid_by_id, amount, description, category, date, split_method 
		FROM expenses WHERE group_id = ? ORDER BY date DESC`, groupID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	expenses := []models.Expense{}
	for rows.Next() {
		var e models.Expense
		if err := rows.Scan(&e.ID, &e.GroupID, &e.PaidByID, &e.Amount, &e.Description, &e.Category, &e.Date, &e.SplitMethod); err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		expenses = append(expenses, e)
	}

	json.NewEncoder(w).Encode(expenses)
}
