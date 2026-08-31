package main

import (
	"log"
	"net/http"
	"os"

	"github.com/go-chi/chi/v5"
	chiMiddleware "github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
	"github.com/nhan-nguyen19/homiepay-backend/db"
	"github.com/nhan-nguyen19/homiepay-backend/handlers"
	"github.com/nhan-nguyen19/homiepay-backend/middleware"
	"github.com/nhan-nguyen19/homiepay-backend/services"
	"github.com/nhan-nguyen19/homiepay-backend/web"
)

func main() {
	// Initialize Database. DB_PATH lets deployments point at a persistent
	// volume (mount a directory, not just the .db file, so SQLite's WAL
	// sidecar files -wal/-shm survive restarts).
	dbPath := os.Getenv("DB_PATH")
	if dbPath == "" {
		dbPath = "./homiepay.db"
	}
	db.InitDB(dbPath)
	defer db.DB.Close()

	// Initialize Cron Scheduler
	services.StartCronScheduler()
	defer services.StopCronScheduler()

	r := chi.NewRouter()

	// Middleware
	r.Use(chiMiddleware.Logger)
	r.Use(chiMiddleware.Recoverer)

	// Basic CORS
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   []string{"https://*", "http://*"},
		AllowedMethods:   []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type", "X-CSRF-Token"},
		ExposedHeaders:   []string{"Link"},
		AllowCredentials: true,
		MaxAge:           300,
	}))

	// Lightweight health/readiness endpoint.
	r.Get("/healthz", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("ok"))
	})

	// API Group
	r.Route("/api", func(r chi.Router) {
		// Public auth routes under /api/auth
		r.Post("/auth/register", handlers.Register)
		r.Post("/auth/login", handlers.Login)

		// Protected routes group: requires JWT when provided
		r.Group(func(r chi.Router) {
			r.Use(middleware.JWTAuth)
			// Users
			r.Post("/users", handlers.CreateUser)
			r.Get("/users", handlers.GetUsers)
			r.Get("/users/{id}", handlers.GetUser)
			r.Put("/users/{id}", handlers.UpdateUser) // NEW
			r.Get("/users/{id}/settlement", handlers.GetGlobalSettlement)
		
			// Groups
			r.Post("/groups", handlers.CreateGroup)
			r.Get("/groups", handlers.GetGroups)
			r.Post("/groups/{groupId}/members", handlers.AddMemberToGroup)
			r.Post("/groups/{groupId}/virtual-members", handlers.AddVirtualMemberToGroup) // NEW
			r.Get("/groups/{groupId}/members", handlers.GetGroupMembers)
			r.Delete("/groups/{groupId}/members/{userId}", handlers.RemoveMemberFromGroup) // NEW
			
			r.Post("/groups/{groupId}/expenses", handlers.CreateExpense)
			r.Get("/groups/{groupId}/expenses", handlers.GetExpensesByGroup)
			r.Get("/groups/{groupId}/expenses/{expenseId}", handlers.GetExpense) // NEW
			r.Put("/groups/{groupId}/expenses/{expenseId}", handlers.UpdateExpense) // NEW
			r.Delete("/groups/{groupId}/expenses/{expenseId}", handlers.DeleteExpense) // NEW
			r.Get("/groups/{groupId}/expenses/export", handlers.ExportExpenses)
			
			r.Get("/groups/{groupId}/analytics", handlers.GetAnalytics)
			r.Get("/groups/{groupId}/settlement", handlers.GetSettlement)
			r.Get("/groups/{groupId}/rankings", handlers.GetRankings)

			// Reminders (NEW)
			r.Get("/groups/{groupId}/reminders/config", handlers.GetReminderConfig)
			r.Put("/groups/{groupId}/reminders/config", handlers.UpdateReminderConfig)
			r.Post("/groups/{groupId}/reminders/trigger", handlers.TriggerReminder)


			// Payments (two-way approval flows)
			r.Post("/groups/{groupId}/payments", handlers.CreatePayment)
			r.Get("/groups/{groupId}/payments", handlers.GetPaymentsByGroup)
			r.Post("/groups/{groupId}/payments/{paymentId}/approve", handlers.ApprovePayment)
			r.Post("/groups/{groupId}/payments/{paymentId}/dispute", handlers.DisputePayment)
		})
	})

	// Serve the embedded React SPA for everything that is not /api or /healthz.
	// chi matches the more specific routes above first, so this only catches
	// static assets and client-side routes.
	r.Handle("/*", web.Handler())

	log.Println("Server starting on :8080")
	log.Fatal(http.ListenAndServe(":8080", r))
}
