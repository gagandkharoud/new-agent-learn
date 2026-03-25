import React, { useState, useMemo, useCallback } from 'react';
import styled from 'styled-components';
import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import Tooltip from '@mui/material/Tooltip';
import Paper from '@mui/material/Paper';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';

// ── Styled Components ────────────────────────────────────────────────────────

const TableWrapper = styled(Paper)`
  border-radius: 12px !important;
  overflow: hidden;
  box-shadow: 0 2px 16px rgba(0, 0, 0, 0.08) !important;
`;

const StyledTableRow = styled(TableRow)`
  cursor: pointer;
  transition: background 0.15s ease;

  &:hover {
    background: #f5f7ff !important;
  }

  &.selected {
    background: #e8eaf6 !important;
  }
`;

const HeaderCell = styled(TableCell)`
  font-weight: 700 !important;
  font-size: 0.78rem !important;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  white-space: nowrap;
  padding: 10px 14px !important;
`;

const DataCell = styled(TableCell)`
  font-size: 0.83rem !important;
  padding: 10px 14px !important;
  max-width: 160px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const EmptyState = styled(Box)`
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 60px 20px;
  color: #9e9e9e;
`;

// ── Helpers ──────────────────────────────────────────────────────────────────

const TYPE_CONFIG = {
  clean: {
    label: 'Clean',
    color: '#1b5e20',
    bg: '#e8f5e9',
    icon: <CheckCircleOutlineIcon fontSize="small" />,
  },
  notClean: {
    label: 'Not Clean',
    color: '#b71c1c',
    bg: '#ffebee',
    icon: <ErrorOutlineIcon fontSize="small" />,
  },
  duplicates: {
    label: 'Duplicates',
    color: '#bf360c',
    bg: '#fbe9e7',
    icon: <ContentCopyIcon fontSize="small" />,
  },
};

function formatDate(val) {
  if (!val) return '—';
  try {
    const d = new Date(val);
    if (isNaN(d)) return String(val);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return String(val);
  }
}

function parseDateForSort(val) {
  if (!val) return 0;
  try {
    const d = new Date(val);
    return isNaN(d) ? 0 : d.getTime();
  } catch {
    return 0;
  }
}

function getDisplayName(row) {
  const first = (row['First Name'] || '').trim();
  const last = (row['Last Name'] || '').trim();
  return [first, last].filter(Boolean).join(' ') || '—';
}

// Columns definition
const COLUMNS = [
  { id: 'checkbox', label: '', sortable: false, width: 48 },
  { id: 'name', label: 'Name', sortable: true, width: 160 },
  { id: 'Phone Number', label: 'Phone', sortable: true, width: 130 },
  { id: 'Email Address', label: 'Email', sortable: true, width: 190 },
  { id: 'Last Visit', label: 'Last Visit', sortable: true, width: 120 },
  { id: 'First Visit', label: 'First Visit', sortable: true, width: 120 },
  { id: 'Transaction Count', label: 'Visits', sortable: true, width: 70 },
  { id: 'Lifetime Spend', label: 'Lifetime Spend', sortable: true, width: 120 },
];

const DUP_COLUMN = { id: '_duplicateFields', label: 'Duplicate On', sortable: false, width: 160 };

function sortData(data, orderBy, order) {
  return [...data].sort((a, b) => {
    let aVal, bVal;
    if (orderBy === 'name') {
      aVal = getDisplayName(a).toLowerCase();
      bVal = getDisplayName(b).toLowerCase();
    } else if (orderBy === 'Last Visit' || orderBy === 'First Visit') {
      aVal = parseDateForSort(a[orderBy]);
      bVal = parseDateForSort(b[orderBy]);
    } else {
      aVal = a[orderBy] ?? '';
      bVal = b[orderBy] ?? '';
      if (typeof aVal === 'string') aVal = aVal.toLowerCase();
      if (typeof bVal === 'string') bVal = bVal.toLowerCase();
    }
    if (aVal < bVal) return order === 'asc' ? -1 : 1;
    if (aVal > bVal) return order === 'asc' ? 1 : -1;
    return 0;
  });
}

// ── Component ────────────────────────────────────────────────────────────────

export default function CustomerTable({ data = [], type = 'clean', selectedIds, onSelectionChange }) {
  const [orderBy, setOrderBy] = useState('Last Visit');
  const [order, setOrder] = useState('desc'); // default: most recent first

  const config = TYPE_CONFIG[type] || TYPE_CONFIG.clean;

  const columns = type === 'duplicates'
    ? [...COLUMNS, DUP_COLUMN]
    : COLUMNS;

  const sorted = useMemo(() => sortData(data, orderBy, order), [data, orderBy, order]);

  const allIds = useMemo(() => sorted.map((r) => r._id), [sorted]);
  const selectedCount = useMemo(
    () => allIds.filter((id) => selectedIds.has(id)).length,
    [allIds, selectedIds]
  );
  const allSelected = allIds.length > 0 && selectedCount === allIds.length;
  const someSelected = selectedCount > 0 && !allSelected;

  const handleSort = useCallback((colId) => {
    if (orderBy === colId) {
      setOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setOrderBy(colId);
      setOrder('asc');
    }
  }, [orderBy]);

  const handleSelectAll = useCallback(() => {
    if (allSelected) {
      // Deselect all in this table
      onSelectionChange(sorted.map((r) => ({ id: r._id, customer: r, selected: false })));
    } else {
      // Select all
      onSelectionChange(sorted.map((r) => ({ id: r._id, customer: r, selected: true })));
    }
  }, [allSelected, sorted, onSelectionChange]);

  const handleRowToggle = useCallback((row) => {
    onSelectionChange([{ id: row._id, customer: row, selected: !selectedIds.has(row._id) }]);
  }, [selectedIds, onSelectionChange]);

  const renderCellValue = useCallback((row, col) => {
    if (col.id === 'checkbox') return null;
    if (col.id === 'name') return getDisplayName(row);
    if (col.id === 'Last Visit' || col.id === 'First Visit') return formatDate(row[col.id]);
    if (col.id === 'Lifetime Spend') {
      const v = row[col.id];
      if (v == null) return '—';
      const num = parseFloat(v);
      return isNaN(num) ? String(v) : `$${num.toFixed(2)}`;
    }
    if (col.id === '_duplicateFields') {
      const fields = row._duplicateFields || [];
      return (
        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
          {fields.map((f) => (
            <Chip
              key={f}
              label={f === 'Phone Number' ? 'Phone' : 'Email'}
              size="small"
              sx={{
                fontSize: '0.7rem',
                height: 20,
                bgcolor: '#fff3e0',
                color: '#bf360c',
                border: '1px solid #ffcc80',
              }}
            />
          ))}
        </Box>
      );
    }
    const v = row[col.id];
    return v != null ? String(v) : '—';
  }, []);

  if (data.length === 0) {
    return (
      <TableWrapper>
        <EmptyState>
          {config.icon}
          <Typography variant="body2" sx={{ mt: 1.5 }}>
            No {config.label.toLowerCase()} records found
          </Typography>
        </EmptyState>
      </TableWrapper>
    );
  }

  return (
    <TableWrapper>
      {/* Count bar */}
      <Box
        sx={{
          px: 2,
          py: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid #e0e0e0',
          bgcolor: config.bg,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ color: config.color }}>{config.icon}</Box>
          <Typography variant="body2" fontWeight={700} sx={{ color: config.color }}>
            {data.length} {config.label} Record{data.length !== 1 ? 's' : ''}
          </Typography>
        </Box>
        {selectedCount > 0 && (
          <Chip
            label={`${selectedCount} selected`}
            size="small"
            sx={{ bgcolor: '#1a237e', color: '#fff', fontWeight: 600 }}
          />
        )}
      </Box>

      <TableContainer sx={{ maxHeight: 420 }}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow>
              {columns.map((col) => (
                <HeaderCell
                  key={col.id}
                  sx={{ width: col.width, minWidth: col.width }}
                  padding={col.id === 'checkbox' ? 'checkbox' : 'normal'}
                >
                  {col.id === 'checkbox' ? (
                    <Checkbox
                      indeterminate={someSelected}
                      checked={allSelected}
                      onChange={handleSelectAll}
                      size="small"
                      sx={{ color: '#1a237e' }}
                    />
                  ) : col.sortable ? (
                    <TableSortLabel
                      active={orderBy === col.id}
                      direction={orderBy === col.id ? order : 'asc'}
                      onClick={() => handleSort(col.id)}
                    >
                      {col.label}
                    </TableSortLabel>
                  ) : (
                    col.label
                  )}
                </HeaderCell>
              ))}
              {/* Validation issues tooltip column for notClean */}
              {type === 'notClean' && (
                <HeaderCell sx={{ width: 40 }}>
                  <Tooltip title="Validation issues">
                    <InfoOutlinedIcon sx={{ fontSize: 16, color: '#9e9e9e' }} />
                  </Tooltip>
                </HeaderCell>
              )}
            </TableRow>
          </TableHead>

          <TableBody>
            {sorted.map((row) => {
              const isSelected = selectedIds.has(row._id);
              return (
                <StyledTableRow
                  key={row._id}
                  className={isSelected ? 'selected' : ''}
                  onClick={() => handleRowToggle(row)}
                >
                  {columns.map((col) => (
                    <DataCell
                      key={col.id}
                      padding={col.id === 'checkbox' ? 'checkbox' : 'normal'}
                    >
                      {col.id === 'checkbox' ? (
                        <Checkbox
                          checked={isSelected}
                          size="small"
                          onClick={(e) => e.stopPropagation()}
                          onChange={() => handleRowToggle(row)}
                          sx={{ color: '#1a237e' }}
                        />
                      ) : (
                        renderCellValue(row, col)
                      )}
                    </DataCell>
                  ))}

                  {/* Validation issues column */}
                  {type === 'notClean' && (
                    <DataCell>
                      {row._validationIssues?.length > 0 && (
                        <Tooltip title={row._validationIssues.join(' · ')} arrow>
                          <InfoOutlinedIcon sx={{ fontSize: 16, color: '#c62828', cursor: 'help' }} />
                        </Tooltip>
                      )}
                    </DataCell>
                  )}
                </StyledTableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </TableWrapper>
  );
}
