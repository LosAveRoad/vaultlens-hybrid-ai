import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from './App';
import { clearOutbox } from './lib/offlineQueue';

describe('VaultLens End-to-End Workspace Workflow', () => {
  beforeEach(async () => {
    localStorage.clear();
    await clearOutbox();
  });

  it('executes Privacy Shield offline, queues redacted cloud escalation in Airplane Mode, and auto-flushes on reconnect', async () => {
    render(<App />);

    // Initial scenario shows redacted tokens and 0-byte leak verification
    expect(screen.getByText(/0-BYTE LEAK VERIFIED/i)).toBeInTheDocument();
    expect(screen.getAllByText('[PERSON_1]').length).toBeGreaterThan(0);

    // Switch to Airplane Mode
    const airplaneToggle = screen.getByRole('button', {
      name: /ONLINE · SIMULATE AIRPLANE/i,
    });
    fireEvent.click(airplaneToggle);
    expect(screen.getByText(/AIRPLANE MODE: ON/i)).toBeInTheDocument();

    // 1. Run Privacy Shield (ONLY_ON_DEVICE) while offline -> succeeds with 0 B sent
    fireEvent.click(
      screen.getByRole('button', { name: /1\. Run Privacy Shield/i }),
    );
    await waitFor(() => {
      expect(
        screen.getByText(/Suspected Anterior STEMI with High-Bleeding-Risk/i),
      ).toBeInTheDocument();
    });

    // 2. Click Queue Redacted Escalation while offline -> queues into Persistent Offline Outbox
    fireEvent.click(
      screen.getByRole('button', { name: /3\. Queue Redacted Escalation/i }),
    );
    await waitFor(() => {
      expect(
        screen.getByText(/Persistent Offline Outbox \(1\)/i),
      ).toBeInTheDocument();
    });

    // 3. Turn off Airplane Mode -> auto-flushes outbox and renders Cloud Escalation Report
    fireEvent.click(screen.getByRole('button', { name: /AIRPLANE MODE: ON/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/AUTO-FLUSHED FROM OFFLINE OUTBOX/i),
      ).toBeInTheDocument();
    });

    // 4. Toggle Local Re-Hydration strictly in RAM & verify emerald inline highlight pill
    fireEvent.click(
      screen.getByRole('button', { name: /RE-HYDRATE PII LOCALLY/i }),
    );
    expect(
      screen.getByText(/LOCAL RE-HYDRATION: ON \(RAM ONLY\)/i),
    ).toBeInTheDocument();
    expect(
      screen.getByTitle(/Restored locally in RAM from \[PERSON_1\] — never sent to cloud/i),
    ).toHaveTextContent('Elena Vasquez-Morales');

    // 5. Open Architecture Modal & Config Drawer cleanly
    fireEvent.click(screen.getByRole('button', { name: /Architecture & SDK/i }));
    expect(
      screen.getByText(/VaultLens 3-Stage Hybrid Inference & Zero-Leakage Flow/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Close architecture modal/i }));

    fireEvent.click(screen.getByRole('button', { name: /Firebase Config/i }));
    expect(
      screen.getByText(/Firebase AI Logic & App Check Runtime Config/i),
    ).toBeInTheDocument();
  });
});
