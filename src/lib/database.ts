import { supabase } from './supabase-client';
import { User, Subscription, Cancellation, CancellationReason, ApiResponse } from './types';

// Cryptographically secure random number generator for A/B testing
function generateSecureRandom(): number {
  // Use crypto.getRandomValues() for better randomness if available
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const array = new Uint32Array(1);
    crypto.getRandomValues(array);
    return array[0] / (0xffffffff + 1);
  }
  
  // Fallback to Math.random() for demo purposes
  // In production, always use crypto.getRandomValues()
  return Math.random();
}

// A/B Testing: Assign variant once and persist it
export async function assignAndPersistVariant(userId: string, subscriptionId: string): Promise<'A' | 'B'> {
  try {
    console.log('assignAndPersistVariant called with:', { userId, subscriptionId });
    
    // Check if user already has a variant assigned
    const { data: existingCancellation, error: selectError } = await supabase
      .from('cancellations')
      .select('downsell_variant')
      .eq('user_id', userId)
      .eq('subscription_id', subscriptionId)
      .single();

    if (selectError && selectError.code !== 'PGRST116') {
      // PGRST116 is "no rows returned" - that's expected
      console.log(selectError.code);
      console.error('Error checking existing cancellation:', selectError);
      // Continue with creating new record
    }

    if (existingCancellation) {
      return existingCancellation.downsell_variant;
    }

    // Generate new variant (50/50 split)
    const randomValue = generateSecureRandom();
    const variant: 'A' | 'B' = randomValue < 0.5 ? 'A' : 'B';
    
    console.log(`A/B Testing: Random value: ${randomValue.toFixed(4)}, Assigned variant: ${variant}`);

    try {
      // Create initial cancellation record with variant
      const { error: insertError } = await supabase
        .from('cancellations')
        .insert({
          user_id: userId,
          subscription_id: subscriptionId,
          downsell_variant: variant,
          accepted_downsell: false,
          reason: null
        });

      if (insertError) {
        console.error('Error creating cancellation record:', insertError);
        // Don't throw, just return the variant
        console.warn('Failed to persist variant to database, but continuing with variant:', variant);
        return variant;
      }

      return variant;
    } catch (insertException) {
      console.error('Exception during insert:', insertException);
      // Don't throw, just return the variant
      console.warn('Failed to persist variant to database, but continuing with variant:', variant);
      return variant;
    }
  } catch (error) {
    console.error('Error in assignAndPersistVariant:', error);
    // Default to variant A on error, but don't break the flow
    console.warn('Falling back to variant A due to error');
    return 'A';
  }
}

// Get user subscription data
export async function getUserSubscription(userId: string): Promise<ApiResponse<Subscription>> {
  try {
    console.log('Fetching subscription for user:', userId);
    console.log('Supabase URL:', process.env.NEXT_PUBLIC_SUPABASE_URL);
    console.log('Supabase Anon Key:', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.substring(0, 20) + '...');
    
    // Test direct HTTP connection to Supabase
    try {
      const testResponse = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/users?select=id&limit=1`, {
        headers: {
          'apikey': process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('Direct HTTP test response status:', testResponse.status);
      console.log('Direct HTTP test response headers:', Object.fromEntries(testResponse.headers.entries()));
      
      if (!testResponse.ok) {
        const errorText = await testResponse.text();
        console.error('Direct HTTP test failed:', errorText);
        return { success: false, error: `Direct connection failed: ${testResponse.status} ${errorText}` };
      }
      
      const testData = await testResponse.json();
      console.log('Direct HTTP test successful:', testData);
    } catch (httpError) {
      console.error('Direct HTTP test exception:', httpError);
      return { success: false, error: `HTTP connection failed: ${httpError}` };
    }
    
    // Test basic connection first
    const { data: testData, error: testError } = await supabase
      .from('users')
      .select('id')
      .limit(1);
    
    if (testError) {
      console.error('Test connection error:', testError);
      return { success: false, error: `Connection test failed: ${testError.message}` };
    }
    
    console.log('Connection test successful, test data:', testData);
    
    // Now try to get the subscription
    const { data, error } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

      console.log('Subscription data:', data);

    if (error) {
      console.error('Supabase error:', error);
      console.error('Error details:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      });
      
      return { success: false, error: error.message };
    }

    if (!data) {
      return { success: false, error: 'No active subscription found for this user' };
    }

    console.log('Subscription data:', data);
    return { success: true, data };
  } catch (error) {
    console.error('Exception in getUserSubscription:', error);
    return { success: false, error: 'Failed to fetch subscription' };
  }
}

// Mark subscription as pending cancellation
export async function markSubscriptionPendingCancellation(subscriptionId: string): Promise<ApiResponse<void>> {
  try {
    const { error } = await supabase
      .from('subscriptions')
      .update({ 
        status: 'pending_cancellation',
        updated_at: new Date().toISOString()
      })
      .eq('id', subscriptionId);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to update subscription status' };
  }
}

// Mark subscription as inactive
export async function markSubscriptionInactive(userId: string): Promise<ApiResponse<void>> {
  try {
    // First get the user's subscription
    const subscriptionResponse = await getUserSubscription(userId);
    if (!subscriptionResponse.success || !subscriptionResponse.data) {
      return { success: false, error: 'Subscription not found' };
    }

    const subscriptionId = subscriptionResponse.data.id;

    // Update the subscription status to inactive
    const { error } = await supabase
      .from('subscriptions')
      .update({ 
        status: 'inactive',
        updated_at: new Date().toISOString()
      })
      .eq('id', subscriptionId);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to mark subscription as inactive' };
  }
}

// Update cancellation with reason and downsell decision
export async function updateCancellation(
  userId: string, 
  subscriptionId: string, 
  updates: { reason?: string; acceptedDownsell?: boolean }
): Promise<ApiResponse<void>> {
  try {
    const { error } = await supabase
      .from('cancellations')
      .update({
        reason: updates.reason,
        accepted_downsell: updates.acceptedDownsell
      })
      .eq('user_id', userId)
      .eq('subscription_id', subscriptionId);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    return { success: false, error: 'Failed to update cancellation' };
  }
}

// Get cancellation reasons (mock data for demo)
export function getCancellationReasons(): CancellationReason[] {
  return [
    {
      id: 'too_expensive',
      label: 'Too expensive',
      description: 'The subscription cost is too high for my budget'
    },
    {
      id: 'not_using',
      label: 'Not using it enough',
      description: 'I\'m not getting enough value from the service'
    },
    {
      id: 'switching',
      label: 'Switching to another service',
      description: 'I found a better alternative'
    },
    {
      id: 'temporary',
      label: 'Temporary pause',
      description: 'I need to pause for financial reasons'
    },
    {
      id: 'other',
      label: 'Other reason',
      description: 'Something else not listed above'
    }
  ];
}

// Calculate discounted price for variant B
export function calculateDiscountedPrice(originalPrice: number): number {
  return Math.max(originalPrice - 1000, 0); // $10 off, minimum $0
}

// Format price from cents to dollars
export function formatPrice(priceInCents: number): string {
  return `$${(priceInCents / 100).toFixed(2)}`;
}
