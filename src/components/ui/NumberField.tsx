import { NumberInput, Box, Text } from '@mantine/core';

interface NumberFieldProps {
  label?: string;
  required?: boolean;
  value: number | null | undefined;
  onChange: (value: number) => void;
  placeholder?: string;
  error?: string;
  unit?: string;
  min?: number;
  max?: number;
}

export function NumberField({ label, required, value, onChange, placeholder, error, unit, min, max }: NumberFieldProps) {
  return (
    <Box>
      {label && (
        <Text fz="13px" fw={500} c="var(--color-text-secondary)" mb={4}>
          {label}{required && ' *'}
        </Text>
      )}
      <NumberInput
        value={value ?? undefined}
        onChange={(v) => onChange(typeof v === 'number' ? v : 0)}
        placeholder={placeholder}
        size="sm"
        min={min}
        max={max}
        error={error}
        hideControls
        rightSection={unit ? <Text fz="13px" c="var(--color-text-muted)" style={{ paddingRight: 8 }}>{unit}</Text> : undefined}
        styles={{
          input: { height: '40px' },
        }}
      />
    </Box>
  );
}
