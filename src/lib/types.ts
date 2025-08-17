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
    currentStep: FlowStep;
    jobDetails: JobDetails;
    feedback: string;
    visaQuestionAnswered: boolean | null;
    visaType: string;
    downsellVariant: 'A' | 'B' | null;
    cancellationReason: string;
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
