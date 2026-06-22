package handlers

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/go-chi/chi/v5"
	"github.com/nhan-nguyen19/homiepay-backend/db"
	"github.com/nhan-nguyen19/homiepay-backend/models"
)

func setupTestDB() {
	// Use an in-memory SQLite database for testing
	db.InitDB("file::memory:?cache=shared")

	// Clean up tables if they already exist (due to cache=shared)
	db.DB.Exec("DELETE FROM splits")
	db.DB.Exec("DELETE FROM expenses")
	db.DB.Exec("DELETE FROM group_members")
	db.DB.Exec("DELETE FROM groups")
	db.DB.Exec("DELETE FROM users")

	// Insert test data
	db.DB.Exec("INSERT INTO users (id, full_name, nickname, phone_number, email, total_lent) VALUES (1, 'User 1', 'u1', '123', 'u1@test.com', 0)")
	db.DB.Exec("INSERT INTO users (id, full_name, nickname, phone_number, email, total_lent) VALUES (2, 'User 2', 'u2', '456', 'u2@test.com', 0)")
	db.DB.Exec("INSERT INTO groups (id, name) VALUES (1, 'Test Group')")
	db.DB.Exec("INSERT INTO group_members (group_id, user_id) VALUES (1, 1), (1, 2)")
}

func TestExpenseLifecycle(t *testing.T) {
	setupTestDB()

	// 1. Create an Expense (User 1 pays 1000, split 500/500 with User 2)
	expense := models.Expense{
		GroupID:     1,
		PaidByID:    1,
		Amount:      1000,
		Description: "Lunch",
		Category:    "FOOD",
		SplitMethod: "EQUAL",
		Splits: []models.Split{
			{UserID: 1, Amount: 500, Reason: "Half"},
			{UserID: 2, Amount: 500, Reason: "Half"},
		},
	}
	body, _ := json.Marshal(expense)
	req := httptest.NewRequest("POST", "/groups/1/expenses", bytes.NewBuffer(body))
	req.Header.Set("Content-Type", "application/json")
	rr := httptest.NewRecorder()
	
	CreateExpense(rr, req)

	if status := rr.Code; status != http.StatusCreated {
		t.Errorf("CreateExpense handler returned wrong status code: got %v want %v", status, http.StatusCreated)
	}

	// Check total_lent of User 1 (should be 500, because they paid 1000, their share is 500)
	var totalLent int64
	db.DB.QueryRow("SELECT total_lent FROM users WHERE id = 1").Scan(&totalLent)
	if totalLent != 500 {
		t.Errorf("Expected User 1 total_lent to be 500, got %d", totalLent)
	}

	var createdExpense models.Expense
	json.NewDecoder(rr.Body).Decode(&createdExpense)
	expenseID := createdExpense.ID

	// 2. Update the Expense (Now User 2 pays 2000, split 1000/1000)
	updateExpense := models.Expense{
		GroupID:     1,
		PaidByID:    2,
		Amount:      2000,
		Description: "Fancy Lunch",
		Category:    "FOOD",
		SplitMethod: "EQUAL",
		Splits: []models.Split{
			{UserID: 1, Amount: 1000, Reason: "Half"},
			{UserID: 2, Amount: 1000, Reason: "Half"},
		},
	}
	body, _ = json.Marshal(updateExpense)
	req = httptest.NewRequest("PUT", "/groups/1/expenses/1", bytes.NewBuffer(body))
	// Add chi URL parameters
	rctx := chi.NewRouteContext()
	rctx.URLParams.Add("expenseId", "1")
	req = req.WithContext(context.WithValue(req.Context(), chi.RouteCtxKey, rctx))
	
	rr = httptest.NewRecorder()
	UpdateExpense(rr, req)

	if status := rr.Code; status != http.StatusOK {
		t.Errorf("UpdateExpense handler returned wrong status code: got %v want %v", status, http.StatusOK)
	}

	// Check total_lent of User 1 (should revert to 0)
	db.DB.QueryRow("SELECT total_lent FROM users WHERE id = 1").Scan(&totalLent)
	if totalLent != 0 {
		t.Errorf("Expected User 1 total_lent to be 0 after update, got %d", totalLent)
	}
	// Check total_lent of User 2 (should be 1000)
	db.DB.QueryRow("SELECT total_lent FROM users WHERE id = 2").Scan(&totalLent)
	if totalLent != 1000 {
		t.Errorf("Expected User 2 total_lent to be 1000 after update, got %d", totalLent)
	}

	// 3. Delete the Expense
	req = httptest.NewRequest("DELETE", "/groups/1/expenses/1", nil)
	req = req.WithContext(context.WithValue(req.Context(), chi.RouteCtxKey, rctx))
	rr = httptest.NewRecorder()
	DeleteExpense(rr, req)

	if status := rr.Code; status != http.StatusOK {
		t.Errorf("DeleteExpense handler returned wrong status code: got %v want %v", status, http.StatusOK)
	}

	// Check total_lent of User 2 (should revert to 0)
	db.DB.QueryRow("SELECT total_lent FROM users WHERE id = 2").Scan(&totalLent)
	if totalLent != 0 {
		t.Errorf("Expected User 2 total_lent to be 0 after delete, got %d", totalLent)
	}

	// Check that splits are deleted
	var count int
	db.DB.QueryRow("SELECT COUNT(*) FROM splits WHERE expense_id = ?", expenseID).Scan(&count)
	if count != 0 {
		t.Errorf("Expected 0 splits after delete, got %d", count)
	}
}
