'use client';

import CancellationFlow from '../components/CancellationFlow';
import { useState } from 'react';

export default function Home() {
  // Use a real user ID from the database (from seed.sql)
  const userId = '550e8400-e29b-41d4-a716-446655440001';
  const [showCancellationFlow, setShowCancellationFlow] = useState(false);
  const [isManageSubscriptionOpen, setIsManageSubscriptionOpen] = useState(false);

  const handleBack = () => {
    setShowCancellationFlow(false);
    console.log('Going back to user profile');
  };

  const handleCancelMembership = () => {
    setShowCancellationFlow(true);
    setIsManageSubscriptionOpen(false); // Close the dropdown when opening modal
  };

  const toggleManageSubscription = () => {
    setIsManageSubscriptionOpen(!isManageSubscriptionOpen);
  };

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header with Navigation */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            My Profile
          </h1>

          <div className="flex items-center space-x-4">
            <button className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors">
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              Back to jobs
            </button>

            <button className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
              Sign out
            </button>
          </div>
        </div>

        {/* Main Profile Card */}
        <div className="bg-white rounded-lg shadow-md p-8">
          {/* Account Information Section */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              Account Information
            </h2>
            <div className="text-gray-700">
              <p><strong>Email:</strong> user@example.com</p>
            </div>
          </div>

          {/* Subscription Details Section */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              Subscription Details
            </h2>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <span className="text-gray-700"><strong>Subscription status:</strong></span>
                <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                  Active
                </span>
              </div>
              <div className="text-gray-700">
                <p><strong>Next payment:</strong> September 11</p>
              </div>
            </div>
          </div>

          {/* Contact Support Button */}
          <div className="mb-8">
            <button className="w-full py-4 px-6 bg-purple-600 text-white rounded-lg font-semibold text-lg hover:bg-purple-700 transition-colors flex items-center justify-center">
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              Contact support
            </button>
          </div>

          {/* Manage Subscription Section - Collapsible */}
          <div>
            <button
              onClick={toggleManageSubscription}
              className="w-full py-4 px-6 bg-gray-600 text-white rounded-lg font-semibold text-lg hover:bg-gray-700 transition-colors flex items-center justify-between"
            >
              <div className="flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Manage Subscription
              </div>
              <svg
                className={`w-5 h-5 transition-transform duration-200 ${isManageSubscriptionOpen ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {/* Collapsible Options */}
            <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isManageSubscriptionOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
              <div className="mt-4 space-y-3">
                {/* Update Payment Method */}
                <button className="w-full py-3 px-6 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center">
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                  </svg>
                  Update payment method
                </button>

                {/* View Billing History */}
                <button className="w-full py-3 px-6 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center">
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  View billing history
                </button>

                {/* Cancel Migrate Mate */}
                <button
                  onClick={handleCancelMembership}
                  className="w-full py-3 px-6 bg-white border border-gray-300 text-red-600 rounded-lg hover:bg-red-50 transition-colors flex items-center justify-center"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                  Cancel Migrate Mate
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Show cancellation flow when button is clicked */}
        {showCancellationFlow && (
          <CancellationFlow userId={userId} onBack={handleBack} />
        )}
      </div>
    </main>
  );
}