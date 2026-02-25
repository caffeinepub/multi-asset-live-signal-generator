# Specification

## Summary
**Goal:** Fix the XAUUSD live price fetch from the Twelve Data API in the frontend dashboard so the displayed gold price reflects actual live market data.

**Planned changes:**
- Update the Twelve Data API call to use the correct symbol format (`XAU/USD`) for spot gold
- Remove any mock, hardcoded, or stale fallback price values that override the live feed for XAUUSD
- Display an explicit error state in the price/chart panel when the API call fails instead of showing incorrect cached data

**User-visible outcome:** The dashboard correctly shows the live XAUUSD market price fetched from Twelve Data, and displays a clear error if the API is unavailable rather than stale or incorrect values.
