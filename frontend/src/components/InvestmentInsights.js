import { Card, CardContent, Typography, Box } from '@mui/material';

// ======================
// Utility Formatting Functions
// ======================
// Format percentage values to 1 decimal place
const fmtPct = (v) => `${Number(v).toFixed(1)}%`;

// Format money values rounded to the nearest whole number with commas
const fmtMoney = (v) => `$${Math.round(Number(v)).toLocaleString()}`;

// Format money values with no decimal places and thousands separator
const fmtMoney0 = (v) => `$${Number(v).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

// Format price per square metre
const fmtPerSqm = (v) => `$${Number(v).toFixed(0)}/m²`;

/**
 * Insight Component
 *
 * Displays a single investment metric with a label and a formatted value.
 *
 * Props:
 * - label (string): The name of the metric (e.g., "Rental Yield").
 * - value (number|null): The numeric value of the metric.
 * - formatter (function): Function to format the value for display.
 * @param root0
 * @param root0.label
 * @param root0.value
 * @param root0.formatter
 */
function Insight({ label, value, formatter = (v) => v }) {
  // Determine if the value exists (allowing for 0 as valid)
  const hasValue = value === 0 || value === 0.0 || (value ?? null) !== null;

  // Apply formatter if value exists, otherwise display a dash
  const display = hasValue ? formatter(value) : '—';

  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
        {display}
      </Typography>
    </Box>
  );
}

/**
 * InvestmentHighlights Component
 *
 * Displays key property investment statistics in a card layout.
 *
 * Props:
 * - rentalYield (number): Rental yield percentage.
 * - capitalGrowth5y (number): Capital growth potential over 5 years (percentage).
 * - title (string): Title text for the card (default: "Investment Highlights").
 * - price (number|string): Property price.
 * - landSize (number|string): Land size in m².
 * - weeklyRent (number|null): Estimated weekly rent.
 * - annualRent (number|null): Estimated annual rent.
 * - pricePerSqm (number|null): Price per square metre.
 * @param root0
 * @param root0.rentalYield
 * @param root0.capitalGrowth5y
 * @param root0.title
 * @param root0.price
 * @param root0.landSize
 * @param root0.weeklyRent
 * @param root0.annualRent
 * @param root0.pricePerSqm
 */
export default function InvestmentHighlights({
  rentalYield,
  capitalGrowth5y,
  title = 'Investment Highlights',
  price,
  landSize,
  weeklyRent,
  annualRent,
  pricePerSqm,
}) {
  // Convert price and land size to numeric values (handle commas in price)
  const priceNum = Number(String(price).replace(/,/g, ''));
  const landSizeNum = Number(landSize);

  // ======================
  // Derived Calculations
  // ======================

  // Annual rent: Use provided annualRent, or calculate from price and rental yield
  const derivedAnnual =
    annualRent ?? (priceNum && rentalYield != null ? priceNum * (rentalYield / 100) : null);

  // Weekly rent: Use provided weeklyRent, or calculate from annual rent
  const derivedWeekly = weeklyRent ?? (derivedAnnual != null ? derivedAnnual / 52 : null);

  // Price per square metre: Use provided value, or calculate from price and land size
  const derivedPerSqm = pricePerSqm ?? (priceNum && landSizeNum ? priceNum / landSizeNum : null);

  return (
    <Card
      elevation={0}
      sx={{
        border: '1px solid #eee',
        borderRadius: 2,
        backgroundColor: '#e4ecf9',
      }}
    >
      <CardContent>
        <Typography
          variant="h6"
          sx={{
            mb: 2,
            textAlign: 'center',
            fontWeight: 600,
          }}
        >
          {title}
        </Typography>

        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
          <Box sx={{ flex: 1, textAlign: 'center' }}>
            <Insight label="Rental Yield" value={rentalYield} formatter={fmtPct} />
          </Box>
          <Box sx={{ flex: 1, textAlign: 'center' }}>
            <Insight label="Capital Growth Potential" value={capitalGrowth5y} formatter={fmtPct} />
          </Box>
          <Box sx={{ flex: 1, textAlign: 'center' }}>
            <Insight label="Est. Weekly Rent" value={derivedWeekly} formatter={fmtMoney0} />
          </Box>
          <Box sx={{ flex: 1, textAlign: 'center' }}>
            <Insight label="Est. Annual Rent" value={derivedAnnual} formatter={fmtMoney} />
          </Box>
          <Box sx={{ flex: 1, textAlign: 'center' }}>
            <Insight label="Price per m²" value={derivedPerSqm} formatter={fmtPerSqm} />
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}
