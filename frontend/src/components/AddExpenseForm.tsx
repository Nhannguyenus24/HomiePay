import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  MenuItem,
  Paper,
  FormControlLabel,
  Radio,
  RadioGroup,
  Checkbox,
  Stack,
  Divider,
  Alert,
} from '@mui/material';
import { groupService } from '../services/api';

interface Member {
  id: number;
  full_name: string;
  nickname: string;
}

interface AddExpenseFormProps {
  groupId: string;
  members: Member[];
  onExpenseAdded: () => void;
  initialData?: any;
  onCancel?: () => void;
}

const AddExpenseForm: React.FC<AddExpenseFormProps> = ({ groupId, members, onExpenseAdded, initialData, onCancel }) => {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState<number | ''>('');
  const [category, setCategory] = useState('Ăn uống');
  const [paidById, setPaidById] = useState<number | ''>('');
  const [splitMethod, setSplitMethod] = useState<'EQUAL' | 'CUSTOM'>('EQUAL');
  const [selectedMembers, setSelectedMembers] = useState<number[]>([]);
  const [customSplits, setCustomSplits] = useState<{ [key: number]: { amount: number; reason: string } }>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setDescription(initialData.description);
      setAmount(initialData.amount);
      setCategory(initialData.category);
      setPaidById(initialData.paid_by_id);
      setSplitMethod(initialData.split_method);

      if (initialData.split_method === 'EQUAL') {
        setSelectedMembers(initialData.splits.map((s: any) => s.user_id));
      } else {
        const initialSplits: { [key: number]: { amount: number; reason: string } } = {};
        members.forEach((m) => {
          const split = initialData.splits.find((s: any) => s.user_id === m.id);
          initialSplits[m.id] = split ? { amount: split.amount, reason: split.reason } : { amount: 0, reason: '' };
        });
        setCustomSplits(initialSplits);
      }
    } else {
      // Default select all members for EQUAL split
      if (members.length > 0) {
        setSelectedMembers(members.map((m) => m.id));
        // Initialize custom splits
        const initialSplits: { [key: number]: { amount: number; reason: string } } = {};
        members.forEach((m) => {
          initialSplits[m.id] = { amount: 0, reason: '' };
        });
        setCustomSplits(initialSplits);
      }
    }
  }, [members, initialData]);

  const handleMemberToggle = (memberId: number) => {
    setSelectedMembers((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  };

  const handleCustomAmountChange = (memberId: number, value: number) => {
    setCustomSplits((prev) => ({
      ...prev,
      [memberId]: { ...prev[memberId], amount: value },
    }));
  };

  const handleCustomReasonChange = (memberId: number, value: string) => {
    setCustomSplits((prev) => ({
      ...prev,
      [memberId]: { ...prev[memberId], reason: value },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!amount || !paidById || !description) {
      setError('Vui lòng nhập đầy đủ thông tin cơ bản.');
      return;
    }

    let splits = [];
    if (splitMethod === 'EQUAL') {
      if (selectedMembers.length === 0) {
        setError('Ít nhất một thành viên phải tham gia.');
        return;
      }
      const splitAmount = Math.floor(Number(amount) / selectedMembers.length);
      const remainder = Number(amount) % selectedMembers.length;

      splits = selectedMembers.map((memberId, index) => ({
        user_id: memberId,
        amount: index === 0 ? splitAmount + remainder : splitAmount,
        reason: '',
      }));
    } else {
      const totalCustomAmount = Object.values(customSplits).reduce((sum, s) => sum + s.amount, 0);
      if (totalCustomAmount !== Number(amount)) {
        setError(`Tổng tiền chia lẻ (${totalCustomAmount.toLocaleString()}) phải bằng tổng số tiền (${Number(amount).toLocaleString()}).`);
        return;
      }
      splits = Object.entries(customSplits)
        .filter(([_, data]) => data.amount > 0)
        .map(([memberId, data]) => ({
          user_id: parseInt(memberId),
          amount: data.amount,
          reason: data.reason,
        }));
    }

    try {
      const payload = {
        group_id: parseInt(groupId),
        paid_by_id: paidById,
        amount: Number(amount),
        description,
        category,
        split_method: splitMethod,
        splits,
      };

      if (initialData) {
        await groupService.updateExpense(groupId, initialData.id, payload);
      } else {
        await groupService.createExpense(groupId, payload);
      }

      // Reset form if not editing
      if (!initialData) {
        setDescription('');
        setAmount('');
        setPaidById('');
        setSplitMethod('EQUAL');
      }
      onExpenseAdded();
    } catch (err: any) {
      setError(err.response?.data || 'Có lỗi xảy ra khi lưu khoản chi.');
    }
  };

  const categories = ['Ăn uống', 'Di chuyển', 'Nhà ở', 'Mua sắm', 'Giải trí', 'Khác'];

  return (
    <Paper sx={{ p: 3, mb: 4, border: '2px solid #000', boxShadow: '4px 4px 0px #000' }}>
      <Typography variant="h6" gutterBottom sx={{ fontWeight: 800 }}>
        {initialData ? 'Chỉnh Sửa Khoản Chi' : 'Thêm Chi Tiêu Mới'}
      </Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <form onSubmit={handleSubmit}>
        <Stack spacing={2}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            <TextField
              label="Lý do tổng"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              fullWidth
              required
            />
            <TextField
              label="Số tiền (VND)"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value === '' ? '' : parseInt(e.target.value))}
              fullWidth
              required
            />
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            <TextField
              select
              label="Danh mục"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              fullWidth
            >
              {categories.map((cat) => (
                <MenuItem key={cat} value={cat}>
                  {cat}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Người thanh toán"
              value={paidById}
              onChange={(e) => setPaidById(parseInt(e.target.value))}
              fullWidth
              required
            >
              {members.map((m) => (
                <MenuItem key={m.id} value={m.id}>
                  {m.nickname || m.full_name}
                </MenuItem>
              ))}
            </TextField>
          </Box>

          <Divider />

          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Chế độ chia tiền</Typography>
          <RadioGroup
            row
            value={splitMethod}
            onChange={(e) => setSplitMethod(e.target.value as 'EQUAL' | 'CUSTOM')}
          >
            <FormControlLabel value="EQUAL" control={<Radio />} label="Chia đều" />
            <FormControlLabel value="CUSTOM" control={<Radio />} label="Chia chi tiết" />
          </RadioGroup>

          {splitMethod === 'EQUAL' ? (
            <Box>
              <Typography variant="body2" gutterBottom>Chọn những người tham gia:</Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {members.map((m) => (
                  <FormControlLabel
                    key={m.id}
                    control={
                      <Checkbox
                        checked={selectedMembers.includes(m.id)}
                        onChange={() => handleMemberToggle(m.id)}
                      />
                    }
                    label={m.nickname || m.full_name}
                  />
                ))}
              </Box>
            </Box>
          ) : (
            <Stack spacing={1}>
              {members.map((m) => (
                <Box key={m.id} sx={{ display: 'grid', gridTemplateColumns: '120px 1fr 2fr', gap: 2, alignItems: 'center' }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{m.nickname || m.full_name}</Typography>
                  <TextField
                    size="small"
                    label="Số tiền"
                    type="number"
                    value={customSplits[m.id]?.amount || ''}
                    onChange={(e) => handleCustomAmountChange(m.id, parseInt(e.target.value) || 0)}
                  />
                  <TextField
                    size="small"
                    label="Lý do riêng"
                    value={customSplits[m.id]?.reason || ''}
                    onChange={(e) => handleCustomReasonChange(m.id, e.target.value)}
                  />
                </Box>
              ))}
            </Stack>
          )}

          <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
            <Button
              type="submit"
              variant="contained"
              size="large"
              sx={{
                bgcolor: '#000',
                color: '#fff',
                fontWeight: 800,
                flexGrow: 1,
                '&:hover': { bgcolor: '#333' },
              }}
            >
              {initialData ? 'Cập Nhật Khoản Chi' : 'Tạo Giao Dịch & Cập Nhật Số Dư'}
            </Button>
            {onCancel && (
              <Button onClick={onCancel} variant="outlined" size="large" sx={{ fontWeight: 800 }}>
                Hủy
              </Button>
            )}
          </Box>
        </Stack>
      </form>
    </Paper>
  );
};

export default AddExpenseForm;
