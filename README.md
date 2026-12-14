# Faxehus Telefoncheck — test prototype

A static test prototype for the evening phone-return check.

## Test data

This version contains **only the dummy records supplied for testing**. It is not connected to ViGGO, and it does not contain health, attendance, or other sensitive information.

## What it does

- Provides four lists: Green, Red, Blue, and Yellow.
- Lets the user work through one list at a time.
- Shows the physical phone-place code, student name, and list position.
- Records `JA`, `NEJ`, or `Ikke relevant i dag`.
- Creates one combined report of the entries marked `NEJ`.
- Keeps the current day’s test status in the current browser only.

## Verification

```bash
npm run check
```

## Production boundary

A real school deployment must be access-controlled and approved by the school. The ViGGO connection should expose only the minimum operational flag required for the check, not sickness reasons or diagnoses.
