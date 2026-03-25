import React, { useState, useCallback, useMemo } from 'react';
import styled from 'styled-components';
import Box from '@mui/material/Box';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import Divider from '@mui/material/Divider';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import CircularProgress from '@mui/material/CircularProgress';
import Tooltip from '@mui/material/Tooltip';
import StorefrontIcon from '@mui/icons-material/Storefront';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import BusinessIcon from '@mui/icons-material/Business';
import PeopleAltIcon from '@mui/icons-material/PeopleAlt';

import FileUpload from '../components/FileUpload';
import CustomerTable from '../components/CustomerTable';
import MessageDialog from '../components/MessageDialog';
import { uploadCSV, generateMessages, sendSMS } from '../lib/api';

// ── Styled Components ─────────────────────────────────────────────────────────

const PageWrapper = styled.div`
  min-height: 100vh;
  background: #f0f2f5;
`;

const HeroSection = styled.div`
  background: linear-gradient(135deg, #1a237e 0%, #283593 50%, #3949ab 100%);
  padding: 56px 24px 80px;
  text-align: center;
  color: #fff;
  position: relative;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: -50%;
    left: -20%;
    width: 60%;
    height: 200%;
    background: rgba(255, 255, 255, 0.04);
    border-radius: 50%;
    pointer-events: none;
  }
`;

const ContentCard = styled.div`
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08);
  overflow: hidden;
  margin-bottom: 24px;
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 28px;

  @media (max-width: 700px) {
    grid-template-columns: repeat(2, 1fr);
  }
`;

const StatCard = styled.div`
  background: #fff;
  border-radius: 12px;
  padding: 20px 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  border-left: 4px solid ${({ $color }) => $color};
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const ActionBar = styled.div`
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #fff;
  border-top: 2px solid #e8eaf6;
  padding: 14px 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 -4px 24px rgba(0, 0, 0, 0.1);
  z-index: 1000;
  transform: translateY(${({ $visible }) => ($visible ? '0' : '100%')});
  transition: transform 0.3s ease;
`;

const TabPanel = styled.div`
  display: ${({ $active }) => ($active ? 'block' : 'none')};
  padding: 20px;
`;

// ── Helpers ───────────────────────────────────────────────────────────────────

function TabLabel({ label, count, color }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      {label}
      <Chip
        label={count}
        size="small"
        sx={{
          height: 20,
          fontSize: '0.72rem',
          fontWeight: 700,
          bgcolor: color,
          color: '#fff',
          minWidth: 28,
        }}
      />
    </Box>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function Home() {
  const [csvData, setCsvData] = useState(null);       // { clean, notClean, duplicates, stats }
  const [isUploading, setIsUploading] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [businessName, setBusinessName] = useState('Our Business');

  // Selection: Map<_id, customer>
  const [selected, setSelected] = useState(new Map());

  // Message generation / sending
  const [dialogOpen, setDialogOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSending, setIsSending] = useState(false);

  // Snackbar
  const [snack, setSnack] = useState({ open: false, message: '', severity: 'success' });

  const showSnack = useCallback((message, severity = 'success') => {
    setSnack({ open: true, message, severity });
  }, []);

  const selectedIds = useMemo(() => new Set(selected.keys()), [selected]);
  const selectedList = useMemo(() => Array.from(selected.values()), [selected]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleUpload = useCallback(async (file) => {
    setIsUploading(true);
    try {
      const result = await uploadCSV(file);
      setCsvData(result);
      setSelected(new Map());
      setActiveTab(0);
      showSnack(
        `Processed ${result.stats.total} records — ${result.stats.clean} clean, `+
        `${result.stats.notClean} issues, ${result.stats.duplicates} duplicates.`,
        'success'
      );
    } catch (err) {
      const msg = err?.response?.data?.detail || err.message || 'Upload failed.';
      showSnack(msg, 'error');
    } finally {
      setIsUploading(false);
    }
  }, [showSnack]);

  const handleSelectionChange = useCallback((changes) => {
    setSelected((prev) => {
      const next = new Map(prev);
      for (const { id, customer, selected: sel } of changes) {
        if (sel) next.set(id, customer);
        else next.delete(id);
      }
      return next;
    });
  }, []);

  const handleOpenDialog = useCallback(async () => {
    setDialogOpen(true);
    setMessages([]);
    setIsGenerating(true);
    try {
      const msgs = await generateMessages(selectedList, businessName);
      setMessages(msgs);
    } catch (err) {
      const msg = err?.response?.data?.detail || err.message || 'Could not generate messages.';
      showSnack(msg, 'error');
      setDialogOpen(false);
    } finally {
      setIsGenerating(false);
    }
  }, [selectedList, businessName, showSnack]);

  const handleSend = useCallback(async (message) => {
    setIsSending(true);
    try {
      const result = await sendSMS(selectedList, message);
      setDialogOpen(false);
      setSelected(new Map());
      showSnack(
        `✅ Sent ${result.sent} message${result.sent !== 1 ? 's' : ''}` +
        (result.failed > 0 ? ` · ${result.failed} failed` : ''),
        result.failed > 0 ? 'warning' : 'success'
      );
    } catch (err) {
      const msg = err?.response?.data?.detail || err.message || 'Failed to send messages.';
      showSnack(msg, 'error');
    } finally {
      setIsSending(false);
    }
  }, [selectedList, showSnack]);

  // ── Render ────────────────────────────────────────────────────────────────

  const hasData = Boolean(csvData);
  const stats = csvData?.stats || {};

  return (
    <PageWrapper>
      {/* App Bar */}
      <AppBar position="static" elevation={0} sx={{ background: 'transparent', position: 'absolute', top: 0, left: 0, right: 0 }}>
        <Toolbar>
          <StorefrontIcon sx={{ mr: 1.5, color: '#c5cae9' }} />
          <Typography variant="h6" fontWeight={700} sx={{ color: '#fff', letterSpacing: 0.5 }}>
            AI Customer Re-engagement
          </Typography>
        </Toolbar>
      </AppBar>

      {/* Hero */}
      <HeroSection>
        <Box sx={{ pt: 5 }}>
          <Typography variant="h4" fontWeight={800} sx={{ mb: 1.5, letterSpacing: -0.5 }}>
            Win Back Your Customers
          </Typography>
          <Typography variant="body1" sx={{ opacity: 0.85, maxWidth: 520, mx: 'auto', lineHeight: 1.7 }}>
            Upload your customer CSV, let AI identify clean contacts, spot duplicates,
            and generate personalized SMS campaigns powered by Claude.
          </Typography>

          {!hasData && (
            <Box sx={{ maxWidth: 640, mx: 'auto', mt: 4, bgcolor: '#fff', borderRadius: 3, p: 2, boxShadow: '0 8px 32px rgba(0,0,0,0.2)' }}>
              <FileUpload onUpload={handleUpload} isLoading={isUploading} />
            </Box>
          )}
        </Box>
      </HeroSection>

      {/* Main Content */}
      {hasData && (
        <Box sx={{ maxWidth: 1200, mx: 'auto', px: { xs: 2, md: 4 }, mt: -4, pb: 14 }}>

          {/* Business name + re-upload row */}
          <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <TextField
              label="Business Name"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              size="small"
              variant="outlined"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <BusinessIcon sx={{ fontSize: 18, color: '#5c6bc0' }} />
                  </InputAdornment>
                ),
              }}
              sx={{
                bgcolor: '#fff',
                borderRadius: 2,
                width: 260,
                '& .MuiOutlinedInput-root': { borderRadius: 2 },
              }}
              helperText="Used in AI message generation"
            />
            <Button
              variant="outlined"
              size="small"
              onClick={() => { setCsvData(null); setSelected(new Map()); }}
              sx={{ borderColor: '#c5cae9', color: '#1a237e', mb: 2.5 }}
            >
              Upload Another CSV
            </Button>
          </Box>

          {/* Stats */}
          <StatsGrid>
            {[
              { label: 'Total Records', value: stats.total ?? 0, color: '#5c6bc0' },
              { label: 'Clean', value: stats.clean ?? 0, color: '#2e7d32' },
              { label: 'Needs Attention', value: stats.notClean ?? 0, color: '#c62828' },
              { label: 'Duplicates', value: stats.duplicates ?? 0, color: '#bf360c' },
            ].map((s) => (
              <StatCard key={s.label} $color={s.color}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                  {s.label}
                </Typography>
                <Typography variant="h4" fontWeight={800} sx={{ color: s.color }}>
                  {s.value}
                </Typography>
              </StatCard>
            ))}
          </StatsGrid>

          {/* Tables */}
          <ContentCard>
            <Tabs
              value={activeTab}
              onChange={(_, v) => setActiveTab(v)}
              variant="fullWidth"
              sx={{
                borderBottom: '1px solid #e0e0e0',
                '& .MuiTab-root': { py: 2, fontWeight: 600 },
                '& .Mui-selected': { color: '#1a237e' },
                '& .MuiTabs-indicator': { bgcolor: '#1a237e', height: 3 },
              }}
            >
              <Tab
                label={
                  <TabLabel
                    label="Clean"
                    count={csvData.clean.length}
                    color="#2e7d32"
                  />
                }
                icon={<CheckCircleOutlineIcon sx={{ fontSize: 18 }} />}
                iconPosition="start"
              />
              <Tab
                label={
                  <TabLabel
                    label="Not Clean"
                    count={csvData.notClean.length}
                    color="#c62828"
                  />
                }
                icon={<ErrorOutlineIcon sx={{ fontSize: 18 }} />}
                iconPosition="start"
              />
              <Tab
                label={
                  <TabLabel
                    label="Duplicates"
                    count={csvData.duplicates.length}
                    color="#bf360c"
                  />
                }
                icon={<ContentCopyIcon sx={{ fontSize: 18 }} />}
                iconPosition="start"
              />
            </Tabs>

            <TabPanel $active={activeTab === 0}>
              <CustomerTable
                data={csvData.clean}
                type="clean"
                selectedIds={selectedIds}
                onSelectionChange={handleSelectionChange}
              />
            </TabPanel>

            <TabPanel $active={activeTab === 1}>
              <CustomerTable
                data={csvData.notClean}
                type="notClean"
                selectedIds={selectedIds}
                onSelectionChange={handleSelectionChange}
              />
            </TabPanel>

            <TabPanel $active={activeTab === 2}>
              <CustomerTable
                data={csvData.duplicates}
                type="duplicates"
                selectedIds={selectedIds}
                onSelectionChange={handleSelectionChange}
              />
              {csvData.duplicates.length > 0 && (
                <Box sx={{ mt: 2, p: 2, bgcolor: '#fff3e0', borderRadius: 2 }}>
                  <Typography variant="caption" color="text.secondary">
                    <strong>Note:</strong> Duplicate records share the same Phone Number or Email Address
                    with at least one other record. Review and merge before sending.
                  </Typography>
                </Box>
              )}
            </TabPanel>
          </ContentCard>
        </Box>
      )}

      {/* Sticky Action Bar */}
      <ActionBar $visible={selected.size > 0}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <PeopleAltIcon sx={{ color: '#5c6bc0' }} />
          <Typography variant="body1" fontWeight={600}>
            {selected.size} customer{selected.size !== 1 ? 's' : ''} selected
          </Typography>
          <Button
            variant="text"
            size="small"
            onClick={() => setSelected(new Map())}
            sx={{ color: '#9e9e9e', fontSize: '0.78rem' }}
          >
            Clear selection
          </Button>
        </Box>
        <Tooltip
          title={
            !businessName.trim()
              ? 'Enter a business name above first'
              : `Generate 3 AI message flavors for ${selected.size} customers`
          }
        >
          <span>
            <Button
              variant="contained"
              size="large"
              startIcon={<AutoAwesomeIcon />}
              onClick={handleOpenDialog}
              disabled={selected.size === 0 || !businessName.trim()}
              sx={{
                background: 'linear-gradient(135deg, #1a237e 0%, #534bae 100%)',
                px: 4,
                py: 1.2,
                fontSize: '0.95rem',
                boxShadow: '0 4px 16px rgba(26,35,126,0.35)',
                '&:hover': { boxShadow: '0 6px 20px rgba(26,35,126,0.45)' },
              }}
            >
              Generate Messages
            </Button>
          </span>
        </Tooltip>
      </ActionBar>

      {/* Message Dialog */}
      <MessageDialog
        open={dialogOpen}
        onClose={() => !isSending && !isGenerating && setDialogOpen(false)}
        messages={messages}
        recipientCount={selected.size}
        isGenerating={isGenerating}
        isSending={isSending}
        onSend={handleSend}
      />

      {/* Snackbar */}
      <Snackbar
        open={snack.open}
        autoHideDuration={6000}
        onClose={() => setSnack((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          severity={snack.severity}
          variant="filled"
          onClose={() => setSnack((s) => ({ ...s, open: false }))}
          sx={{ borderRadius: 2, minWidth: 320 }}
        >
          {snack.message}
        </Alert>
      </Snackbar>
    </PageWrapper>
  );
}
