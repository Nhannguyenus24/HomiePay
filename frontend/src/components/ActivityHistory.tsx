import React from 'react';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Tooltip,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';

interface Split {
  user_id: number;
  amount: number;
  reason: string;
}

interface Expense {
  id: number;
  paid_by_id: number;
  amount: number;
  description: string;
  category: string;
  date: string;
  split_method: string;
  splits: Split[];
}

interface ActivityHistoryProps {
  expenses: Expense[];
  members: any[];
  onEditExpense?: (expense: Expense) => void;
  onDeleteExpense?: (expenseId: number) => void;
}

const ActivityHistory: React.FC<ActivityHistoryProps> = ({ expenses, members, onEditExpense, onDeleteExpense }) => {
  const getMemberName = (id: number) => {
    const member = members.find((m) => m.id === id);
    return member ? member.nickname || member.full_name : 'Unknown';
  };

  return (
    <Box sx={{ mt: 4 }}>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 800 }}>
        Lịch Sử Chi Tiêu
      </Typography>
      <TableContainer component={Paper} sx={{ border: '2px solid #000', boxShadow: '4px 4px 0px #000' }}>
        <Table>
          <TableHead sx={{ bgcolor: '#f0f0f0' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 800 }}>Ngày</TableCell>
              <TableCell sx={{ fontWeight: 800 }}>Mô tả</TableCell>
              <TableCell sx={{ fontWeight: 800 }}>Người trả</TableCell>
              <TableCell sx={{ fontWeight: 800 }}>Tổng tiền</TableCell>
              <TableCell sx={{ fontWeight: 800 }}>Chi tiết chia</TableCell>
              <TableCell sx={{ fontWeight: 800 }} align="right">Hành động</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {expenses.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center">Chưa có hoạt động nào.</TableCell>
              </TableRow>
            ) : (
              expenses.map((expense) => (
                <TableRow key={expense.id} hover>
                  <TableCell>{new Date(expense.date).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{expense.description}</Typography>
                    <Chip label={expense.category} size="small" sx={{ mt: 0.5, fontWeight: 700 }} />
                  </TableCell>
                  <TableCell>{getMemberName(expense.paid_by_id)}</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>{expense.amount.toLocaleString()} VND</TableCell>
                  <TableCell>
                    <Box sx={{ fontSize: '0.75rem' }}>
                      {expense.splits?.map((split) => (
                        <div key={split.user_id}>
                          {getMemberName(split.user_id)}: {split.amount.toLocaleString()} VND
                          {split.reason && ` (${split.reason})`}
                        </div>
                      ))}
                    </Box>
                  </TableCell>
                  <TableCell align="right">
                    {onEditExpense && (
                      <Tooltip title="Sửa">
                        <IconButton size="small" onClick={() => onEditExpense(expense)} color="primary">
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                    {onDeleteExpense && (
                      <Tooltip title="Xóa">
                        <IconButton size="small" onClick={() => {
                          if (window.confirm('Bạn có chắc muốn xóa khoản chi này?')) {
                            onDeleteExpense(expense.id);
                          }
                        }} color="error">
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default ActivityHistory;
