package handlers

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/nhan-nguyen19/homiepay-backend/db"
	"github.com/nhan-nguyen19/homiepay-backend/models"
)

func createUserReq(t *testing.T, u models.User) *httptest.ResponseRecorder {
	t.Helper()
	body, _ := json.Marshal(u)
	req := httptest.NewRequest("POST", "/users", bytes.NewBuffer(body))
	req.Header.Set("Content-Type", "application/json")
	rr := httptest.NewRecorder()
	CreateUser(rr, req)
	return rr
}

// TestCreateUsersWithEmptyContact is the regression test for the bug where a
// blank phone_number/email was stored as '' and collided on the UNIQUE
// constraint, so the second such user failed. NULLIF stores blanks as NULL,
// which SQLite allows to repeat.
func TestCreateUsersWithEmptyContact(t *testing.T) {
	db.InitDB("file::memory:?cache=shared")
	db.DB.Exec("DELETE FROM users")

	for i, name := range []string{"Blank One", "Blank Two"} {
		u := models.User{FullName: name, Nickname: name} // PhoneNumber and Email left empty
		rr := createUserReq(t, u)
		if rr.Code != http.StatusCreated {
			t.Fatalf("user %d (%q) with empty contact: got status %d, body %q", i+1, name, rr.Code, rr.Body.String())
		}
	}

	var count int
	db.DB.QueryRow("SELECT COUNT(*) FROM users").Scan(&count)
	if count != 2 {
		t.Fatalf("expected 2 users created, got %d", count)
	}

	// Reads must not choke on the NULL values (COALESCE keeps them as "").
	rr := httptest.NewRecorder()
	GetUsers(rr, httptest.NewRequest("GET", "/users", nil))
	if rr.Code != http.StatusOK {
		t.Fatalf("GetUsers with NULL contact fields: got status %d, body %q", rr.Code, rr.Body.String())
	}
	var users []models.User
	if err := json.NewDecoder(rr.Body).Decode(&users); err != nil {
		t.Fatalf("decode users: %v", err)
	}
	if len(users) != 2 {
		t.Fatalf("expected 2 users from GetUsers, got %d", len(users))
	}
	for _, u := range users {
		if u.Email != "" || u.PhoneNumber != "" {
			t.Fatalf("expected empty (coalesced) contact fields, got email=%q phone=%q", u.Email, u.PhoneNumber)
		}
	}
}
