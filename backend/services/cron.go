package services

import (
	"database/sql"
	"log"

	"github.com/nhan-nguyen19/homiepay-backend/db"
	"github.com/robfig/cron/v3"
)

var CronEngine *cron.Cron

// StartCronScheduler initializes and starts the cron engine
func StartCronScheduler() {
	CronEngine = cron.New()
	CronEngine.Start()
	log.Println("[CRON] Scheduler started")

	ReloadAllReminders()
}

// StopCronScheduler stops the cron engine
func StopCronScheduler() {
	if CronEngine != nil {
		CronEngine.Stop()
		log.Println("[CRON] Scheduler stopped")
	}
}

// ReloadAllReminders fetches active reminder configs and schedules them
func ReloadAllReminders() {
	// Remove all existing jobs
	if CronEngine != nil {
		entries := CronEngine.Entries()
		for _, entry := range entries {
			CronEngine.Remove(entry.ID)
		}
	}

	rows, err := db.DB.Query("SELECT group_id, cron_schedule FROM reminder_configs WHERE is_active = 1")
	if err != nil {
		log.Printf("[CRON] Error loading reminder configs: %v\n", err)
		return
	}
	defer rows.Close()

	count := 0
	for rows.Next() {
		var groupID int64
		var schedule string
		if err := rows.Scan(&groupID, &schedule); err != nil {
			continue
		}

		// Closure to capture groupID
		func(gID int64) {
			_, err := CronEngine.AddFunc(schedule, func() {
				RunReminderTask(gID)
			})
			if err != nil {
				log.Printf("[CRON] Failed to schedule reminder for group %d: %v\n", gID, err)
			} else {
				count++
			}
		}(groupID)
	}

	log.Printf("[CRON] Loaded %d active reminders\n", count)
}

// RunReminderTask checks debts in a group and sends emails
func RunReminderTask(groupID int64) {
	log.Printf("[CRON] Running reminder task for group %d\n", groupID)

	// Fetch threshold
	var thresholdAmount int64
	var sendEmail bool
	var groupName string

	err := db.DB.QueryRow("SELECT threshold_amount, send_email FROM reminder_configs WHERE group_id = ?", groupID).
		Scan(&thresholdAmount, &sendEmail)
	if err != nil {
		return
	}

	db.DB.QueryRow("SELECT name FROM groups WHERE id = ?", groupID).Scan(&groupName)

	if !sendEmail {
		return
	}

	// Fetch all members with their net balance (total_lent - negative means they owe)
	// Actually, total_lent in users table represents (total paid - total share).
	// If total_lent < 0, they owe money.
	rows, err := db.DB.Query(`
		SELECT u.id, u.full_name, u.email, u.total_lent
		FROM users u
		JOIN group_members gm ON u.id = gm.user_id
		WHERE gm.group_id = ? AND u.total_lent < 0
	`, groupID)
	if err != nil {
		log.Printf("[CRON] Error fetching debtors for group %d: %v\n", groupID, err)
		return
	}

	// Drain the cursor before issuing the UPDATE/email work below: keeping it
	// open while writing would deadlock the single-connection SQLite pool.
	type debtor struct {
		userID    int64
		fullName  sql.NullString
		email     sql.NullString
		totalLent int64
	}
	debtors := []debtor{}
	for rows.Next() {
		var d debtor
		if err := rows.Scan(&d.userID, &d.fullName, &d.email, &d.totalLent); err != nil {
			continue
		}
		debtors = append(debtors, d)
	}
	rows.Close()

	for _, d := range debtors {
		debtAmount := -d.totalLent
		if debtAmount > thresholdAmount {
			// Increment reminders_sent
			db.DB.Exec("UPDATE users SET reminders_sent = reminders_sent + 1 WHERE id = ?", d.userID)

			// Send email if valid
			if d.email.Valid && d.email.String != "" {
				name := "Thành viên"
				if d.fullName.Valid && d.fullName.String != "" {
					name = d.fullName.String
				}
				SendReminderEmail(d.email.String, name, groupName, debtAmount)
			}
		}
	}
}
