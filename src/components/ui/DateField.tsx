import dayjs from 'dayjs';
import { DateInput } from '@mantine/dates';
import { Box, Text } from '@mantine/core';
import type { ReactNode } from 'react';

interface DateFieldProps {
  label?: string;
  required?: boolean;
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  error?: string;
  clearable?: boolean;
}

export function DateField({ label, required, value, onChange, placeholder, error, clearable }: DateFieldProps) {
  const dateValue = value ? dayjs(value).toDate() : null;
  const handleChange = (val: Date | null) => {
    if (val) {
      onChange(dayjs(val).format('YYYY-MM-DD'));
    } else {
      onChange(null);
    }
  };

  return (
    <Box>
      {label && (
        <Text fz="13px" fw={500} c="var(--color-text-secondary)" mb={4}>
          {label}{required && ' *'}
        </Text>
      )}
      <DateInput
        aria-label={label}
        aria-required={required}
        value={dateValue}
        onChange={handleChange}
        valueFormat="YYYY-MM-DD"
        placeholder={placeholder ?? 'YYYY-MM-DD'}
        clearable={clearable}
        size="sm"
        styles={{
          input: { height: '40px' },
        }}
        error={error}
      />
    </Box>
  );
}

interface DateTimeFieldProps {
  label?: string;
  required?: boolean;
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  error?: string;
}

export function DateTimeField({ label, required, value, onChange, placeholder, error }: DateTimeFieldProps) {
  const dateValue = value ? new Date(value) : null;
  const handleChange = (val: Date | null) => {
    if (val) {
      onChange(val.toISOString());
    } else {
      onChange(null);
    }
  };

  return (
    <Box>
      {label && (
        <Text fz="13px" fw={500} c="var(--color-text-secondary)" mb={4}>
          {label}{required && ' *'}
        </Text>
      )}
      <DateInput
        value={dateValue}
        onChange={handleChange}
        valueFormat="YYYY-MM-DD HH:mm"
        placeholder={placeholder ?? 'YYYY-MM-DD HH:mm'}
        size="sm"
        styles={{
          input: { height: '40px' },
        }}
        error={error}
      />
    </Box>
  );
}
