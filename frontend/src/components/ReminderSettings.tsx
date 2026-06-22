import React, { useState, useEffect } from 'react';
import { Box, Typography, Paper, Switch, FormControlLabel, TextField, Button, MenuItem, Alert, Stack, Checkbox, FormGroup } from '@mui/material';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import { reminderService } from '../services/api';

interface ReminderSettingsProps {
  groupId: string;
}

const ReminderSettings: React.FC<ReminderSettingsProps> = ({ groupId }) => {
  const [isActive, setIsActive] = useState(false);
  const [cronSchedule, setCronSchedule] = useState('0 0 * * *');
  const [thresholdAmount, setThresholdAmount] = useState(0);
  const [sendEmail, setSendEmail] = useState(true);
  const [sendZalo, setSendZalo] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    loadConfig();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId]);

  const loadConfig = async () => {
    try {
      const res = await reminderService.getConfig(groupId);
      if (res.data) {
        setIsActive(res.data.is_active);
        setCronSchedule(res.data.cron_schedule);
        setThresholdAmount(res.data.threshold_amount);
        setSendEmail(res.data.send_email);
        setSendZalo(res.data.send_zalo);
      }
    } catch (err) {
      console.error('Lỗi khi tải cấu hình nhắc nợ', err);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    setMessage(null);
    try {
      await reminderService.updateConfig(groupId, {
        is_active: isActive,
        cron_schedule: cronSchedule,
        threshold_amount: thresholdAmount,
        send_email: sendEmail,
        send_zalo: sendZalo,
      });
      setMessage({ type: 'success', text: 'Đã lưu cấu hình thành công!' });
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Có lỗi xảy ra khi lưu cấu hình.' });
    } finally {
      setLoading(false);
    }
  };

  const handleTrigger = async () => {
    if (!window.confirm('Hệ thống sẽ ngay lập tức kiểm tra nợ và gửi thông báo. Bạn có chắc chắn?')) return;
    try {
      await reminderService.trigger(groupId);
      alert('Đã gửi thông báo nhắc nợ thành công!');
    } catch (err) {
      alert('Có lỗi xảy ra khi gửi nhắc nợ.');
    }
  };

  const cronOptions = [
    { value: '0 0 * * *', label: 'Hàng ngày lúc 0:00' },
    { value: '0 8 * * *', label: 'Hàng ngày lúc 8:00 sáng' },
    { value: '0 0 * * 0', label: 'Hàng tuần vào Chủ nhật' },
    { value: '0 0 1 * *', label: 'Ngày mùng 1 hàng tháng' },
  ];

  return (
    <Paper sx={{ p: 3, mb: 4, border: '2px solid #000', boxShadow: '4px 4px 0px #000' }}>
      <Typography variant="h6" sx={{ fontWeight: 800, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
        <NotificationsActiveIcon /> Cài đặt Nhắc nợ
      </Typography>

      {message && <Alert severity={message.type} sx={{ mb: 3 }}>{message.text}</Alert>}

      <Stack spacing={3}>
        <FormControlLabel
          control={<Switch checked={isActive} onChange={(e) => setIsActive(e.target.checked)} color="primary" />}
          label={<Typography sx={{ fontWeight: 700 }}>Bật nhắc nợ tự động</Typography>}
        />

        {isActive && (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3 }}>
            <TextField
              select
              label="Tần suất (Cron Schedule)"
              value={cronSchedule}
              onChange={(e) => setCronSchedule(e.target.value)}
              fullWidth
            >
              {cronOptions.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </TextField>

            <TextField
              label="Ngưỡng nhắc nợ tối thiểu (VND)"
              type="number"
              value={thresholdAmount}
              onChange={(e) => setThresholdAmount(parseInt(e.target.value) || 0)}
              fullWidth
              helperText="Người nào nợ số tiền lớn hơn mức này mới bị nhắc"
            />

            <Box>
              <Typography variant="body2" sx={{ fontWeight: 700, mb: 1 }}>Kênh thông báo:</Typography>
              <FormGroup row>
                <FormControlLabel control={<Checkbox checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} />} label="Email" />
                <FormControlLabel control={<Checkbox checked={sendZalo} onChange={(e) => setSendZalo(e.target.checked)} />} label="Zalo / SMS" />
              </FormGroup>
            </Box>
          </Box>
        )}

        <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
          <Button variant="contained" onClick={handleSave} disabled={loading} sx={{ fontWeight: 800 }}>
            {loading ? 'Đang lưu...' : 'Lưu Cấu Hình'}
          </Button>
          <Button variant="contained" color="error" onClick={handleTrigger} sx={{ fontWeight: 800 }}>
            Nhắc nợ khẩn cấp ngay
          </Button>
        </Box>
      </Stack>
    </Paper>
  );
};

export default ReminderSettings;
