import type { FieldScenario } from '../types/vault';

export const FIELD_SCENARIOS: FieldScenario[] = [
  {
    id: 'rural-er-triage',
    title: 'Rural ER Trauma Triage',
    subtitle: 'Mobile clinic intake · Zero-signal canyon road',
    domain: 'CLINICAL',
    locationBadge: 'HIPAA · OFFLINE CLINIC',
    complianceTag: 'PHI Protected · 45 CFR §164',
    content: `MOBILE ER INTAKE NOTE — UNIT 14
Patient Name: Elena Vasquez-Morales
DOB: 04/19/1962
MRN: MRN-8842109
SSN: 412-88-9034
Phone: (505) 555-0194
Address: 1482 Arroyo Seco Rd, Taos, NM 87571
Emergency Contact: Marco Vasquez, (505) 555-0148, m.vasquez.nm@example.org

CHIEF COMPLAINT & VITALS:
64yo presenting with acute crushing substernal chest pain radiating to left jaw (onset 50 min ago), diaphoresis, and shortness of breath.
BP 186/104 mmHg, HR 118 bpm irregular, SpO2 91% on room air, Temp 36.8 C.
Reported Allergies: Penicillin (anaphylaxis), Aspirin-exacerbated respiratory disease.
Active Medications: Warfarin 5mg daily (last INR 3.4 three days ago), Lisinopril 20mg, Metformin 1000mg.
ECG portable strip shows ST-elevation in leads V2-V4. Nearest cath lab is 42 miles away with intermittent cellular signal.
Assessment need: Immediate stabilization contraindications given Warfarin INR 3.4 + Aspirin allergy while arranging air evac.`,
    recommendedEscalationQuestion:
      'Evaluate STEMI antithrombotic protocol alternatives given Warfarin INR 3.4 and Aspirin-exacerbated respiratory disease during delayed rural transport.',
  },
  {
    id: 'tenant-eviction-notice',
    title: 'Tenant Emergency Eviction',
    subtitle: 'Legal aid subway clinic · Housing crisis intake',
    domain: 'LEGAL_AID',
    locationBadge: 'ATTORNEY-CLIENT PRIVILEGE',
    complianceTag: 'Legal Aid Confidentiality',
    content: `LEGAL AID FIELD INTAKE — HOUSING DEFENSE
Client Name: Marcus T. Holloway
DOB: 11/03/1988
Phone: 718-555-0172
Email: marcus.holloway88@protonmail.example
Address: 419 Nostrand Ave, Apt 4B, Brooklyn, NY 11216
Bank Account: Acct #9920-4481-7731 (rent escrow receipt)
Landlord Representative: Victor K. Sterling, (212) 555-0133, legal@sterlingholdings.example

INCIDENT SUMMARY:
Client received an unverified "48-Hour Final Lockout Notice" taped to the door without a court index number or marshal warrant.
Landlord threatened to shut off heat and change locks on Friday at 5:00 PM unless $4,850 in disputed late fees are wired immediately.
Client has documented mold remediation complaints filed with HPD 19 days prior (possible retaliatory eviction) and holds money order receipts showing timely base rent payment for October and November.
Two minor children reside in the unit. Need emergency Order to Show Cause checklist and unlawful eviction statute citations.`,
    recommendedEscalationQuestion:
      'Identify immediate statutory protections against self-help lockouts, retaliatory eviction defenses, and emergency housing court filings required within 24 hours.',
  },
  {
    id: 'whistleblower-safety-memo',
    title: 'Whistleblower Safety Memo',
    subtitle: 'Investigative field interview · Air-gapped notes',
    domain: 'FIELD_SAFETY',
    locationBadge: 'SOURCE PROTECTION · ZERO-LEAK',
    complianceTag: 'Whistleblower Anonymity',
    content: `CONFIDENTIAL FIELD INCIDENT BRIEF
Source Name: Dr. Hannah Lindqvist
Employee Badge: EMP-77492-X
Personal Email: h.lindqvist.field@tutanota.example
Mobile: +1 (415) 555-0189
Facility Location: 902 Industrial Parkway, Richmond, CA 94801
GPS Coordinates: 37.9358, -122.3477

TECHNICAL DISCLOSURE:
Night-shift bypass valve B-14 on scrubber tower #3 was manually overridden three times between Nov 12 and Nov 24 to avoid downtime penalties.
Internal continuous emission monitors recorded benzene concentrations of 14.8 ppm at the perimeter fence line (exceeding short-term exposure threshold by nearly 3x) for 4 hours during each bypass window.
Compliance logbooks were edited after the fact by shift supervisor account IDs to show "sensor calibration drift".
Source fears immediate retaliation if identity or badge ID appears in any cloud-hosted editorial system. Needs regulatory escalation pathway and OSHA/EPA preservation guidance.`,
    recommendedEscalationQuestion:
      'Provide EPA Clean Air Act emergency reporting thresholds for 14.8 ppm perimeter benzene releases and federal whistleblower evidence-preservation safeguards.',
  },
];
