/**
 * User roles for RBAC (Role-Based Access Control)
 * Aligned with healthcare system requirements
 */
export enum UserRole {
  PATIENT = 'patient',
  CLINICIAN = 'clinician', // Doctors, Nurses
  CARE_COORDINATOR = 'care_coordinator',
  ADMIN = 'admin',
}

