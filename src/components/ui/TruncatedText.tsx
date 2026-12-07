import { Text, Tooltip } from '@mantine/core';
import { useRef, useState, useEffect } from 'react';

interface TruncatedTextProps {
  value: string;
  maxWidth?: number | string;
  fz?: string;
  fw?: number;
  c?: string;
  style?: React.CSSProperties;
}

export function TruncatedText({ value, maxWidth = '100%', fz, fw, c, style }: TruncatedTextProps) {
  const textRef = useRef<HTMLDivElement>(null);
  const [isTruncated, setIsTruncated] = useState(false);

  useEffect(() => {
    const el = textRef.current;
    if (el) {
      setIsTruncated(el.scrollWidth > el.clientWidth);
    }
  }, [value, maxWidth]);

  const textEl = (
    <Text
      ref={textRef as any}
      component="div"
      fz={fz}
      fw={fw}
      c={c}
      style={{
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        maxWidth,
        ...style,
      }}
    >
      {value}
    </Text>
  );

  if (isTruncated) {
    return (
      <Tooltip label={value} position="top" withinPortal>
        {textEl}
      </Tooltip>
    );
  }

  return textEl;
}
