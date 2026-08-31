package engine

import (
	"sort"

	"github.com/nhan-nguyen19/homiepay-backend/models"
)

type Settlement struct {
	FromUserID int64  `json:"from_user_id"`
	ToUserID   int64  `json:"to_user_id"`
	Amount     int64  `json:"amount"`
}

type UserBalance struct {
	UserID  int64
	Balance int64
}

func SimplifyDebts(expenses []models.Expense, members []models.User, payments []models.Payment) []Settlement {
	balances := make(map[int64]int64)

	// Initialize balances for all members
	for _, member := range members {
		balances[member.ID] = 0
	}

	// Calculate net balance for each user
	// Balance = (Total Paid by User) - (Total Spent by User)
	for _, expense := range expenses {
		// Add to the person who paid
		balances[expense.PaidByID] += expense.Amount

		// Subtract from each person in the splits
		for _, split := range expense.Splits {
			balances[split.UserID] -= split.Amount
		}
	}

	// Apply already-settled payments so debts that have been paid off are
	// no longer suggested. A settled payment from F -> T means F has handed
	// real money to T: F's outstanding debt shrinks (balance += amount) and
	// T is owed that much less (balance -= amount). Pending/disputed payments
	// are intentionally ignored until they are approved.
	for _, payment := range payments {
		if payment.Status != "SETTLED" {
			continue
		}
		balances[payment.FromUserID] += payment.Amount
		balances[payment.ToUserID] -= payment.Amount
	}

	debtors := []UserBalance{}
	creditors := []UserBalance{}

	for userID, balance := range balances {
		if balance < 0 {
			debtors = append(debtors, UserBalance{UserID: userID, Balance: -balance})
		} else if balance > 0 {
			creditors = append(creditors, UserBalance{UserID: userID, Balance: balance})
		}
	}

	// Sort to prioritize large amounts (Greedy approach)
	sort.Slice(debtors, func(i, j int) bool {
		return debtors[i].Balance > debtors[j].Balance
	})
	sort.Slice(creditors, func(i, j int) bool {
		return creditors[i].Balance > creditors[j].Balance
	})

	settlements := []Settlement{}
	i, j := 0, 0

	for i < len(debtors) && j < len(creditors) {
		debtor := &debtors[i]
		creditor := &creditors[j]

		settleAmount := debtor.Balance
		if creditor.Balance < settleAmount {
			settleAmount = creditor.Balance
		}

		if settleAmount > 0 {
			settlements = append(settlements, Settlement{
				FromUserID: debtor.UserID,
				ToUserID:   creditor.UserID,
				Amount:     settleAmount,
			})
		}

		debtor.Balance -= settleAmount
		creditor.Balance -= settleAmount

		if debtor.Balance == 0 {
			i++
		}
		if creditor.Balance == 0 {
			j++
		}
	}

	return settlements
}
