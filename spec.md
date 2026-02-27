# Specification

## Summary
**Goal:** Update the default EA parameter values for Cycle Length, Lookback, and Amplitude Threshold in the Pure 369 Dashboard.

**Planned changes:**
- Set default Cycle Length to 56 in the settings default object
- Set default Lookback to 353 in the settings default object
- Set default Amplitude Threshold (normAmp min) to 0.15 in the settings default object
- Update any hardcoded fallback values for these three parameters in Dashboard.tsx or signal engine code to match the new defaults

**User-visible outcome:** The Settings Panel displays the new defaults (Cycle Length 56, Lookback 353, Amplitude Threshold 0.15) for users who have not saved custom values, and the DFT oscillator signal computation uses these updated defaults, resulting in more signals passing the amplitude threshold.
