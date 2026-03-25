import React, { useState, useRef, useCallback } from 'react';
import styled from 'styled-components';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';

// ── Styled Components ────────────────────────────────────────────────────────

const DropZone = styled.div`
  border: 3px dashed ${({ $active }) => ($active ? '#1a237e' : '#c5cae9')};
  border-radius: 16px;
  padding: 60px 40px;
  text-align: center;
  cursor: pointer;
  background: ${({ $active }) => ($active ? '#e8eaf6' : '#fafbff')};
  transition: all 0.25s ease;
  user-select: none;

  &:hover {
    border-color: #1a237e;
    background: #e8eaf6;
  }
`;

const HiddenInput = styled.input`
  display: none;
`;

const IconWrapper = styled.div`
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: linear-gradient(135deg, #1a237e 0%, #534bae 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 20px;
  box-shadow: 0 8px 24px rgba(26, 35, 126, 0.3);
`;

const SelectedFileBox = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 20px;
  background: #e8eaf6;
  border-radius: 10px;
  border: 1px solid #c5cae9;
  margin-top: 16px;
`;

// ── Component ────────────────────────────────────────────────────────────────

export default function FileUpload({ onUpload, isLoading }) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const inputRef = useRef(null);

  const handleFile = useCallback((file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) {
      alert('Please upload a .csv file.');
      return;
    }
    setSelectedFile(file);
  }, []);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    handleFile(file);
  }, [handleFile]);

  const handleInputChange = useCallback((e) => {
    handleFile(e.target.files?.[0]);
  }, [handleFile]);

  const handleUploadClick = useCallback(() => {
    if (!selectedFile) return;
    onUpload(selectedFile);
  }, [selectedFile, onUpload]);

  return (
    <Box sx={{ maxWidth: 600, mx: 'auto', mt: 4 }}>
      <DropZone
        $active={dragActive}
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => !isLoading && inputRef.current?.click()}
      >
        <HiddenInput
          ref={inputRef}
          type="file"
          accept=".csv"
          onChange={handleInputChange}
        />

        <IconWrapper>
          <CloudUploadIcon sx={{ fontSize: 40, color: '#fff' }} />
        </IconWrapper>

        <Typography variant="h5" sx={{ mb: 1, color: '#1a237e', fontWeight: 700 }}>
          Upload Customer CSV
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 1 }}>
          Drag & drop your file here, or click to browse
        </Typography>
        <Typography variant="caption" color="text.disabled">
          Supported columns: Reference ID, First Name, Last Name, Email Address,
          Phone Number, Last Visit, and more
        </Typography>
      </DropZone>

      {selectedFile && (
        <SelectedFileBox>
          <InsertDriveFileIcon sx={{ color: '#1a237e', fontSize: 28 }} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" noWrap fontWeight={600}>
              {selectedFile.name}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {(selectedFile.size / 1024).toFixed(1)} KB
            </Typography>
          </Box>
          <Button
            variant="contained"
            size="medium"
            onClick={handleUploadClick}
            disabled={isLoading}
            startIcon={isLoading ? <CircularProgress size={16} color="inherit" /> : null}
            sx={{
              background: 'linear-gradient(135deg, #1a237e 0%, #534bae 100%)',
              px: 3,
              whiteSpace: 'nowrap',
            }}
          >
            {isLoading ? 'Processing…' : 'Process CSV'}
          </Button>
        </SelectedFileBox>
      )}
    </Box>
  );
}
