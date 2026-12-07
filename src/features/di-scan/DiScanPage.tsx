import { useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Group, Button, Box, Text, Stack, Progress } from '@mantine/core';
import { CloudArrowUp, FileText, CheckCircle, Warning, ArrowClockwise, X } from '@phosphor-icons/react';
import { PageHeader } from '@/components/common/PageHeader';

type UploadStatus = 'waiting' | 'uploading' | 'success' | 'unsupported' | 'failed';

interface UploadedFile {
  id: string;
  name: string;
  status: UploadStatus;
  progress: number;
}

export default function DiScanPage() {
  const navigate = useNavigate();
  const [files, setFiles] = useState<UploadedFile[]>([
    { id: 'f0', name: 'order_demo.pdf', status: 'success', progress: 100 },
  ]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFile = (name: string, status: UploadStatus) => {
    setFiles(prev => [...prev, { id: `f${Date.now()}`, name, status, progress: status === 'uploading' ? 0 : 100 }]);
  };

  const updateFile = (id: string, patch: Partial<UploadedFile>) => {
    setFiles(prev => prev.map(f => f.id === id ? { ...f, ...patch } : f));
  };

  const simulateUpload = (name: string, onError?: () => void) => {
    setIsUploading(true);
    const file = { id: `f${Date.now()}`, name, status: 'uploading' as UploadStatus, progress: 0 };
    setFiles(prev => [...prev, file]);
    let progress = 0;
    const interval = setInterval(() => {
      progress += 20;
      updateFile(file.id, { progress });
      if (progress >= 100) {
        clearInterval(interval);
        if (onError) {
          updateFile(file.id, { status: 'failed' });
          onError();
        } else {
          updateFile(file.id, { status: 'success' });
        }
        setIsUploading(false);
      }
    }, 400);
  };

  const handleUpload = () => simulateUpload('naujas_uzsakymas.pdf');

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      simulateUpload(file.name);
    }
    e.target.value = '';
  };

  const handleDropzoneClick = () => {
    fileInputRef.current?.click();
  };

  const handleDemoChange = (_value: string) => {};

  const retryFile = (id: string) => {
    updateFile(id, { status: 'uploading', progress: 0 });
    let progress = 0;
    const interval = setInterval(() => {
      progress += 25;
      updateFile(id, { progress });
      if (progress >= 100) {
        clearInterval(interval);
        updateFile(id, { status: 'success' });
      }
    }, 300);
  };

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  return (
    <Box>
      <PageHeader title="DI nuskaitymas" code="E07" />
      <Stack gap="md">
        <Card radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
          <Stack gap="md">
            <Box
              onClick={handleDropzoneClick}
              style={{
                border: '2px dashed var(--color-border)',
                borderRadius: 12,
                padding: 48,
                textAlign: 'center',
                cursor: 'pointer',
              }}
            >
              <Stack gap="xs" align="center">
                <CloudArrowUp size={48} color="var(--color-text-hint)" />
                <Text fw={500}>Vilkite dokumentą čia arba spauskite norėdami pasirinkti</Text>
                <Text fz="13px" c="var(--color-text-hint)">Palaikomi: PDF, JPG, PNG. Nepalaikomi: Excel, Word, kiti.</Text>
              </Stack>
              <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" style={{ display: 'none' }} onChange={handleFileChange} />
            </Box>
          </Stack>
        </Card>

        {files.length === 0 && (
          <Card radius="sm" style={{ backgroundColor: 'var(--color-surface)' }}>
            <Text c="var(--color-text-hint)" ta="center" py="xl">Įkeltų failų nėra. Pasirinkite failą nuskaitymui.</Text>
          </Card>
        )}

        {files.map((file) => (
          <Card key={file.id} radius="sm" padding="md" style={{ backgroundColor: 'var(--color-surface)' }}>
            <Group justify="space-between" align="center">
              <Group gap="sm">
                <FileText size={24} color="var(--color-text-secondary)" />
                <Box>
                  <Text fw={500} fz="15px">{file.name}</Text>
                  <Text fz="13px" c="var(--color-text-hint)">
                    {file.status === 'waiting' && 'Laukia eilėje'}
                    {file.status === 'uploading' && 'Įkeliamas ir nuskanuojamas...'}
                    {file.status === 'success' && 'Sėkmingai nuskaityta – duomenys paruošti'}
                    {file.status === 'unsupported' && 'Nepalaikomas formatas – pasirinkite PDF arba vaizdą'}
                    {file.status === 'failed' && 'Nepavyko nuskaityti – bandykite dar kartą'}
                  </Text>
                </Box>
              </Group>
              <Group gap="sm">
                {file.status === 'uploading' && <Progress value={file.progress} size="sm" w={100} />}
                {file.status === 'success' && (
                  <Group gap="sm">
                    <CheckCircle size={20} color="var(--color-success)" />
                    <Button size="sm" onClick={() => navigate('/di-nuskaitymas/perziura/1')}>Tikrinti duomenis</Button>
                  </Group>
                )}
                {file.status === 'failed' && (
                  <Group gap="sm">
                    <Warning size={20} color="var(--color-error)" />
                    <Button size="sm" variant="subtle" leftSection={<ArrowClockwise size={14} />} onClick={() => retryFile(file.id)}>Bandyti iš naujo</Button>
                    <Button size="sm" variant="subtle" color="red" leftSection={<X size={14} />} onClick={() => removeFile(file.id)}>Pašalinti</Button>
                  </Group>
                )}
                {file.status === 'unsupported' && (
                  <Group gap="sm">
                    <X size={20} color="var(--color-error)" />
                    <Button size="sm" variant="subtle" color="red" onClick={() => removeFile(file.id)}>Pašalinti</Button>
                  </Group>
                )}
              </Group>
            </Group>
          </Card>
        ))}

      </Stack>
    </Box>
  );
}
