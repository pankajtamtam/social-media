import { Box, type BoxProps } from '@mui/material';

/**
 * Tiny grid helper: a 12-column CSS grid that scales by breakpoint.
 *
 *   <ResponsiveGrid columns={{ xs: 1, sm: 2, md: 4 }} gap={2}>
 *     <Card/> <Card/> <Card/> <Card/>
 *   </ResponsiveGrid>
 *
 * Why not MUI Grid? Grid's API shifted between v5 and v6 (`item`/`xs` vs
 * `size`) and the resolved version varies depending on lockfile state.
 * A CSS grid Box works on every version we ship.
 */
interface ResponsiveColumns {
  xs?: number;
  sm?: number;
  md?: number;
  lg?: number;
  xl?: number;
}

export interface ResponsiveGridProps extends Omit<BoxProps, 'display'> {
  columns: ResponsiveColumns;
  gap?: number;
}

function toTemplate(n: number | undefined): string | undefined {
  return n ? `repeat(${n}, minmax(0, 1fr))` : undefined;
}

export function ResponsiveGrid({ columns, gap = 2, sx, children, ...rest }: ResponsiveGridProps) {
  return (
    <Box
      sx={{
        display: 'grid',
        gap,
        gridTemplateColumns: {
          xs: toTemplate(columns.xs) ?? '1fr',
          sm: toTemplate(columns.sm),
          md: toTemplate(columns.md),
          lg: toTemplate(columns.lg),
          xl: toTemplate(columns.xl),
        },
        ...sx,
      }}
      {...rest}
    >
      {children}
    </Box>
  );
}

/**
 * Spans across all columns in the parent grid — use for headers/full-width
 * rows in mixed layouts. Equivalent to `<Grid xs={12}>` in the old API.
 */
export function GridFullWidth({ children, sx, ...rest }: BoxProps) {
  return <Box sx={{ gridColumn: '1 / -1', ...sx }} {...rest}>{children}</Box>;
}
