package engine

import (
	"testing"

	"github.com/nhan-nguyen19/homiepay-backend/models"
)

func members(ids ...int64) []models.User {
	out := make([]models.User, 0, len(ids))
	for _, id := range ids {
		out = append(out, models.User{ID: id})
	}
	return out
}

// netOwed returns the map of userID -> net amount the user still owes (positive)
// or is owed (negative) after applying the produced settlements. A correct
// simplification must leave every non-zero original balance fully covered.
func applied(settlements []Settlement) map[int64]int64 {
	net := make(map[int64]int64)
	for _, s := range settlements {
		net[s.FromUserID] += s.Amount // this user pays out
		net[s.ToUserID] -= s.Amount   // this user receives
	}
	return net
}

// TestCyclicDebtsCollapse verifies the A->B, B->C, C->A loop nets to zero
// and produces no transactions, per the plan's verification scenario.
func TestCyclicDebtsCollapse(t *testing.T) {
	// A pays 300 split equally among... no: build an explicit cycle.
	// Expense 1: A paid 300, B owes all 300  => A +300, B -300
	// Expense 2: B paid 300, C owes all 300  => B +300, C -300
	// Expense 3: C paid 300, A owes all 300  => C +300, A -300
	// Net balance of everyone is 0 => no settlements needed.
	expenses := []models.Expense{
		{PaidByID: 1, Amount: 300, Splits: []models.Split{{UserID: 2, Amount: 300}}},
		{PaidByID: 2, Amount: 300, Splits: []models.Split{{UserID: 3, Amount: 300}}},
		{PaidByID: 3, Amount: 300, Splits: []models.Split{{UserID: 1, Amount: 300}}},
	}

	settlements := SimplifyDebts(expenses, members(1, 2, 3), nil)
	if len(settlements) != 0 {
		t.Fatalf("expected 0 settlements for a fully cyclic debt, got %d: %+v", len(settlements), settlements)
	}
}

// TestChainSimplifies verifies A->B, B->C collapses to a single A->C transfer.
func TestChainSimplifies(t *testing.T) {
	// Expense 1: B paid 100, A owes all 100 => A owes B 100
	// Expense 2: C paid 100, B owes all 100 => B owes C 100
	// Simplified: A owes C 100, one transaction.
	expenses := []models.Expense{
		{PaidByID: 2, Amount: 100, Splits: []models.Split{{UserID: 1, Amount: 100}}},
		{PaidByID: 3, Amount: 100, Splits: []models.Split{{UserID: 2, Amount: 100}}},
	}

	settlements := SimplifyDebts(expenses, members(1, 2, 3), nil)
	if len(settlements) != 1 {
		t.Fatalf("expected 1 simplified transfer, got %d: %+v", len(settlements), settlements)
	}
	s := settlements[0]
	if s.FromUserID != 1 || s.ToUserID != 3 || s.Amount != 100 {
		t.Fatalf("expected transfer 1->3 of 100, got %+v", s)
	}
}

// TestSettledPaymentReducesDebt is the regression test for the fixed bug:
// once a payment is SETTLED, that debt must disappear from the suggestions.
func TestSettledPaymentReducesDebt(t *testing.T) {
	// A paid 1000, split 500/500 => B owes A 500.
	expenses := []models.Expense{
		{PaidByID: 1, Amount: 1000, Splits: []models.Split{
			{UserID: 1, Amount: 500},
			{UserID: 2, Amount: 500},
		}},
	}

	// Before payment: one suggestion, B -> A 500.
	before := SimplifyDebts(expenses, members(1, 2), nil)
	if len(before) != 1 || before[0].FromUserID != 2 || before[0].ToUserID != 1 || before[0].Amount != 500 {
		t.Fatalf("expected 2->1 of 500 before payment, got %+v", before)
	}

	// B settles the full 500 with A.
	payments := []models.Payment{
		{FromUserID: 2, ToUserID: 1, Amount: 500, Status: "SETTLED"},
	}
	after := SimplifyDebts(expenses, members(1, 2), payments)
	if len(after) != 0 {
		t.Fatalf("expected 0 suggestions after full settled payment, got %+v", after)
	}
}

// TestPendingPaymentDoesNotReduceDebt ensures only approved payments count.
func TestPendingPaymentDoesNotReduceDebt(t *testing.T) {
	expenses := []models.Expense{
		{PaidByID: 1, Amount: 1000, Splits: []models.Split{
			{UserID: 1, Amount: 500},
			{UserID: 2, Amount: 500},
		}},
	}
	payments := []models.Payment{
		{FromUserID: 2, ToUserID: 1, Amount: 500, Status: "PENDING"},
		{FromUserID: 2, ToUserID: 1, Amount: 500, Status: "DISPUTED"},
	}
	after := SimplifyDebts(expenses, members(1, 2), payments)
	if len(after) != 1 || after[0].Amount != 500 {
		t.Fatalf("pending/disputed payments must not reduce debt, got %+v", after)
	}
}

// TestPartialSettlementLeavesRemainder checks a partial payment leaves the rest.
func TestPartialSettlementLeavesRemainder(t *testing.T) {
	expenses := []models.Expense{
		{PaidByID: 1, Amount: 1000, Splits: []models.Split{
			{UserID: 1, Amount: 500},
			{UserID: 2, Amount: 500},
		}},
	}
	payments := []models.Payment{
		{FromUserID: 2, ToUserID: 1, Amount: 200, Status: "SETTLED"},
	}
	after := SimplifyDebts(expenses, members(1, 2), payments)
	net := applied(after)
	if net[2] != 300 || net[1] != -300 {
		t.Fatalf("expected remaining debt of 300 from 2->1, got settlements %+v (net %+v)", after, net)
	}
}
