import { TextInput, Textarea, Select, Box, Text, Switch } from '@mantine/core';

interface TextFieldProps {
  label?: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  type?: 'text' | 'email' | 'tel';
}

export function TextField({ label, required, value, onChange, placeholder, error, type = 'text' }: TextFieldProps) {
  return (
    <Box>
      {label && (
        <Text fz="13px" fw={500} c="var(--color-text-secondary)" mb={4}>
          {label}{required && ' *'}
        </Text>
      )}
      <TextInput
        aria-label={label}
        aria-required={required}
        type={type}
        value={value}
        onChange={(e) => onChange(e.currentTarget.value)}
        placeholder={placeholder}
        size="sm"
        error={error}
        styles={{ input: { height: '40px' } }}
      />
    </Box>
  );
}

interface TextAreaFieldProps {
  label?: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  minRows?: number;
}

export function TextAreaField({ label, required, value, onChange, placeholder, error, minRows = 2 }: TextAreaFieldProps) {
  return (
    <Box>
      {label && (
        <Text fz="13px" fw={500} c="var(--color-text-secondary)" mb={4}>
          {label}{required && ' *'}
        </Text>
      )}
      <Textarea
        aria-label={label}
        aria-required={required}
        value={value}
        onChange={(e) => onChange(e.currentTarget.value)}
        placeholder={placeholder}
        size="sm"
        error={error}
        autosize
        minRows={minRows}
      />
    </Box>
  );
}

interface SelectFieldProps {
  label?: string;
  required?: boolean;
  value: string | null;
  onChange: (value: string | null) => void;
  data: { value: string; label: string }[] | string[];
  placeholder?: string;
  error?: string;
  searchable?: boolean;
  clearable?: boolean;
}

export function SelectField({ label, required, value, onChange, data, placeholder, error, searchable, clearable }: SelectFieldProps) {
  return (
    <Box>
      {label && (
        <Text fz="13px" fw={500} c="var(--color-text-secondary)" mb={4}>
          {label}{required && ' *'}
        </Text>
      )}
      <Select
        aria-label={label}
        aria-required={required}
        value={value}
        onChange={onChange}
        data={data}
        placeholder={placeholder}
        size="sm"
        error={error}
        searchable={searchable}
        clearable={clearable}
        styles={{ input: { height: '40px' } }}
      />
    </Box>
  );
}

interface SwitchFieldProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function SwitchField({ label, checked, onChange }: SwitchFieldProps) {
  return (
    <Switch
      label={label}
      checked={checked}
      onChange={(e) => onChange(e.currentTarget.checked)}
      size="md"
      radius="xl"
    />
  );
}
