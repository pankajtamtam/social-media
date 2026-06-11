import { Chip } from '@mui/material';
import { tokens } from '@/theme/palette';
import type { PlatformCode } from '@/api/types';

const LABEL: Record<PlatformCode, string> = {
  instagram: 'Instagram',
  facebook:  'Facebook',
  linkedin:  'LinkedIn',
  twitter:   'Twitter/X',
  google:    'Google',
};

export function PlatformChip({ code }: { code: PlatformCode | string }) {
  const color = tokens.platform[code as PlatformCode] ?? '#64748b';
  const label = LABEL[code as PlatformCode] ?? code;
  return <Chip size="small" label={label} sx={{ bgcolor: `${color}22`, color, fontWeight: 600 }} />;
}
