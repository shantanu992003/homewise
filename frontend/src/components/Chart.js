import { Box, Typography } from '@mui/material';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts';
import { useState, useEffect } from 'react';
import ApiService from '../services/api';

/**
 * ChartCard Component
 * -------------------
 * Displays a line chart of property price history for a given suburb and property type.
 * Fetches historical pricing data from the API and visualizes it using Recharts.
 *
 * Props:
 *  - suburb (string): The suburb name for which to fetch price history.
 *  - propertyType (string): Type of property (e.g., house, apartment).
 *  - title (string): Chart title displayed above the graph.
 * @param root0
 * @param root0.suburb
 * @param root0.propertyType
 * @param root0.title
 */
export default function ChartCard({ suburb, propertyType, title }) {
  const [priceHistory, setPriceHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch price history when suburb or property type changes
  useEffect(() => {
    const fetchPriceHistory = async () => {
      if (!suburb) return; // Prevent API call if suburb is missing

      setLoading(true);
      setError(null);

      try {
        const response = await ApiService.getSuburbPriceHistory(suburb, propertyType);
        setPriceHistory(response.data.priceHistory);
      } catch (err) {
        setError('Failed to load price history');
        console.error('Price history error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchPriceHistory();
  }, [suburb, propertyType]);

  /**
   * Generates custom Y-axis ticks for every $1 million.
   * Ensures that the chart starts near the minimum price and ends near the maximum price.
   */
  const getYAxisTicks = () => {
    if (!priceHistory.length) return [];

    const prices = priceHistory.map((item) => item.price);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const roundedMin = Math.floor(minPrice / 1000000) * 1000000;
    const roundedMax = Math.ceil(maxPrice / 1000000) * 1000000;

    const ticks = [];
    for (let price = roundedMin; price <= roundedMax; price += 1000000) {
      if (price === roundedMin) {
        ticks.push(minPrice);
      }
      if (price > minPrice) {
        ticks.push(price);
      }
    }
    return ticks;
  };

  /**
   * Formats Y-axis prices:
   *  - $x.xx m for millions
   *  - $x k for thousands
   *  - Exact value for smaller amounts
   * @param price
   */
  const formatPrice = (price) => {
    if (price >= 1000000) {
      return `$${(price / 1000000).toFixed(2)}m`; // 2dp
    } else if (price >= 1000) {
      return `$${(price / 1000).toFixed(0)}k`; // 0dp
    }
    return `$${price}`;
  };

  /**
   * Shows only the year on the X-axis.
   * Since data is monthly, display a label for every 12 months (index % 12 === 0).
   * @param tickItem
   * @param index
   */
  const formatXAxisTick = (tickItem, index) => {
    if (index % 12 === 0) {
      const year = tickItem.split(' ')[1]; // Extract year
      return year;
    }
    return '';
  };

  // Return nothing while loading (could replace with skeleton if needed)
  if (loading) {
    // Stubs
    return '';
  }

  if (error || !priceHistory.length) {
    // Stubs
    return '';
  }

  return (
    <Box
      sx={{
        bgcolor: 'var(--background-color)',
        p: 3,
        borderRadius: 2,
        border: '1px solid var(--border-color)',
        mb: 4,
      }}
    >
      <Typography
        variant="h6"
        gutterBottom
        sx={{
          color: 'var(--font-color-primary)',
          fontFamily: 'Inter, sans-serif',
          fontWeight: 600,
          mb: 3,
        }}
      >
        {title}
      </Typography>

      <Box sx={{ width: '100%', height: 350 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={priceHistory}
            margin={{
              top: 20,
              right: 30,
              left: 20,
              bottom: 20,
            }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--border-color)"
              horizontal={true}
              vertical={false}
            />
            <XAxis
              dataKey="formattedDate"
              tick={{
                fontSize: 12,
                fill: 'var(--font-color-secondary)',
                fontFamily: 'Inter, sans-serif',
              }}
              tickFormatter={formatXAxisTick}
              axisLine={false}
              tickLine={false}
              interval={0}
            />
            <YAxis
              tickFormatter={formatPrice}
              tick={{
                fontSize: 12,
                fill: 'var(--font-color-secondary)',
                fontFamily: 'Inter, sans-serif',
              }}
              axisLine={false}
              tickLine={false}
              ticks={getYAxisTicks()}
              domain={['dataMin * 0.95', 'dataMax * 1.05']}
            />
            <Line
              type="monotone"
              dataKey="price"
              stroke="var(--highlight-color)"
              strokeWidth={3}
              dot={false}
              activeDot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </Box>
    </Box>
  );
}
