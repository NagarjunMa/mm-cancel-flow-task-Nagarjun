// Database schema types for the subscription cancellation flow

export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  monthly_price: number; // Price in USD cents
  status: 'active' | 'pending_cancellation' | 'cancelled';
  created_at: string;
  updated_at: string;
}

export interface Cancellation {
  id: string;
  user_id: string;
  subscription_id: string;
  downsell_variant: 'A' | 'B';
  reason?: string;
  accepted_downsell: boolean;
  created_at: string;
}

export interface CancellationReason {
  id: string;
  label: string;
  description: string;
}

export interface CancellationFlowState {
  step: 'initial' | 'questionnaire' | 'job-details' | 'feedback' | 'downsell' | 'reason-selection' | 'confirmation' | 'completed' | 'migratemate-usage' | 'visa-lawyer' | 'visa-status';
  downsellVariant: 'A' | 'B';
  selectedReason?: string;
  acceptedDownsell: boolean;
  isProcessing: boolean;
  jobStatus?: 'found' | 'still-looking';
  jobDetails?: {
    foundWithMigrateMate: boolean;
    applicationsCount: '0' | '1-5' | '6-20' | '20+';
    companiesEmailed: '0' | '1-5' | '6-20' | '20+';
    companiesInterviewed: '0' | '1-2' | '3-5' | '5+';
  };
  feedback?: string;
  usedMigrateMate?: boolean;
  companyProvidesLawyer?: boolean;
  visaStatus?: 'pending' | 'approved' | 'denied' | 'not-applicable';
}

// API response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Form validation types
export interface CancellationFormData {
  reason: string;
  feedback?: string;
}
