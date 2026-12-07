import { createTheme, MantineColorsTuple } from '@mantine/core';
import { accentColorScale } from '@/theme/tokens';

const accent = accentColorScale as unknown as MantineColorsTuple;

const fontFamily = 'Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif';

export const theme = createTheme({
  primaryColor: 'accent',
  colors: {
    accent,
  },
  fontFamily,
  headings: {
    fontWeight: '600',
    fontFamily,
    sizes: {
      h1: { fontSize: '26px', fontWeight: '700', lineHeight: '1.25' },
      h2: { fontSize: '18px', fontWeight: '600', lineHeight: '1.25' },
      h3: { fontSize: '16px', fontWeight: '600', lineHeight: '1.25' },
    },
  },
  fontSizes: {
    xs: '13px',
    sm: '15px',
    md: '15px',
    lg: '16px',
    xl: '18px',
  },
  radius: {
    xs: '8px',
    sm: '8px',
    md: '8px',
    lg: '12px',
    xl: '12px',
  },
  defaultRadius: 'sm',
  components: {
    Button: {
      defaultProps: {
        radius: 'sm',
        size: 'sm',
      },
      styles: {
        root: {
          fontWeight: 600,
          fontSize: '15px',
          height: '36px',
          transition: 'all 0.15s ease',
          '&[data-disabled]': {
            opacity: 0.4,
            cursor: 'not-allowed',
          },
        },
      },
    },
    TextInput: {
      defaultProps: {
        radius: 'sm',
        size: 'sm',
        styles: {
          input: { height: '40px', fontFamily },
          label: { fontSize: '13px', fontWeight: 500, color: 'var(--color-text-secondary)' },
        },
      },
    },
    Select: {
      defaultProps: {
        radius: 'sm',
        size: 'sm',
        styles: {
          input: { height: '40px', fontFamily },
          label: { fontSize: '13px', fontWeight: 500, color: 'var(--color-text-secondary)' },
        },
      },
    },
    Textarea: {
      defaultProps: {
        radius: 'sm',
        size: 'sm',
        styles: {
          input: { fontFamily },
          label: { fontSize: '13px', fontWeight: 500, color: 'var(--color-text-secondary)' },
        },
      },
    },
    NumberInput: {
      defaultProps: {
        radius: 'sm',
        size: 'sm',
        styles: {
          input: { height: '40px', fontFamily },
          label: { fontSize: '13px', fontWeight: 500, color: 'var(--color-text-secondary)' },
        },
      },
    },
    Badge: {
      defaultProps: {
        radius: 'xl',
        size: 'sm',
      },
      styles: {
        root: {
          fontSize: '13px',
          fontWeight: 600,
          textTransform: 'none',
          whiteSpace: 'nowrap',
          padding: '4px 10px',
          minWidth: '24px',
        },
      },
    },
    Card: {
      defaultProps: {
        radius: 'lg',
        padding: 'lg',
      },
      styles: {
        root: {
          padding: '24px',
          borderRadius: '12px',
        },
      },
    },
    Tabs: {
      styles: {
        tab: {
          fontWeight: 500,
          fontSize: '15px',
        },
        list: {
          borderBottom: '1px solid var(--color-border)',
        },
        tabLabel: {
          '&[data-active]': {
            fontWeight: 600,
          },
        },
      },
    },
    Table: {
      defaultProps: {
        verticalSpacing: 'sm',
        horizontalSpacing: 'md',
      },
      styles: {
        thead: {
          th: {
            fontSize: '13px',
            fontWeight: 500,
            color: 'var(--color-text-muted)',
            height: '44px',
            padding: '12px 16px',
            textTransform: 'none',
          },
        },
        tbody: {
          tr: {
            height: '52px',
          },
          td: {
            fontSize: '15px',
            padding: '12px 16px',
            fontVariantNumeric: 'tabular-nums',
            color: 'var(--color-text-body)',
          },
        },
      },
    },
    Pagination: {
      defaultProps: {
        size: 'sm',
      },
    },
    Modal: {
      defaultProps: {
        radius: 'lg',
        padding: 24,
        centered: true,
        overlayProps: { backgroundOpacity: 0.45 },
      },
      styles: {
        title: {
          fontSize: '18px',
          fontWeight: 600,
          color: 'var(--color-text-strong)',
        },
        header: {
          paddingBottom: 16,
        },
      },
    },
    Drawer: {
      defaultProps: {
        radius: 'lg',
      },
      styles: {
        content: {
          borderRadius: '0',
        },
      },
    },
    DatePicker: {
      defaultProps: {
        firstDayOfWeek: 1,
        valueFormat: 'YYYY-MM-DD',
        locale: 'lt-LT',
        size: 'sm',
        styles: { input: { height: '40px' } },
      },
    },
    DatePickerInput: {
      defaultProps: {
        firstDayOfWeek: 1,
        valueFormat: 'YYYY-MM-DD',
        locale: 'lt-LT',
        size: 'sm',
        styles: { input: { height: '40px' } },
      },
    },
    Switch: {
      defaultProps: {
        size: 'md',
        radius: 'xl',
      },
      styles: {
        label: {
          fontSize: '15px',
          fontWeight: 500,
        },
      },
    },
    SegmentedControl: {
      styles: {
        label: {
          fontSize: '13px',
          fontWeight: 500,
        },
      },
    },
    Alert: {
      styles: {
        root: {
          borderRadius: '12px',
        },
        title: {
          fontSize: '15px',
          fontWeight: 600,
        },
        body: {
          fontSize: '15px',
        },
      },
    },
    Menu: {
      styles: {
        dropdown: {
          borderRadius: '8px',
          border: '1px solid var(--color-border)',
          boxShadow: 'var(--shadow-dropdown)',
          zIndex: 'var(--z-dropdown)',
        },
        item: {
          fontSize: '15px',
          fontWeight: 400,
        },
        itemLabel: {
          fontSize: '15px',
        },
      },
    },
    Tooltip: {
      defaultProps: {
        withinPortal: true,
      },
      styles: {
        tooltip: {
          fontSize: '13px',
          fontWeight: 400,
          zIndex: 'var(--z-tooltip)',
        },
      },
    },
  },
});
