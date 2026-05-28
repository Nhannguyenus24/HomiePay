import { useEffect, useMemo, useState } from 'react';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { Box, Typography, Paper, TextField, Button, MenuItem, List, ListItem, ListItemText, Chip, Snackbar, Alert, LinearProgress } from '@mui/material';
import { paymentService } from '../services/api';

const Payments = ({ groupId, members }: { groupId: string, members: any[] }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [payments, setPayments] = useState<any[]>([]);
  const [fromUser, setFromUser] = useState<number | ''>('');
  const [toUser, setToUser] = useState<number | ''>('');
  const [amount, setAmount] = useState<number | ''>('');
  const [attachment, setAttachment] = useState<string>('');
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info'; type: 'create' | 'approve' | 'dispute' | 'general' }>({
    open: false,
    message: '',
    severity: 'info',
    type: 'general',
  });
  const memberNameMap = useMemo(() => new Map(members.map((member) => [member.id, member.nickname || member.full_name])), [members]);

  const summary = useMemo(() => {
    return payments.reduce(
      (acc, payment) => {
        if (payment.status === 'SETTLED') acc.settled += 1;
        else if (payment.status === 'DISPUTED') acc.disputed += 1;
        else acc.pending += 1;
        return acc;
      },
      { pending: 0, settled: 0, disputed: 0 },
    );
  }, [payments]);

  const settledPercentage = useMemo(() => {
    if (!payments.length) return 0;
    return Math.round((summary.settled / payments.length) * 100);
  }, [payments.length, summary.settled]);

  const pendingAmount = useMemo(() => {
    return payments.reduce((total, payment) => {
      return payment.status === 'PENDING' ? total + Number(payment.amount || 0) : total;
    }, 0);
  }, [payments]);

  const snackbarTheme = useMemo(() => {
    const palette = {
      create: { color: '#1b5e20', bg: '#e8f5e9' },
      approve: { color: '#0d47a1', bg: '#e3f2fd' },
      dispute: { color: '#8e1d14', bg: '#ffebee' },
      general: { color: '#263238', bg: '#eceff1' },
    };
    return palette[snackbar.type];
  }, [snackbar.type]);

  const load = () => {
    paymentService.getPayments(groupId).then(res => setPayments(res.data)).catch(()=>setPayments([]));
  };

  useEffect(() => { if (groupId) load(); }, [groupId]);

  const handleCreate = async () => {
    if (!fromUser || !toUser || !amount) return;
    try {
      await paymentService.createPayment(groupId, { from_user_id: fromUser, to_user_id: toUser, amount: amount, attachment });
      setFromUser(''); setToUser(''); setAmount(''); setAttachment('');
      load();
      setSnackbar({ open: true, message: 'Your payment request has been sent and is waiting for approval.', severity: 'success', type: 'create' });
    } catch {
      setSnackbar({ open: true, message: 'We could not send your payment request. Please try again.', severity: 'error', type: 'general' });
    }
  };

  const handleApprove = async (id: number) => {
    try {
      await paymentService.approvePayment(groupId, id);
      load();
      setSnackbar({ open: true, message: 'Payment approved. It is now settled.', severity: 'success', type: 'approve' });
    } catch {
      setSnackbar({ open: true, message: 'We could not approve this payment right now. Please try again.', severity: 'error', type: 'general' });
    }
  };

  const handleDispute = async (id: number) => {
    try {
      await paymentService.disputePayment(groupId, id);
      load();
      setSnackbar({ open: true, message: 'This payment has been marked for review.', severity: 'info', type: 'dispute' });
    } catch {
      setSnackbar({ open: true, message: 'We could not mark this payment for review. Please try again.', severity: 'error', type: 'general' });
    }
  };

  return (
    <Box>
      <Paper sx={{ p: { xs: 2, sm: 3 }, mb: 3 }}>
        <Typography variant="h6" gutterBottom sx={{ fontSize: { xs: '1.05rem', sm: '1.25rem' } }}>
          Mark Payment (I have sent money)
        </Typography>
        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(4, 1fr)' } }}>
          <Box>
            <TextField select label="From" fullWidth value={fromUser} onChange={e => setFromUser(Number(e.target.value) || '')}>
              {members.map(m => <MenuItem key={m.id} value={m.id}>{m.nickname || m.full_name}</MenuItem>)}
            </TextField>
          </Box>
          <Box>
            <TextField select label="To" fullWidth value={toUser} onChange={e => setToUser(Number(e.target.value) || '')}>
              {members.map(m => <MenuItem key={m.id} value={m.id}>{m.nickname || m.full_name}</MenuItem>)}
            </TextField>
          </Box>
          <Box>
            <TextField label="Amount (VND)" fullWidth type="number" value={amount} onChange={e => setAmount(Number(e.target.value) || '')} />
          </Box>
          <Box>
            <TextField label="Attachment (optional)" fullWidth value={attachment} onChange={e => setAttachment(e.target.value)} />
          </Box>
          <Box sx={{ gridColumn: '1 / -1' }}>
            <Button variant="contained" onClick={handleCreate} fullWidth sx={{ py: { xs: 1.1, sm: 1 } }}>
              Create Payment
            </Button>
          </Box>
        </Box>
      </Paper>

      <Paper sx={{ p: { xs: 2, sm: 2.5 }, mb: 3, border: '1px solid', borderColor: 'divider' }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
          Payment Status Summary
        </Typography>
        <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } }}>
          <Box sx={{ p: { xs: 1.25, sm: 1.5 }, borderRadius: 2, bgcolor: 'rgba(255, 193, 7, 0.12)' }}>
            <Typography variant="caption" color="text.secondary">Pending</Typography>
            <Typography variant="h6" sx={{ fontWeight: 900 }}>{summary.pending}</Typography>
          </Box>
          <Box sx={{ p: { xs: 1.25, sm: 1.5 }, borderRadius: 2, bgcolor: 'rgba(76, 175, 80, 0.12)' }}>
            <Typography variant="caption" color="text.secondary">Settled</Typography>
            <Typography variant="h6" sx={{ fontWeight: 900 }}>{summary.settled}</Typography>
          </Box>
          <Box sx={{ p: { xs: 1.25, sm: 1.5 }, borderRadius: 2, bgcolor: 'rgba(244, 67, 54, 0.12)' }}>
            <Typography variant="caption" color="text.secondary">Disputed</Typography>
            <Typography variant="h6" sx={{ fontWeight: 900 }}>{summary.disputed}</Typography>
          </Box>
        </Box>
        <Box sx={{ mt: 1.5 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5, gap: 1 }}>
            <Typography variant="caption" color="text.secondary">Settled progress</Typography>
            <Typography variant="caption" sx={{ fontWeight: 700 }}>{settledPercentage}%</Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={settledPercentage}
            sx={{ height: 10, borderRadius: 999, bgcolor: 'rgba(0, 0, 0, 0.08)' }}
          />
          <Box
            sx={{
              mt: 1,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.75,
              px: { xs: 1.25, sm: 1.5 },
              py: { xs: 0.65, sm: 0.75 },
              borderRadius: 999,
              bgcolor: 'rgba(255, 193, 7, 0.16)',
              border: '1px solid',
              borderColor: 'rgba(255, 193, 7, 0.45)',
              maxWidth: '100%',
              flexWrap: 'wrap',
            }}
          >
            <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: 0.2, color: '#8a5a00' }}>
              Total pending amount
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 900, color: '#5f3d00' }}>
              {Number(pendingAmount).toLocaleString('en-US')} VND
            </Typography>
          </Box>
        </Box>
      </Paper>

      <Paper sx={{ p: { xs: 2, sm: 3 } }}>
        <Typography variant="h6" sx={{ fontSize: { xs: '1.05rem', sm: '1.25rem' } }}>Payments</Typography>
        <List>
          {payments.map(p => (
            <ListItem
              key={p.id}
              sx={{
                alignItems: { xs: 'flex-start', sm: 'center' },
                flexDirection: { xs: 'column', sm: 'row' },
                gap: { xs: 1, sm: 0 },
                px: { xs: 0, sm: 2 },
                py: { xs: 1.25, sm: 1 },
              }}
              secondaryAction={(
              <Box sx={{ display: 'flex', flexDirection: { xs: 'row', sm: 'row' }, flexWrap: 'wrap', gap: 1, justifyContent: { xs: 'flex-start', sm: 'flex-end' } }}>
                {p.status === 'PENDING' && (
                  <>
                    <Button size="small" color="success" onClick={() => handleApprove(p.id)} sx={{ minWidth: 88 }}>Approve</Button>
                    <Button size="small" color="error" onClick={() => handleDispute(p.id)} sx={{ minWidth: 88 }}>Dispute</Button>
                  </>
                )}
                {p.status !== 'PENDING' && <Chip label={p.status} size="small" />}
              </Box>
            )}>
              <ListItemText
                sx={{ pr: { xs: 0, sm: 2 } }}
                primary={(
                  <Typography variant={isMobile ? 'body2' : 'body1'} sx={{ fontWeight: 700, lineHeight: 1.25 }} component="span">
                    {`${memberNameMap.get(p.from_user_id) ?? `User ${p.from_user_id}`} → ${memberNameMap.get(p.to_user_id) ?? `User ${p.to_user_id}`}: ${p.amount} VND`}
                  </Typography>
                )}
                secondary={p.attachment ? (
                  <Typography
                    variant="caption"
                    component="span"
                    sx={{
                      display: 'block',
                      mt: 0.35,
                      color: 'text.secondary',
                      lineHeight: 1.25,
                      fontSize: isMobile ? '0.7rem' : '0.8rem',
                      maxWidth: '100%',
                      whiteSpace: 'normal',
                      wordBreak: 'break-word',
                    }}
                  >
                    {`Attachment: ${p.attachment}`}
                  </Typography>
                ) : ''}
              />
            </ListItem>
          ))}
        </List>
      </Paper>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={snackbar.type === 'dispute' ? 4500 : 3000}
        onClose={() => setSnackbar((current) => ({ ...current, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snackbar.severity}
          variant="filled"
          sx={{
            width: '100%',
            color: snackbarTheme.color,
            bgcolor: snackbarTheme.bg,
            '& .MuiAlert-icon': { color: snackbarTheme.color },
          }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Payments;
