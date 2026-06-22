package models

import "time"

type User struct {
	ID              int64     `json:"id"`
	FullName        string    `json:"full_name"`
	Nickname        string    `json:"nickname"`
	PhoneNumber     string    `json:"phone_number"`
	Email           string    `json:"email"`
	PasswordHash    string    `json:"-"`
	ReputationScore int       `json:"reputation_score"`
	TotalLent       int64     `json:"total_lent"`
	PaymentSpeed    float64   `json:"payment_speed"` // Average hours to settle
	RemindersSent   int       `json:"reminders_sent"`
	CreatedAt       time.Time `json:"created_at"`
}

type Group struct {
	ID        int64     `json:"id"`
	Name      string    `json:"name"`
	Members   []User    `json:"members,omitempty"`
	CreatedAt time.Time `json:"created_at"`
}

type Expense struct {
	ID          int64     `json:"id"`
	GroupID     int64     `json:"group_id"`
	PaidByID    int64     `json:"paid_by_id"`
	Amount      int64     `json:"amount"` // BigInt/Integer as per plan.md
	Description string    `json:"description"`
	Category    string    `json:"category"`
	Date        time.Time `json:"date"`
	SplitMethod string    `json:"split_method"`
	Splits      []Split   `json:"splits,omitempty"`
}

type Split struct {
	ID        int64  `json:"id"`
	ExpenseID int64  `json:"expense_id"`
	UserID    int64  `json:"user_id"`
	Amount    int64  `json:"amount"`
	Reason    string `json:"reason"`
}

type Payment struct {
	ID         int64     `json:"id"`
	GroupID    int64     `json:"group_id"`
	FromUserID int64     `json:"from_user_id"`
	ToUserID   int64     `json:"to_user_id"`
	Amount     int64     `json:"amount"`
	Status     string    `json:"status"` // PENDING, SETTLED, DISPUTED
	Attachment string    `json:"attachment,omitempty"`
	CreatedAt  time.Time `json:"created_at"`
}

type ReminderConfig struct {
	GroupID         int64  `json:"group_id"`
	IsActive        bool   `json:"is_active"`
	CronSchedule    string `json:"cron_schedule"`
	ThresholdAmount int64  `json:"threshold_amount"`
	SendEmail       bool   `json:"send_email"`
	SendZalo        bool   `json:"send_zalo"`
}
