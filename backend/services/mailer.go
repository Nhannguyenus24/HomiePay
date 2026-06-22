package services

import (
	"fmt"
	"log"
	"net/smtp"
	"os"
)

// SendReminderEmail sends a reminder email to a user
func SendReminderEmail(toEmail, toName, groupName string, debtAmount int64) error {
	smtpHost := os.Getenv("SMTP_HOST")
	smtpPort := os.Getenv("SMTP_PORT")
	smtpUser := os.Getenv("SMTP_USER")
	smtpPass := os.Getenv("SMTP_PASS")

	if smtpHost == "" || smtpPort == "" {
		// Fallback to logging for development if no SMTP config is provided
		log.Printf("[MAILER MOCK] Sending email to %s (%s) - Group: %s, Debt: %d VND\n", toName, toEmail, groupName, debtAmount)
		return nil
	}

	auth := smtp.PlainAuth("", smtpUser, smtpPass, smtpHost)

	from := smtpUser
	if from == "" {
		from = "no-reply@sharecost.app"
	}

	subject := fmt.Sprintf("Subject: [ShareCost] Nhắc nhẹ lịch quyết toán nhóm %s\r\n", groupName)
	mime := "MIME-version: 1.0;\nContent-Type: text/html; charset=\"UTF-8\";\n\n"
	body := fmt.Sprintf(`
		<html>
		<body>
			<h2>Ting ting! Cà phê hay trà đào, tiền nào cũng quý.</h2>
			<p>Chào <b>%s</b>,</p>
			<p>Hệ thống ShareCost kiểm tra thấy bạn đang có khoản nợ chưa thanh toán trong nhóm <b>%s</b> với tổng số tiền là: <strong style="color:red">%d VND</strong>.</p>
			<p>Hãy truy cập ứng dụng để quét QR chuyển khoản nhanh gọn nhé! Chúc bạn một ngày vui vẻ!</p>
		</body>
		</html>
	`, toName, groupName, debtAmount)

	msg := []byte(subject + mime + body)

	err := smtp.SendMail(smtpHost+":"+smtpPort, auth, from, []string{toEmail}, msg)
	if err != nil {
		log.Printf("[MAILER ERROR] Failed to send email to %s: %v\n", toEmail, err)
		return err
	}

	log.Printf("[MAILER SUCCESS] Sent reminder to %s\n", toEmail)
	return nil
}
