package db

import (
	"database/sql"
	"log"

	_ "modernc.org/sqlite" // pure-Go SQLite driver (no CGO), registers as "sqlite"
)

var DB *sql.DB

func InitDB(dataSourceName string) {
	var err error
	DB, err = sql.Open("sqlite", dataSourceName)
	if err != nil {
		log.Fatal(err)
	}

	if err = DB.Ping(); err != nil {
		log.Fatal(err)
	}

	// SQLite runtime tuning. A single writer connection combined with WAL keeps
	// the file lightweight while eliminating "database is locked" errors under
	// concurrent requests, and a busy timeout adds a safety margin for retries.
	DB.SetMaxOpenConns(1)
	for _, pragma := range []string{
		"PRAGMA journal_mode=WAL;",
		"PRAGMA busy_timeout=5000;",
		"PRAGMA synchronous=NORMAL;",
	} {
		if _, err := DB.Exec(pragma); err != nil {
			log.Printf("warning: failed to apply %q: %v", pragma, err)
		}
	}

	createTables()
}

func createTables() {
	userTable := `
	CREATE TABLE IF NOT EXISTS users (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		full_name TEXT NOT NULL,
		nickname TEXT NOT NULL,
		phone_number TEXT UNIQUE,
		email TEXT UNIQUE,
		password_hash TEXT,
		reputation_score INTEGER DEFAULT 100,
		total_lent INTEGER DEFAULT 0,
		payment_speed REAL DEFAULT 0.0,
		reminders_sent INTEGER DEFAULT 0,
		created_at DATETIME DEFAULT CURRENT_TIMESTAMP
	);`

	groupTable := `
	CREATE TABLE IF NOT EXISTS groups (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		name TEXT NOT NULL,
		created_at DATETIME DEFAULT CURRENT_TIMESTAMP
	);`

	groupMembersTable := `
	CREATE TABLE IF NOT EXISTS group_members (
		group_id INTEGER,
		user_id INTEGER,
		PRIMARY KEY (group_id, user_id),
		FOREIGN KEY (group_id) REFERENCES groups(id),
		FOREIGN KEY (user_id) REFERENCES users(id)
	);`

	expenseTable := `
	CREATE TABLE IF NOT EXISTS expenses (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		group_id INTEGER,
		paid_by_id INTEGER,
		amount INTEGER NOT NULL, -- Stored in cents/smallest unit
		description TEXT,
		category TEXT,
		status TEXT DEFAULT 'CREATED', -- CREATED, PENDING_CREDITOR, SETTLED, DISPUTED
		attachment TEXT,
		date DATETIME DEFAULT CURRENT_TIMESTAMP,
		split_method TEXT, -- 'EQUAL' or 'CUSTOM'
		FOREIGN KEY (group_id) REFERENCES groups(id),
		FOREIGN KEY (paid_by_id) REFERENCES users(id)
	);`

	splitTable := `
	CREATE TABLE IF NOT EXISTS splits (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		expense_id INTEGER,
		user_id INTEGER,
		amount INTEGER NOT NULL,
		reason TEXT,
		FOREIGN KEY (expense_id) REFERENCES expenses(id),
		FOREIGN KEY (user_id) REFERENCES users(id)
	);`

	paymentTable := `
	CREATE TABLE IF NOT EXISTS payments (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		group_id INTEGER,
		from_user_id INTEGER,
		to_user_id INTEGER,
		amount INTEGER NOT NULL,
		status TEXT DEFAULT 'PENDING', -- PENDING, SETTLED, DISPUTED
		attachment TEXT,
		created_at DATETIME DEFAULT CURRENT_TIMESTAMP
	);`

	reminderConfigTable := `
	CREATE TABLE IF NOT EXISTS reminder_configs (
		group_id INTEGER PRIMARY KEY,
		is_active BOOLEAN DEFAULT 0,
		cron_schedule TEXT,
		threshold_amount INTEGER DEFAULT 0,
		send_email BOOLEAN DEFAULT 0,
		send_zalo BOOLEAN DEFAULT 0,
		FOREIGN KEY (group_id) REFERENCES groups(id)
	);`

	tables := []string{userTable, groupTable, groupMembersTable, expenseTable, splitTable, paymentTable, reminderConfigTable}

	for _, table := range tables {
		_, err := DB.Exec(table)
		if err != nil {
			log.Fatalf("Error creating table: %v", err)
		}
	}

	// Indexes on the foreign keys used by hot-path lookups (settlement,
	// analytics, reminders). Without these SQLite falls back to full table
	// scans on splits/expenses/payments as the data grows.
	indexes := []string{
		`CREATE INDEX IF NOT EXISTS idx_group_members_user ON group_members(user_id);`,
		`CREATE INDEX IF NOT EXISTS idx_expenses_group ON expenses(group_id);`,
		`CREATE INDEX IF NOT EXISTS idx_splits_expense ON splits(expense_id);`,
		`CREATE INDEX IF NOT EXISTS idx_splits_user ON splits(user_id);`,
		`CREATE INDEX IF NOT EXISTS idx_payments_group ON payments(group_id);`,
	}

	for _, index := range indexes {
		if _, err := DB.Exec(index); err != nil {
			log.Fatalf("Error creating index: %v", err)
		}
	}
}
