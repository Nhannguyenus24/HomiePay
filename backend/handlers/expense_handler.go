package handlers

import (
	"database/sql"
	"encoding/csv"
	"encoding/json"
	"fmt"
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
	var paidByShare int64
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
		if split.UserID == expense.PaidByID {
			paidByShare = split.Amount
		}
	}

	// Verify total split matches expense amount
	if totalSplitAmount != expense.Amount {
		http.Error(w, "Total split amount does not match expense amount", http.StatusBadRequest)
		return
	}

	// Update user's total_lent
	lentAmount := expense.Amount - paidByShare
	_, err = tx.Exec(`UPDATE users SET total_lent = total_lent + ? WHERE id = ?`, lentAmount, expense.PaidByID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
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

func GetAnalytics(w http.ResponseWriter, r *http.Request) {
	groupIDStr := chi.URLParam(r, "groupId")
	groupID, _ := strconv.ParseInt(groupIDStr, 10, 64)

	// Spending by Category
	categoryRows, err := db.DB.Query(`
		SELECT category, SUM(amount) FROM expenses WHERE group_id = ? GROUP BY category`, groupID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer categoryRows.Close()

	byCategory := make(map[string]int64)
	for categoryRows.Next() {
		var cat string
		var amt int64
		if err := categoryRows.Scan(&cat, &amt); err != nil {
			continue
		}
		byCategory[cat] = amt
	}

	// Spending by Member (who spent it, not who paid)
	memberRows, err := db.DB.Query(`
		SELECT u.nickname, SUM(s.amount) 
		FROM splits s
		JOIN users u ON s.user_id = u.id
		JOIN expenses e ON s.expense_id = e.id
		WHERE e.group_id = ?
		GROUP BY u.id`, groupID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer memberRows.Close()

	byMember := make(map[string]int64)
	for memberRows.Next() {
		var nick string
		var amt int64
		if err := memberRows.Scan(&nick, &amt); err != nil {
			continue
		}
		byMember[nick] = amt
	}

	response := map[string]interface{}{
		"by_category": byCategory,
		"by_member":   byMember,
	}
	json.NewEncoder(w).Encode(response)
}

func ExportExpenses(w http.ResponseWriter, r *http.Request) {
	groupIDStr := chi.URLParam(r, "groupId")
	groupID, _ := strconv.ParseInt(groupIDStr, 10, 64)

	rows, err := db.DB.Query(`
		SELECT e.date, u.nickname, e.amount, e.description, e.category 
		FROM expenses e
		JOIN users u ON e.paid_by_id = u.id
		WHERE e.group_id = ?
		ORDER BY e.date DESC`, groupID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	w.Header().Set("Content-Type", "text/csv")
	w.Header().Set("Content-Disposition", "attachment;filename=expenses.csv")

	writer := csv.NewWriter(w)
	defer writer.Flush()

	// Header
	writer.Write([]string{"Date", "Paid By", "Amount", "Description", "Category"})

	for rows.Next() {
		var date, nick, desc, cat string
		var amt int64
		if err := rows.Scan(&date, &nick, &amt, &desc, &cat); err != nil {
			continue
		}
		writer.Write([]string{date, nick, fmt.Sprintf("%d", amt), desc, cat})
	}
}

func GetExpense(w http.ResponseWriter, r *http.Request) {
	expenseIDStr := chi.URLParam(r, "expenseId")
	expenseID, _ := strconv.ParseInt(expenseIDStr, 10, 64)

	var expense models.Expense
	err := db.DB.QueryRow(`
		SELECT id, group_id, paid_by_id, amount, description, category, date, split_method 
		FROM expenses WHERE id = ?`, expenseID).
		Scan(&expense.ID, &expense.GroupID, &expense.PaidByID, &expense.Amount, &expense.Description, &expense.Category, &expense.Date, &expense.SplitMethod)
	if err == sql.ErrNoRows {
		http.Error(w, "Expense not found", http.StatusNotFound)
		return
	} else if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	rows, err := db.DB.Query(`SELECT id, expense_id, user_id, amount, reason FROM splits WHERE expense_id = ?`, expenseID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	for rows.Next() {
		var split models.Split
		if err := rows.Scan(&split.ID, &split.ExpenseID, &split.UserID, &split.Amount, &split.Reason); err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		expense.Splits = append(expense.Splits, split)
	}

	json.NewEncoder(w).Encode(expense)
}

func UpdateExpense(w http.ResponseWriter, r *http.Request) {
	expenseIDStr := chi.URLParam(r, "expenseId")
	expenseID, _ := strconv.ParseInt(expenseIDStr, 10, 64)

	var req models.Expense
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	if req.Amount <= 0 {
		http.Error(w, "Amount must be greater than 0", http.StatusBadRequest)
		return
	}

	tx, err := db.DB.Begin()
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer tx.Rollback()

	// Revert old total_lent for the old paid_by_id
	var oldPaidByID int64
	var oldAmount int64
	var oldPaidByShare int64

	err = tx.QueryRow(`SELECT paid_by_id, amount FROM expenses WHERE id = ?`, expenseID).Scan(&oldPaidByID, &oldAmount)
	if err != nil {
		http.Error(w, "Expense not found", http.StatusNotFound)
		return
	}
	
	err = tx.QueryRow(`SELECT amount FROM splits WHERE expense_id = ? AND user_id = ?`, expenseID, oldPaidByID).Scan(&oldPaidByShare)
	if err != nil && err != sql.ErrNoRows {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	oldLentAmount := oldAmount - oldPaidByShare
	_, err = tx.Exec(`UPDATE users SET total_lent = total_lent - ? WHERE id = ?`, oldLentAmount, oldPaidByID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	// Update expense
	_, err = tx.Exec(`
		UPDATE expenses SET group_id = ?, paid_by_id = ?, amount = ?, description = ?, category = ?, split_method = ? 
		WHERE id = ?`,
		req.GroupID, req.PaidByID, req.Amount, req.Description, req.Category, req.SplitMethod, expenseID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	// Delete old splits
	_, err = tx.Exec(`DELETE FROM splits WHERE expense_id = ?`, expenseID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	// Insert new splits
	var totalSplitAmount int64
	var newPaidByShare int64
	for _, split := range req.Splits {
		_, err := tx.Exec(`
			INSERT INTO splits (expense_id, user_id, amount, reason) 
			VALUES (?, ?, ?, ?)`,
			expenseID, split.UserID, split.Amount, split.Reason)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		totalSplitAmount += split.Amount
		if split.UserID == req.PaidByID {
			newPaidByShare = split.Amount
		}
	}

	if totalSplitAmount != req.Amount {
		http.Error(w, "Total split amount does not match expense amount", http.StatusBadRequest)
		return
	}

	// Update new total_lent
	newLentAmount := req.Amount - newPaidByShare
	_, err = tx.Exec(`UPDATE users SET total_lent = total_lent + ? WHERE id = ?`, newLentAmount, req.PaidByID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	if err := tx.Commit(); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	req.ID = expenseID
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(req)
}

func DeleteExpense(w http.ResponseWriter, r *http.Request) {
	expenseIDStr := chi.URLParam(r, "expenseId")
	expenseID, _ := strconv.ParseInt(expenseIDStr, 10, 64)

	tx, err := db.DB.Begin()
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer tx.Rollback()

	// Revert old total_lent
	var oldPaidByID int64
	var oldAmount int64
	var oldPaidByShare int64

	err = tx.QueryRow(`SELECT paid_by_id, amount FROM expenses WHERE id = ?`, expenseID).Scan(&oldPaidByID, &oldAmount)
	if err == sql.ErrNoRows {
		http.Error(w, "Expense not found", http.StatusNotFound)
		return
	} else if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	
	err = tx.QueryRow(`SELECT amount FROM splits WHERE expense_id = ? AND user_id = ?`, expenseID, oldPaidByID).Scan(&oldPaidByShare)
	if err != nil && err != sql.ErrNoRows {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	oldLentAmount := oldAmount - oldPaidByShare
	_, err = tx.Exec(`UPDATE users SET total_lent = total_lent - ? WHERE id = ?`, oldLentAmount, oldPaidByID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	// Delete splits
	_, err = tx.Exec(`DELETE FROM splits WHERE expense_id = ?`, expenseID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	// Delete expense
	_, err = tx.Exec(`DELETE FROM expenses WHERE id = ?`, expenseID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	if err := tx.Commit(); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Expense deleted successfully"})
}
