import React, { useState, useCallback } from 'react';
import styled from 'styled-components';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SendIcon from '@mui/icons-material/Send';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import SmsIcon from '@mui/icons-material/Sms';
import FavoriteIcon from '@mui/icons-material/Favorite';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';

// ── Styled Components ────────────────────────────────────────────────────────

const MessageCard = styled.div`
  border: 2.5px solid ${({ $selected }) => ($selected ? '#1a237e' : '#e0e0e0')};
  border-radius: 12px;
  padding: 16px 18px;
  cursor: pointer;
  transition: all 0.2s ease;
  background: ${({ $selected }) => ($selected ? '#e8eaf6' : '#fafafa')};
  position: relative;
  margin-bottom: 12px;

  &:hover {
    border-color: #1a237e;
    background: #f3f4fb;
    box-shadow: 0 4px 12px rgba(26, 35, 126, 0.12);
  }
`;

const FlavorBadge = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: ${({ $color }) => $color};
  background: ${({ $bg }) => $bg};
  padding: 3px 10px;
  border-radius: 20px;
  margin-bottom: 10px;
`;

const SelectedBadge = styled.div`
  position: absolute;
  top: 12px;
  right: 14px;
  color: #1a237e;
  display: flex;
  align-items: center;
`;

const CharCount = styled.span`
  font-size: 0.72rem;
  color: #9e9e9e;
  margin-left: 8px;
`;

// ── Flavor Config ─────────────────────────────────────────────────────────────

const FLAVORS = [
  {
    label: 'Warm & Personal',
    icon: <FavoriteIcon sx={{ fontSize: 12 }} />,
    color: '#880e4f',
    bg: '#fce4ec',
    description: 'Emotional reconnection',
  },
  {
    label: 'Value & Offer',
    icon: <LocalOfferIcon sx={{ fontSize: 12 }} />,
    color: '#1b5e20',
    bg: '#e8f5e9',
    description: 'Exclusive deal',
  },
  {
    label: 'Excitement & FOMO',
    icon: <EmojiEventsIcon sx={{ fontSize: 12 }} />,
    color: '#bf360c',
    bg: '#fbe9e7',
    description: "What you're missing",
  },
];

// ── Component ─────────────────────────────────────────────────────────────────

export default function MessageDialog({
  open,
  onClose,
  messages = [],
  recipientCount = 0,
  isGenerating = false,
  isSending = false,
  onSend,
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const handleSend = useCallback(() => {
    if (messages[selectedIndex]) {
      onSend(messages[selectedIndex]);
    }
  }, [messages, selectedIndex, onSend]);

  const handleClose = useCallback(() => {
    if (!isSending && !isGenerating) onClose();
  }, [isSending, isGenerating, onClose]);

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 3, overflow: 'hidden' },
      }}
    >
      {/* Header */}
      <DialogTitle
        sx={{
          background: 'linear-gradient(135deg, #1a237e 0%, #534bae 100%)',
          color: '#fff',
          py: 2.5,
          px: 3,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <AutoAwesomeIcon sx={{ fontSize: 24 }} />
          <Box>
            <Typography variant="h6" fontWeight={700}>
              AI-Generated Messages
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.85 }}>
              <SmsIcon sx={{ fontSize: 12, mr: 0.5, verticalAlign: 'middle' }} />
              Sending to{' '}
              <strong>
                {recipientCount} customer{recipientCount !== 1 ? 's' : ''}
              </strong>
            </Typography>
          </Box>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ pt: 3, px: 3, pb: 1 }}>
        {isGenerating ? (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              py: 6,
              gap: 2,
            }}
          >
            <CircularProgress size={52} sx={{ color: '#1a237e' }} />
            <Typography variant="body1" color="text.secondary" fontWeight={500}>
              Claude is crafting your win-back messages…
            </Typography>
            <Typography variant="caption" color="text.disabled">
              Using claude-opus-4-6 with adaptive thinking
            </Typography>
          </Box>
        ) : messages.length === 0 ? (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <Typography color="text.secondary">No messages generated yet.</Typography>
          </Box>
        ) : (
          <>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
              Select a message flavor to send. Each message has a unique tone and strategy.
            </Typography>

            {messages.map((msg, i) => {
              const flavor = FLAVORS[i] || FLAVORS[0];
              const isSelected = selectedIndex === i;
              return (
                <MessageCard
                  key={i}
                  $selected={isSelected}
                  onClick={() => setSelectedIndex(i)}
                >
                  <FlavorBadge $color={flavor.color} $bg={flavor.bg}>
                    {flavor.icon}
                    {flavor.label}
                  </FlavorBadge>

                  {isSelected && (
                    <SelectedBadge>
                      <CheckCircleIcon sx={{ fontSize: 20 }} />
                    </SelectedBadge>
                  )}

                  <Typography
                    variant="body2"
                    sx={{ lineHeight: 1.7, color: '#212121', pr: isSelected ? 4 : 0 }}
                  >
                    {msg}
                  </Typography>

                  <Box sx={{ mt: 1, display: 'flex', alignItems: 'center' }}>
                    <CharCount>{msg.length} characters</CharCount>
                  </Box>
                </MessageCard>
              );
            })}

            <Divider sx={{ mt: 1, mb: 0 }} />
          </>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
        <Button
          onClick={handleClose}
          disabled={isSending || isGenerating}
          variant="outlined"
          sx={{ borderColor: '#c5cae9', color: '#1a237e' }}
        >
          Cancel
        </Button>

        <Button
          onClick={handleSend}
          disabled={messages.length === 0 || isGenerating || isSending}
          variant="contained"
          endIcon={
            isSending
              ? <CircularProgress size={16} color="inherit" />
              : <SendIcon />
          }
          sx={{
            background: 'linear-gradient(135deg, #1a237e 0%, #534bae 100%)',
            px: 3,
          }}
        >
          {isSending
            ? 'Sending…'
            : `Send to ${recipientCount} Customer${recipientCount !== 1 ? 's' : ''}`}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
