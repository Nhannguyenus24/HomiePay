package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/nhan-nguyen19/homiepay-backend/db"
	"github.com/nhan-nguyen19/homiepay-backend/models"
)

type RankingResponse struct {
	MostLent       *models.User  `json:"most_lent"`
	FastestSettler *models.User  `json:"fastest_settler"`
	MostReminded   *models.User  `json:"most_reminded"`
	AllRankings    []models.User `json:"all_rankings"`
}

func GetRankings(w http.ResponseWriter, r *http.Request) {
	groupIDStr := chi.URLParam(r, "groupId")
	groupID, _ := strconv.ParseInt(groupIDStr, 10, 64)

	// Fetch all members of the group
	rows, err := db.DB.Query(`
		SELECT u.id, u.full_name, u.nickname, COALESCE(u.phone_number, ''), COALESCE(u.email, ''), u.reputation_score, u.total_lent, u.payment_speed, u.reminders_sent, u.created_at
		FROM users u
		JOIN group_members gm ON u.id = gm.user_id
		WHERE gm.group_id = ?`, groupID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	users := []models.User{}
	for rows.Next() {
		var u models.User
		if err := rows.Scan(&u.ID, &u.FullName, &u.Nickname, &u.PhoneNumber, &u.Email, &u.ReputationScore, &u.TotalLent, &u.PaymentSpeed, &u.RemindersSent, &u.CreatedAt); err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		users = append(users, u)
	}

	var response RankingResponse
	response.AllRankings = users

	if len(users) > 0 {
		// Find Most Lent
		var mostLent *models.User
		for i := range users {
			if mostLent == nil || users[i].TotalLent > mostLent.TotalLent {
				mostLent = &users[i]
			}
		}
		response.MostLent = mostLent

		// Find Fastest Settler (lowest payment_speed > 0)
		var fastestSettler *models.User
		for i := range users {
			if users[i].PaymentSpeed > 0 {
				if fastestSettler == nil || users[i].PaymentSpeed < fastestSettler.PaymentSpeed {
					fastestSettler = &users[i]
				}
			}
		}
		response.FastestSettler = fastestSettler

		// Find Most Reminded
		var mostReminded *models.User
		for i := range users {
			if mostReminded == nil || users[i].RemindersSent > mostReminded.RemindersSent {
				mostReminded = &users[i]
			}
		}
		response.MostReminded = mostReminded
	}

	json.NewEncoder(w).Encode(response)
}
