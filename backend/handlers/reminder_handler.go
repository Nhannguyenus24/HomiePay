package handlers

import (
	"database/sql"
	"encoding/json"
	"log"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/nhan-nguyen19/homiepay-backend/db"
	"github.com/nhan-nguyen19/homiepay-backend/models"
	"github.com/nhan-nguyen19/homiepay-backend/services"
)

func GetReminderConfig(w http.ResponseWriter, r *http.Request) {
	groupIDStr := chi.URLParam(r, "groupId")
	groupID, _ := strconv.ParseInt(groupIDStr, 10, 64)

	var config models.ReminderConfig
	err := db.DB.QueryRow(`
		SELECT group_id, is_active, cron_schedule, threshold_amount, send_email, send_zalo 
		FROM reminder_configs WHERE group_id = ?`, groupID).
		Scan(&config.GroupID, &config.IsActive, &config.CronSchedule, &config.ThresholdAmount, &config.SendEmail, &config.SendZalo)

	if err == sql.ErrNoRows {
		// Return default config
		config = models.ReminderConfig{
			GroupID: groupID,
			IsActive: false,
			ThresholdAmount: 0,
			SendEmail: false,
			SendZalo: false,
		}
		json.NewEncoder(w).Encode(config)
		return
	} else if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	json.NewEncoder(w).Encode(config)
}

func UpdateReminderConfig(w http.ResponseWriter, r *http.Request) {
	groupIDStr := chi.URLParam(r, "groupId")
	groupID, _ := strconv.ParseInt(groupIDStr, 10, 64)

	var req models.ReminderConfig
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	req.GroupID = groupID

	// Upsert
	_, err := db.DB.Exec(`
		INSERT INTO reminder_configs (group_id, is_active, cron_schedule, threshold_amount, send_email, send_zalo) 
		VALUES (?, ?, ?, ?, ?, ?)
		ON CONFLICT(group_id) DO UPDATE SET 
			is_active=excluded.is_active, 
			cron_schedule=excluded.cron_schedule, 
			threshold_amount=excluded.threshold_amount, 
			send_email=excluded.send_email, 
			send_zalo=excluded.send_zalo
	`, req.GroupID, req.IsActive, req.CronSchedule, req.ThresholdAmount, req.SendEmail, req.SendZalo)

	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	// Reload cron schedule
	services.ReloadAllReminders()

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(req)
}

func TriggerReminder(w http.ResponseWriter, r *http.Request) {
	groupIDStr := chi.URLParam(r, "groupId")
	groupID, _ := strconv.ParseInt(groupIDStr, 10, 64)

	// Trigger reminder manually
	log.Printf("Triggering reminder manually for group %s", groupIDStr)
	go services.RunReminderTask(groupID)

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"message": "Reminders triggered successfully"})
}
