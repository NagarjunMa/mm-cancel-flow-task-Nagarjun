'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { markSubscriptionInactive, assignAndPersistVariant, getUserSubscription } from '../lib/database';

interface CancellationFlowProps {
    userId: string;
    onBack: () => void;
}

type FlowStep = 'initial' | 'job-found' | 'job-still-looking' | 'feedback' | 'downsell' | 'downsell-accepted' | 'downsell-job-listings' | 'downsell-feedback' | 'step-c1' | 'step-c2' | 'step-d' | 'immigration-lawyer' | 'immigration-lawyer-external' | 'visa-question' | 'visa-support' | 'completion' | 'completed';

interface JobDetails {
    foundWithMigrateMate: boolean | null;
    applicationsCount: string | null;
    companiesEmailed: string | null;
    companiesInterviewed: string | null;
}

const CancellationFlow: React.FC<CancellationFlowProps> = ({ userId, onBack }) => {
    const [currentStep, setCurrentStep] = useState<FlowStep>('initial');
    const [jobDetails, setJobDetails] = useState<JobDetails>({
        foundWithMigrateMate: null,
        applicationsCount: '',
        companiesEmailed: '',
        companiesInterviewed: ''
    });
    const [feedback, setFeedback] = useState('');
    const [visaQuestionAnswered, setVisaQuestionAnswered] = useState<boolean | null>(null);
    const [visaType, setVisaType] = useState<string>('');
    const [downsellVariant, setDownsellVariant] = useState<'A' | 'B' | null>(null);
    const [cancellationReason, setCancellationReason] = useState<string>('');
    const [cancellationReasonInput, setCancellationReasonInput] = useState<string>('');

    // Load saved data from localStorage on component mount
    React.useEffect(() => {
        const savedData = localStorage.getItem(`cancellationFlow_${userId}`);
        if (savedData) {
            try {
                const parsed = JSON.parse(savedData);
                if (parsed.currentStep) setCurrentStep(parsed.currentStep);
                if (parsed.jobDetails) setJobDetails(parsed.jobDetails);
                if (parsed.feedback) setFeedback(parsed.feedback);
                if (parsed.visaQuestionAnswered !== null) setVisaQuestionAnswered(parsed.visaQuestionAnswered);
                if (parsed.visaType) setVisaType(parsed.visaType);
                if (parsed.downsellVariant) setDownsellVariant(parsed.downsellVariant);
                if (parsed.cancellationReason) setCancellationReason(parsed.cancellationReason);
                if (parsed.cancellationReasonInput) setCancellationReasonInput(parsed.cancellationReasonInput);
            } catch (error) {
                console.error('Error parsing saved data:', error);
            }
        }
    }, [userId]);

    // Save data to localStorage whenever it changes
    React.useEffect(() => {
        const dataToSave = {
            currentStep,
            jobDetails,
            feedback,
            visaQuestionAnswered,
            visaType,
            downsellVariant,
            cancellationReason,
            cancellationReasonInput
        };
        localStorage.setItem(`cancellationFlow_${userId}`, JSON.stringify(dataToSave));
    }, [currentStep, jobDetails, feedback, visaQuestionAnswered, visaType, downsellVariant, cancellationReason, userId, cancellationReasonInput]);

    // Clear saved data when flow completes
    const clearSavedData = () => {
        localStorage.removeItem(`cancellationFlow_${userId}`);
    };

    const handleJobStatusSelect = async (status: 'found' | 'still-looking') => {
        if (status === 'found') {
            setCurrentStep('job-found');
        } else {
            // For users still looking, assign A/B variant and route to appropriate step
            try {
                console.log('Fetching subscription for user:', userId);
                // First get the user's actual subscription
                const subscriptionResponse = await getUserSubscription(userId);
                console.log('Subscription response:', subscriptionResponse);

                if (subscriptionResponse.success && subscriptionResponse.data) {
                    console.log('Using subscription ID:', subscriptionResponse.data.id);
                    const variant = await assignAndPersistVariant(userId, subscriptionResponse.data.id);
                    console.log('Assigned variant:', variant);
                    setDownsellVariant(variant);

                    // Route based on variant
                    if (variant === 'A') {
                        setCurrentStep('downsell'); // Variant A: Show offer
                    } else {
                        setCurrentStep('downsell-feedback'); // Variant B: Show feedback form
                    }
                } else {
                    console.error('Failed to get user subscription:', subscriptionResponse.error);
                    // Fallback to variant A
                    setDownsellVariant('A');
                    setCurrentStep('downsell');
                }
            } catch (error) {
                console.error('Error in handleJobStatusSelect:', error);
                // Fallback to variant A
                setDownsellVariant('A');
                setCurrentStep('downsell');
            }
        }
    };

    const handleMigrateMateUsageSelect = (foundWithMigrateMate: boolean) => {
        setJobDetails(prev => ({ ...prev, foundWithMigrateMate }));
        // Don't go directly to Step 3 - wait for Step 2b completion
    };

    const handleVisaQuestionResponse = (hasLawyer: boolean) => {
        setVisaQuestionAnswered(hasLawyer);
        setCurrentStep('visa-question');
    };

    const handleCompleteCancellation = async () => {
        // Mark subscription as inactive in the database
        try {
            await markSubscriptionInactive(userId);
            console.log('Subscription marked as inactive for user:', userId);
        } catch (error) {
            console.error('Error marking subscription inactive:', error);
        }

        // Clear saved data and close modal
        clearSavedData();
        onBack();
    };

    const handleJobDetailUpdate = (field: keyof JobDetails, value: string) => {
        setJobDetails(prev => ({ ...prev, [field]: value }));
    };

    const handleContinueFromJobDetails = () => {
        setCurrentStep('feedback'); // Go to Step 2b (feedback)
    };

    const handleFeedbackContinue = () => {
        // Check the MigrateMate usage response from Step 2a to determine routing
        if (jobDetails.foundWithMigrateMate === true) {
            setCurrentStep('immigration-lawyer'); // Go to Step 3a for MigrateMate users
        } else {
            setCurrentStep('immigration-lawyer-external'); // Go to Step 3c for non-MigrateMate users
        }
    };

    const handleDownsellResponse = (accepted: boolean) => {
        // This function is no longer needed as downsell is removed
    };

    const handleComplete = () => {
        clearSavedData(); // Clear saved data when flow completes
        onBack();
    };

    const canContinueFromJobDetails = () => {
        return jobDetails.foundWithMigrateMate !== null &&
            jobDetails.applicationsCount &&
            jobDetails.companiesEmailed &&
            jobDetails.companiesInterviewed;
    };

    const canContinueFromFeedback = () => {
        return feedback.trim().length > 0;
    };

    const handleBack = () => {
        switch (currentStep) {
            case 'completed':
                setCurrentStep('completion');
                break;
            case 'completion':
                setCurrentStep('visa-support');
                break;
            case 'visa-support':
                setCurrentStep('visa-question');
                break;
            case 'visa-question':
                // Go back to the appropriate immigration lawyer step
                if (jobDetails.foundWithMigrateMate === true) {
                    setCurrentStep('immigration-lawyer'); // Step 3a
                } else {
                    setCurrentStep('immigration-lawyer-external'); // Step 3c
                }
                break;
            case 'immigration-lawyer':
            case 'immigration-lawyer-external':
                // Go back to feedback step
                setCurrentStep('feedback');
                break;
            case 'feedback':
                // Go back to job details
                setCurrentStep('job-found');
                break;
            case 'job-found':
            case 'job-still-looking':
                setCurrentStep('initial');
                break;
            case 'downsell':
                // Go back to initial step
                setCurrentStep('initial');
                break;
            case 'downsell-feedback':
                // Go back to initial step
                setCurrentStep('initial');
                break;
            case 'downsell-accepted':
                // Go back to downsell step
                setCurrentStep('downsell');
                break;
            case 'downsell-job-listings':
                // Go back to downsell accepted step
                setCurrentStep('downsell-accepted');
                break;
            case 'initial':
                onBack();
                break;
            case 'step-c1':
                // Go back to previous step (could be downsell-feedback or another step)
                setCurrentStep('downsell-feedback');
                break;
            case 'step-c2':
                setCurrentStep('step-c1');
                break;
            case 'step-d':
                setCurrentStep('step-c2');
                break;
            default:
                onBack();
        }
    };

    const handleClose = () => {
        onBack();
    };

    const renderStepContent = () => {
        switch (currentStep) {
            case 'initial':
                return (
                    <div className="flex-1 p-8 flex flex-col justify-center">
                        <div className="max-w-md mx-auto lg:mx-0">
                            {/* Main Heading */}
                            <div className="mb-8">
                                <h1 className="text-4xl font-bold text-gray-900 mb-2">
                                    Hey mate,
                                </h1>
                                <h2 className="text-4xl font-bold text-gray-900 mb-2">
                                    Quick one before you go.
                                </h2>
                                <h3 className="text-4xl font-bold italic text-gray-900">
                                    Have you found a job yet?
                                </h3>
                            </div>

                            {/* Description */}
                            <p className="text-lg text-gray-600 mb-12 leading-relaxed">
                                Whatever your answer, we just want to help you take the next step. With visa support, or by hearing how we can do better.
                            </p>

                            {/* Action Buttons */}
                            <div className="space-y-4">
                                <button
                                    onClick={() => handleJobStatusSelect('found')}
                                    className="w-full py-4 px-6 border border-gray-300 rounded-lg text-gray-900 font-semibold text-lg hover:border-gray-400 hover:bg-gray-50 transition-all duration-200"
                                >
                                    Yes, I've found a job
                                </button>
                                <button
                                    onClick={() => handleJobStatusSelect('still-looking')}
                                    className="w-full py-4 px-6 border border-gray-300 rounded-lg text-gray-900 font-semibold text-lg hover:border-gray-400 hover:bg-gray-50 transition-all duration-200"
                                >
                                    Not yet - I'm still looking
                                </button>
                            </div>
                        </div>
                    </div>
                );

            case 'job-found':
                return (
                    <div className="flex-1 p-8 flex flex-col justify-center">
                        <div className="max-w-md mx-auto lg:mx-0">
                            {/* Title */}
                            <div className="mb-6">
                                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                                    Congrats on the new role! 🎉
                                </h1>
                            </div>

                            {/* First Question */}
                            <div className="mb-4">
                                <label className="block text-lg font-medium text-gray-900 mb-4">
                                    Did you find this job with MigrateMate?*
                                </label>
                                <div className="grid grid-cols-2 gap-4">
                                    <button
                                        onClick={() => handleMigrateMateUsageSelect(true)}
                                        className={`p-4 text-center border-2 rounded-lg transition-colors text-lg font-semibold ${jobDetails.foundWithMigrateMate === true
                                            ? 'border-blue-500 bg-blue-50 text-blue-900'
                                            : 'border-gray-300 text-gray-900 hover:border-gray-400'
                                            }`}
                                    >
                                        Yes
                                    </button>
                                    <button
                                        onClick={() => handleMigrateMateUsageSelect(false)}
                                        className={`p-4 text-center border-2 rounded-lg transition-colors text-lg font-semibold ${jobDetails.foundWithMigrateMate === false
                                            ? 'border-blue-500 bg-blue-50 text-blue-900'
                                            : 'border-gray-300 text-gray-900 hover:border-gray-400'
                                            }`}
                                    >
                                        No
                                    </button>
                                </div>
                            </div>

                            {/* Additional Questions */}
                            <div className="space-y-4 mb-6">
                                <div>
                                    <label className="block text-lg font-medium text-gray-900 mb-3">
                                        How many roles did you apply for through Migrate Mate?*
                                    </label>
                                    <div className="grid grid-cols-4 gap-2">
                                        {['0', '1-5', '6-20', '20+'].map((option) => (
                                            <button
                                                key={option}
                                                onClick={() => handleJobDetailUpdate('applicationsCount', option)}
                                                className={`p-3 text-center border-2 rounded-lg transition-colors font-medium ${jobDetails.applicationsCount === option
                                                    ? 'border-blue-500 bg-blue-50 text-blue-900'
                                                    : 'border-gray-300 text-gray-900 hover:border-gray-400'
                                                    }`}
                                            >
                                                {option}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-lg font-medium text-gray-900 mb-3">
                                        How many companies did you email directly?*
                                    </label>
                                    <div className="grid grid-cols-4 gap-2">
                                        {['0', '1-5', '6-20', '20+'].map((option) => (
                                            <button
                                                key={option}
                                                onClick={() => handleJobDetailUpdate('companiesEmailed', option)}
                                                className={`p-3 text-center border-2 rounded-lg transition-colors font-medium ${jobDetails.companiesEmailed === option
                                                    ? 'border-blue-500 bg-blue-50 text-blue-900'
                                                    : 'border-gray-300 text-gray-900 hover:border-gray-400'
                                                    }`}
                                            >
                                                {option}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-lg font-medium text-gray-900 mb-3">
                                        How many different companies did you interview with?*
                                    </label>
                                    <div className="grid grid-cols-4 gap-2">
                                        {['0', '1-2', '3-5', '5+'].map((option) => (
                                            <button
                                                key={option}
                                                onClick={() => handleJobDetailUpdate('companiesInterviewed', option)}
                                                className={`p-3 text-center border-2 rounded-lg transition-colors font-medium ${jobDetails.companiesInterviewed === option
                                                    ? 'border-blue-500 bg-blue-50 text-blue-900'
                                                    : 'border-gray-300 text-gray-900 hover:border-gray-400'
                                                    }`}
                                            >
                                                {option}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Continue Button */}
                            <button
                                onClick={handleContinueFromJobDetails}
                                disabled={!canContinueFromJobDetails()}
                                className={`w-full py-4 px-6 rounded-lg font-semibold text-lg transition-colors ${canContinueFromJobDetails()
                                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                    }`}
                            >
                                Continue
                            </button>
                        </div>
                    </div>
                );

            case 'job-still-looking':
                return (
                    <div className="flex-1 p-8 flex flex-col justify-center">
                        <div className="max-w-md mx-auto lg:mx-0">
                            {/* Title */}
                            <div className="mb-6">
                                <h1 className="text-4xl font-bold text-gray-900 mb-2">
                                    We're here to help!
                                </h1>
                                <p className="text-lg text-gray-600">
                                    Let's understand your situation better so we can provide the right support.
                                </p>
                            </div>

                            {/* Questions for those still looking */}
                            <div className="space-y-4 mb-6">
                                <div>
                                    <label className="block text-lg font-medium text-gray-900 mb-3">
                                        How many applications have you submitted?*
                                    </label>
                                    <div className="grid grid-cols-4 gap-2">
                                        {['0', '1-5', '6-20', '20+'].map((option) => (
                                            <button
                                                key={option}
                                                onClick={() => handleJobDetailUpdate('applicationsCount', option)}
                                                className={`p-3 text-center border-2 rounded-lg transition-colors font-medium ${jobDetails.applicationsCount === option
                                                    ? 'border-blue-500 bg-blue-50 text-blue-900'
                                                    : 'border-gray-300 text-gray-900 hover:border-gray-400'
                                                    }`}
                                            >
                                                {option}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-lg font-medium text-gray-900 mb-3">
                                        How many companies have you contacted?*
                                    </label>
                                    <div className="grid grid-cols-4 gap-2">
                                        {['0', '1-5', '6-20', '20+'].map((option) => (
                                            <button
                                                key={option}
                                                onClick={() => handleJobDetailUpdate('companiesEmailed', option)}
                                                className={`p-3 text-center border-2 rounded-lg transition-colors font-medium ${jobDetails.companiesEmailed === option
                                                    ? 'border-blue-500 bg-blue-50 text-blue-900'
                                                    : 'border-gray-300 text-gray-900 hover:border-gray-400'
                                                    }`}
                                            >
                                                {option}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-lg font-medium text-gray-900 mb-3">
                                        How many interviews have you had?*
                                    </label>
                                    <div className="grid grid-cols-4 gap-2">
                                        {['0', '1-2', '3-5', '5+'].map((option) => (
                                            <button
                                                key={option}
                                                onClick={() => handleJobDetailUpdate('companiesInterviewed', option)}
                                                className={`p-3 text-center border-2 rounded-lg transition-colors font-medium ${jobDetails.companiesInterviewed === option
                                                    ? 'border-blue-500 bg-blue-50 text-blue-900'
                                                    : 'border-gray-300 text-gray-900 hover:border-gray-400'
                                                    }`}
                                            >
                                                {option}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Continue Button */}
                            <button
                                onClick={handleContinueFromJobDetails}
                                disabled={!canContinueFromJobDetails()}
                                className={`w-full py-4 px-6 rounded-lg font-semibold text-lg transition-colors ${canContinueFromJobDetails()
                                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                    }`}
                            >
                                Continue
                            </button>
                        </div>
                    </div>
                );

            case 'feedback':
                return (
                    <div className="flex-1 p-8 flex flex-col justify-center">
                        <div className="max-w-md mx-auto lg:mx-0">
                            {/* Title */}
                            <div className="mb-6">
                                <h1 className="text-4xl font-bold text-gray-900 mb-2">
                                    What's one thing you wish we could've helped you with?
                                </h1>
                                <p className="text-lg text-gray-600">
                                    Your feedback helps us improve our services.
                                </p>
                            </div>

                            {/* Feedback Textarea */}
                            <div className="mb-6">
                                <textarea
                                    value={feedback}
                                    onChange={(e) => setFeedback(e.target.value)}
                                    placeholder="Share your thoughts..."
                                    className="w-full p-4 border-2 border-gray-300 rounded-lg text-lg text-gray-900 placeholder-gray-500 focus:border-blue-500 focus:outline-none"
                                    rows={4}
                                />
                            </div>

                            {/* Continue Button */}
                            <button
                                onClick={handleFeedbackContinue}
                                disabled={!canContinueFromFeedback()}
                                className={`w-full py-4 px-6 rounded-lg font-semibold text-lg transition-colors ${canContinueFromFeedback()
                                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                    }`}
                            >
                                Continue
                            </button>
                        </div>
                    </div>
                );

            case 'downsell':
                return (
                    <div className="flex-1 p-8 flex flex-col justify-center">
                        <div className="max-w-md mx-auto lg:mx-0">
                            {/* Main Heading */}
                            <div className="mb-6">
                                <h1 className="text-4xl font-bold text-gray-900 mb-2">
                                    We built this to help you land the job, this makes it a little easier.
                                </h1>
                                <p className="text-lg text-gray-600">
                                    We've been there and we're here to help you.
                                </p>
                            </div>

                            {/* Offer Box */}
                            <div className="mb-6 p-6 bg-purple-100 rounded-lg border border-purple-200">
                                <div className="text-center">
                                    <h2 className="text-2xl font-bold text-purple-900 mb-3">
                                        Here's 50% off until you find a job.
                                    </h2>
                                    <div className="mb-4">
                                        <span className="text-3xl font-bold text-purple-900">$12.50</span>
                                        <span className="text-lg text-purple-700">/month</span>
                                        <div className="text-sm text-gray-500 line-through">$25/month</div>
                                    </div>
                                    <button
                                        onClick={() => setCurrentStep('downsell-accepted')}
                                        className="w-full py-4 px-6 bg-green-600 text-white rounded-lg font-semibold text-lg hover:bg-green-700 transition-colors mb-3"
                                    >
                                        Get 50% off
                                    </button>
                                    <p className="text-xs text-gray-500">
                                        You won't be charged until your next billing date
                                    </p>
                                </div>
                            </div>

                            {/* Decline Option */}
                            <button
                                onClick={handleCompleteCancellation}
                                className="w-full py-4 px-6 border-2 border-gray-300 text-gray-700 rounded-lg font-semibold text-lg hover:border-gray-400 hover:bg-gray-50 transition-colors"
                            >
                                No thanks
                            </button>
                        </div>
                    </div>
                );

            case 'downsell-accepted':
                return (
                    <div className="flex-1 p-8 flex flex-col justify-center">
                        <div className="max-w-md mx-auto lg:mx-0">
                            {/* Main Heading */}
                            <div className="mb-6">
                                <h1 className="text-4xl font-bold text-gray-900 mb-2">
                                    Great choice, mate!
                                </h1>
                                <p className="text-lg text-gray-600">
                                    You're still on the path to your dream role.{' '}
                                    <span className="text-purple-600 font-semibold">
                                        Let's make it happen together!
                                    </span>
                                </p>
                            </div>

                            {/* Subscription Details */}
                            <div className="mb-8 space-y-2 text-sm text-gray-500">
                                <p>You've got XX days left on your current plan.</p>
                                <p>Starting from XX date, your monthly payment will be $12.50.</p>
                                <p>You can cancel anytime before then.</p>
                            </div>

                            {/* CTA Button */}
                            <button
                                onClick={() => setCurrentStep('downsell-job-listings')}
                                className="w-full py-4 px-6 bg-purple-600 text-white rounded-lg font-semibold text-lg hover:bg-purple-700 transition-colors"
                            >
                                Land your dream role
                            </button>
                        </div>
                    </div>
                );

            case 'immigration-lawyer':
                return (
                    <div className="flex-1 p-8 flex flex-col justify-center">
                        <div className="max-w-md mx-auto lg:mx-0">
                            {/* Title */}
                            <div className="mb-6">
                                <h1 className="text-4xl font-bold text-gray-900 mb-2">
                                    We helped you land the job, now let's help you secure your visa.
                                </h1>
                            </div>

                            {/* Immigration Lawyer Question */}
                            <div className="mb-6">
                                <label className="block text-lg font-medium text-gray-900 mb-4">
                                    Is your company providing an immigration lawyer to help with your visa?
                                </label>
                                <div className="space-y-3">
                                    <button
                                        onClick={() => handleVisaQuestionResponse(true)}
                                        className={`w-full p-4 text-left border-2 rounded-lg transition-colors text-lg font-medium ${visaQuestionAnswered === true
                                            ? 'border-blue-500 bg-blue-50 text-blue-900'
                                            : 'border-gray-300 text-gray-900 hover:border-gray-400'
                                            }`}
                                    >
                                        Yes
                                    </button>
                                    <button
                                        onClick={() => handleVisaQuestionResponse(false)}
                                        className={`w-full p-4 text-left border-2 rounded-lg transition-colors text-lg font-medium ${visaQuestionAnswered === false
                                            ? 'border-blue-500 bg-blue-50 text-blue-900'
                                            : 'border-gray-300 text-gray-900 hover:border-gray-400'
                                            }`}
                                    >
                                        No
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                );

            case 'immigration-lawyer-external':
                return (
                    <div className="flex-1 p-8 flex flex-col justify-center">
                        <div className="max-w-md mx-auto lg:mx-0">
                            {/* Title */}
                            <div className="mb-6">
                                <h1 className="text-4xl font-bold text-gray-900 mb-2">
                                    You landed the job!
                                </h1>
                                <h2 className="text-4xl font-bold italic text-gray-900 mb-2">
                                    That's what we live for.
                                </h2>
                                <p className="text-lg text-gray-600">
                                    Even if it wasn't through Migrate Mate, let us help get your visa sorted.
                                </p>
                            </div>

                            {/* Immigration Lawyer Question */}
                            <div className="mb-6">
                                <label className="block text-lg font-medium text-gray-900 mb-4">
                                    Is your company providing an immigration lawyer to help with your visa?
                                </label>
                                <div className="space-y-3">
                                    <button
                                        onClick={() => handleVisaQuestionResponse(true)}
                                        className={`w-full p-4 text-left border-2 rounded-lg transition-colors text-lg font-medium ${visaQuestionAnswered === true
                                            ? 'border-blue-500 bg-blue-50 text-blue-900'
                                            : 'border-gray-300 text-gray-900 hover:border-gray-400'
                                            }`}
                                    >
                                        Yes
                                    </button>
                                    <button
                                        onClick={() => handleVisaQuestionResponse(false)}
                                        className={`w-full p-4 text-left border-2 rounded-lg transition-colors text-lg font-medium ${visaQuestionAnswered === false
                                            ? 'border-blue-500 bg-blue-50 text-blue-900'
                                            : 'border-gray-300 text-gray-900 hover:border-gray-400'
                                            }`}
                                    >
                                        No
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                );

            case 'visa-question':
                return (
                    <div className="flex-1 p-8 flex flex-col justify-center">
                        <div className="max-w-md mx-auto lg:mx-0">
                            {/* Dynamic Title based on user's path */}
                            <div className="mb-6">
                                {jobDetails.foundWithMigrateMate === true ? (
                                    <h1 className="text-4xl font-bold text-gray-900 mb-2">
                                        We helped you land the job, now let's help you secure your visa.
                                    </h1>
                                ) : (
                                    <>
                                        <h1 className="text-4xl font-bold text-gray-900 mb-2">
                                            You landed the job!
                                        </h1>
                                        <h2 className="text-4xl font-bold italic text-gray-900 mb-2">
                                            That's what we live for.
                                        </h2>
                                        <p className="text-lg text-gray-600">
                                            Even if it wasn't through Migrate Mate, let us help get your visa sorted.
                                        </p>
                                    </>
                                )}
                            </div>

                            {/* Step 3b1: Yes Immigration Lawyer Path */}
                            {visaQuestionAnswered === true && (
                                <div className="mb-6">
                                    {/* Show the question from Step 3a/3c with Yes pre-selected */}
                                    <label className="block text-lg font-medium text-gray-900 mb-4">
                                        Is your company providing an immigration lawyer to help with your visa?
                                    </label>
                                    <div className="space-y-3 mb-6">
                                        <div className="flex items-center">
                                            <input
                                                type="radio"
                                                checked={true}
                                                readOnly
                                                className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500"
                                            />
                                            <label className="ml-3 text-lg font-medium text-gray-900">
                                                Yes
                                            </label>
                                        </div>
                                    </div>

                                    {/* Visa Type Question */}
                                    <label className="block text-lg font-medium text-gray-900 mb-3">
                                        What visa will you be applying for?*
                                    </label>
                                    <input
                                        type="text"
                                        value={visaType}
                                        onChange={(e) => setVisaType(e.target.value)}
                                        placeholder="e.g., H1B, O-1, L-1, etc."
                                        className="w-full p-3 border-2 border-gray-300 rounded-lg text-lg text-gray-900 placeholder-gray-500 focus:border-blue-500 focus:outline-none"
                                    />
                                </div>
                            )}

                            {/* Step 3b2/3d2: No Immigration Lawyer Path */}
                            {visaQuestionAnswered === false && (
                                <div className="mb-6">
                                    {/* Show the question from Step 3a/3c with No pre-selected */}
                                    <label className="block text-lg font-medium text-gray-900 mb-4">
                                        Is your company providing an immigration lawyer to help with your visa?
                                    </label>
                                    <div className="space-y-3 mb-4">
                                        <div className="flex items-center">
                                            <input
                                                type="radio"
                                                checked={true}
                                                readOnly
                                                className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500"
                                            />
                                            <label className="ml-3 text-lg font-medium text-gray-900">
                                                No
                                            </label>
                                        </div>
                                    </div>

                                    {/* Conditional Text - Different for Step 3b2 vs 3d2 */}
                                    <p className="text-lg text-gray-600 mb-4">
                                        {jobDetails.foundWithMigrateMate === true
                                            ? "We can connect you with one of our trusted partners." // Step 3b2 (MigrateMate users)
                                            : "We can connect you with one of our trusted partners." // Step 3d2 (external job finders) - same for now
                                        }
                                    </p>

                                    {/* Visa Type Question - Different wording for Step 3b2 vs 3d2 */}
                                    <label className="block text-lg font-medium text-gray-900 mb-3">
                                        {jobDetails.foundWithMigrateMate === true
                                            ? "Which visa would you like to apply for?*" // Step 3b2
                                            : "Which visa would you like to apply for?*" // Step 3d2 - same for now
                                        }
                                    </label>
                                    <input
                                        type="text"
                                        value={visaType}
                                        onChange={(e) => setVisaType(e.target.value)}
                                        placeholder={jobDetails.foundWithMigrateMate === true
                                            ? "e.g. H1B visa" // Step 3b2
                                            : "e.g. H1B visa" // Step 3d2 - same for now
                                        }
                                        className="w-full p-3 border-2 border-gray-300 rounded-lg text-lg text-gray-900 placeholder-gray-500 focus:border-blue-500 focus:outline-none"
                                    />
                                </div>
                            )}

                            {/* Continue Button */}
                            <button
                                onClick={() => {
                                    if (visaQuestionAnswered === true) {
                                        setCurrentStep('visa-support'); // Step 3b1/3d1 -> Step 4a
                                    } else {
                                        setCurrentStep('completion'); // Step 3b2/3d2 -> Step 4b
                                    }
                                }}
                                disabled={!visaType.trim()}
                                className={`w-full py-4 px-6 rounded-lg font-semibold text-lg transition-colors ${visaType.trim()
                                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                    }`}
                            >
                                Continue cancellation
                            </button>
                        </div>
                    </div>
                );

            case 'visa-support':
                return (
                    <div className="flex-1 p-8 flex flex-col justify-center">
                        <div className="max-w-md mx-auto lg:mx-0">
                            {/* Main Heading */}
                            <div className="mb-6">
                                <h1 className="text-4xl font-bold text-gray-900 mb-2">
                                    Your cancellation's all sorted, mate, no more charges.
                                </h1>
                            </div>

                            {/* Personalized Message Box */}
                            <div className="mb-8 p-6 bg-gray-100 rounded-lg">
                                <div className="flex items-start space-x-4">
                                    {/* Profile Picture */}
                                    <div className="flex-shrink-0">
                                        <img
                                            src="/mihailo-profile.jpeg"
                                            alt="Mihailo Bozic"
                                            className="w-12 h-12 rounded-full object-cover"
                                        />
                                    </div>

                                    {/* Message Content */}
                                    <div className="flex-1">
                                        <div className="mb-2">
                                            <h3 className="font-bold text-gray-900">Mihailo Bozic</h3>
                                            <p className="text-sm text-gray-600">mihailo@migratemate.co</p>
                                        </div>
                                        <div className="space-y-2 text-gray-700">
                                            <p>I'll be reaching out soon to help with the visa side of things.</p>
                                            <p>We've got your back, whether it's questions, paperwork, or just figuring out your options.</p>
                                            <p>Keep an eye on your inbox, I'll be in touch <span className="underline">shortly</span>.</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Finish Button */}
                            <button
                                onClick={handleCompleteCancellation}
                                className="w-full py-4 px-6 bg-purple-600 text-white rounded-lg font-semibold text-lg hover:bg-purple-700 transition-colors"
                            >
                                Finish
                            </button>
                        </div>
                    </div>
                );

            case 'completion':
                return (
                    <div className="flex-1 p-8 flex flex-col justify-center">
                        <div className="max-w-md mx-auto lg:mx-0 text-center">
                            {/* Success Icon */}
                            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            </div>

                            {/* Message */}
                            <h1 className="text-3xl font-bold text-gray-900 mb-4">
                                All done, your cancellation's been processed.
                            </h1>
                            <p className="text-lg text-gray-600 mb-8">
                                We're stoked to hear you've landed a job and sorted your visa. Big congrats from the team. 🙌
                            </p>

                            {/* Finish Button */}
                            <button
                                onClick={handleCompleteCancellation}
                                className="w-full py-4 px-6 bg-purple-600 text-white rounded-lg font-semibold text-lg hover:bg-purple-700 transition-colors"
                            >
                                Finish
                            </button>
                        </div>
                    </div>
                );

            case 'completed':
                return (
                    <div className="flex-1 p-8 flex flex-col justify-center">
                        <div className="max-w-md mx-auto lg:mx-0 text-center">
                            {/* Success Icon */}
                            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            </div>

                            {/* Message */}
                            <h1 className="text-3xl font-bold text-gray-900 mb-4">
                                {/* Welcome Back! */}
                                Cancellation Confirmed
                            </h1>
                            <p className="text-lg text-gray-600 mb-8">
                                {/* Your subscription has been updated. Thank you for staying with us! */}
                                Your subscription will be cancelled at the end of your current billing period. We're sorry to see you go.
                            </p>

                            {/* Complete Button */}
                            <button
                                onClick={handleComplete}
                                className="w-full py-4 px-6 bg-blue-600 text-white rounded-lg font-semibold text-lg hover:bg-blue-700 transition-colors"
                            >
                                {/* Continue to Dashboard */}
                                Return to Profile
                            </button>
                        </div>
                    </div>
                );

            case 'downsell-job-listings':
                return (
                    <div className="p-3">
                        <div className="w-full">
                            {/* Main Heading */}
                            <div className="mb-6">
                                <h1 className="text-4xl font-bold text-gray-900 mb-2">
                                    Awesome — we've pulled together a few roles that seem like a great fit for you.
                                </h1>
                                <p className="text-lg text-gray-600">
                                    Take a look and see what sparks your interest.
                                </p>
                            </div>

                            {/* Job Listing Card */}
                            <div className="mb-4 bg-white rounded-lg border border-gray-200 p-2 shadow-sm">
                                {/* Job Header */}
                                <div className="mb-3">
                                    {/* Job Title, Location, and Attributes on same line */}
                                    <div className="flex items-center space-x-4 mb-2">
                                        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
                                            R
                                        </div>
                                        <div className="flex items-center justify-between space-x-2 w-full">
                                            <div>
                                                <h3 className="text-base font-bold text-gray-900">Automation Controls Engineer</h3>
                                                <p className="text-gray-600 text-xs">Randstad USA • Memphis, Tennessee</p>
                                            </div>
                                            <div className="flex  space-x-1">
                                                {['Full Time', 'Associate', "Bachelor's", 'On-Site'].map((attr) => (
                                                    <span key={attr} className="bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded-full">
                                                        {attr}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    {/* NEW JOB tag below title and image */}
                                    <div className="flex justify-start ml-11">
                                        <span className="bg-green-100 text-green-800 text-xs font-medium px-2 py-1 rounded-full">
                                            NEW JOB
                                        </span>
                                    </div>
                                </div>

                                {/* Salary and Visa Sponsorship - Side by side */}
                                <div className="flex mb-3">
                                    {/* Salary */}
                                    <div className="flex-1">
                                        <p className="text-sm font-semibold text-gray-900">$150,000/yr - $170,000/yr</p>
                                    </div>

                                    {/* Visa Sponsorship */}
                                    <div className="flex-1 w-full flex flex-col">
                                        <p className=" text-gray-900 mb-2 text-xs">Visas sponsored by company in the last year</p>
                                        <div className="flex space-x-4 text-xs text-gray-600">
                                            <div className="text-center">
                                                <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full border border-gray-200 whitespace-nowrap">Green Card (205)</span>
                                            </div>
                                            <div className="text-center">
                                                <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full border border-gray-200 whitespace-nowrap">AU E-3</span>
                                            </div>
                                            <div className="text-center">
                                                <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full border border-gray-200 whitespace-nowrap">CA/MX TN</span>
                                            </div>
                                            <div className="text-center">
                                                <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full border border-gray-200 whitespace-nowrap">OPT</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Job Description */}
                                <div className="mb-3">
                                    <p className="text-gray-700 text-xs leading-relaxed">
                                        The Electrical Automation Controls Engineer will design, implement, and maintain industrial automation systems, specializing in PLC programming using Siemens TIA Portal. The ideal candidate should have a Bachelor's degree in Electrical Engineering and at least 4 years of industrial automation experience. This role offers autonomy and is ideal for someone seeking growth in a supportive company. Key benefits include comprehensive healthcare and retirement plans.
                                    </p>
                                </div>

                                {/* Company Visa Contact */}
                                <div className="mb-3 p-2 bg-gray-50 rounded-lg">
                                    <p className="text-xs text-gray-600">
                                        <span className="font-medium">Company visa contact:</span> barbara.tuck@randstadusa.com
                                    </p>
                                </div>

                                {/* Action Buttons */}
                                <div className="flex space-x-3">
                                    <button className="w-28 py-2 px-3 border-2 border-purple-600 text-purple-600 rounded-lg font-semibold text-sm hover:bg-purple-50 transition-colors">
                                        Save Job
                                    </button>
                                    <button className="w-28 py-2 px-3 bg-purple-600 text-white rounded-lg font-semibold text-sm hover:bg-purple-700 transition-colors">
                                        Apply
                                    </button>
                                </div>
                            </div>

                            {/* Bottom CTA Button - Now properly visible */}
                            <button
                                onClick={handleCompleteCancellation}
                                className="w-full py-4 px-6 bg-purple-600 text-white rounded-lg font-semibold text-lg hover:bg-purple-700 transition-colors"
                            >
                                Land your dream role
                            </button>
                        </div>
                    </div>
                );

            case 'downsell-feedback':
                return (
                    <div className="p-8">
                        <div className="max-w-md mx-auto lg:mx-0">
                            {/* Main Heading */}
                            <div className="mb-8">
                                <h1 className="text-4xl font-bold text-gray-900 mb-2">
                                    Help us understand how you were using Migrate Mate.
                                </h1>

                                {/* Red Prompt Message - Only show if user hasn't completed all questions */}
                                {(!jobDetails.applicationsCount || !jobDetails.companiesEmailed || !jobDetails.companiesInterviewed) && (
                                    <div className="text-red-600 text-sm mt-2">
                                        <p>Mind letting us know why you're cancelling?</p>
                                        <p>It helps us understand your experience and improve the platform.*</p>
                                    </div>
                                )}
                            </div>

                            {/* Feedback Questions */}
                            <div className="space-y-6 mb-8">
                                {/* Question 1 */}
                                <div>
                                    <label className="block text- font-medium text-gray-900 mb-3">
                                        How many roles did you apply for through Migrate Mate?
                                    </label>
                                    <div className="grid grid-cols-4 gap-2">
                                        {['0', '1-5', '6-20', '20+'].map((option) => (
                                            <button
                                                key={option}
                                                onClick={() => handleJobDetailUpdate('applicationsCount', option)}
                                                className={`p-3 text-center border-2 rounded-lg transition-colors font-medium ${jobDetails.applicationsCount === option
                                                    ? 'border-purple-500 bg-purple-500 text-white'
                                                    : 'border-gray-300 text-gray-900 hover:border-gray-400'
                                                    }`}
                                            >
                                                {option}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Question 2 */}
                                <div>
                                    <label className="block text-base font-medium text-gray-900 mb-3">
                                        How many companies did you email directly?
                                    </label>
                                    <div className="grid grid-cols-4 gap-2">
                                        {['0', '1-5', '6-20', '20+'].map((option) => (
                                            <button
                                                key={option}
                                                onClick={() => handleJobDetailUpdate('companiesEmailed', option)}
                                                className={`p-3 text-center border-2 rounded-lg transition-colors font-medium ${jobDetails.companiesEmailed === option
                                                    ? 'border-purple-500 bg-purple-500 text-white'
                                                    : 'border-gray-300 text-gray-900 hover:border-gray-400'
                                                    }`}
                                            >
                                                {option}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Question 3 */}
                                <div>
                                    <label className="block text-base font-medium text-gray-900 mb-3">
                                        How many different companies did you interview with?
                                    </label>
                                    <div className="grid grid-cols-4 gap-2">
                                        {['0', '1-2', '3-5', '5+'].map((option) => (
                                            <button
                                                key={option}
                                                onClick={() => handleJobDetailUpdate('companiesInterviewed', option)}
                                                className={`p-3 text-center border-2 rounded-lg transition-colors font-medium ${jobDetails.companiesInterviewed === option
                                                    ? 'border-purple-500 bg-purple-500 text-white'
                                                    : 'border-gray-300 text-gray-900 hover:border-gray-400'
                                                    }`}
                                            >
                                                {option}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="space-y-4">
                                {/* Discount Offer Button */}
                                <button
                                    onClick={() => setCurrentStep('downsell-accepted')}
                                    className="w-full py-4 px-6 bg-green-600 text-white rounded-lg font-semibold text-lg hover:bg-green-700 transition-colors border-2 border-blue-500"
                                >
                                    Get 50% off | $12.50 <span className="line-through">$25</span>
                                </button>

                                {/* Continue Button */}
                                <button
                                    onClick={() => setCurrentStep('step-c1')}
                                    className="w-full py-4 px-6 bg-red-600 text-white rounded-lg font-semibold text-lg hover:bg-red-700 transition-colors"
                                >
                                    Continue
                                </button>
                            </div>
                        </div>
                    </div>
                );

            case 'step-c1':
                return (
                    <div className="p-8">
                        <div className="max-w-md mx-auto lg:mx-0">
                            {/* Main Question */}
                            <div className="mb-8">
                                <h1 className="text-4xl font-bold text-gray-900 mb-2">
                                    What's the main reason for cancelling?
                                </h1>

                                {/* Instruction */}
                                <p className="text-lg text-gray-700 mb-4">
                                    Please take a minute to let us know why:
                                </p>

                                {/* Red Error Message - Only show if no reason selected */}
                                {!cancellationReason && (
                                    <p className="text-red-600 text-sm mb-4">
                                        To help us understand your experience, please select a reason for cancelling*
                                    </p>
                                )}
                            </div>

                            {/* Cancellation Reason Options */}
                            <div className="space-y-4 mb-8">
                                {[
                                    'Too expensive',
                                    'Platform not helpful',
                                    'Not enough relevant jobs',
                                    'Decided not to move',
                                    'Other'
                                ].map((reason) => (
                                    <label key={reason} className="flex items-center space-x-3 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="cancellationReason"
                                            value={reason}
                                            checked={cancellationReason === reason}
                                            onChange={(e) => setCancellationReason(e.target.value)}
                                            className="w-4 h-4 text-purple-600 border-gray-300 focus:ring-purple-500"
                                        />
                                        <span className="text-lg text-gray-900">{reason}</span>
                                    </label>
                                ))}
                            </div>

                            {/* Action Buttons - Only show if a reason is selected */}
                            {cancellationReason ? (
                                <div className="space-y-4">
                                    {/* Continue Button - Route to Step C2 for details */}
                                    <button
                                        onClick={() => setCurrentStep('step-c2')}
                                        className="w-full py-4 px-6 bg-purple-600 text-white rounded-lg font-semibold text-lg hover:bg-purple-700 transition-colors"
                                    >
                                        Continue
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <p className="text-red-600 text-sm text-center">
                                        Please select a reason to continue
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                );

            case 'step-c2':
                return (
                    <div className="p-8">
                        <div className="max-w-md mx-auto lg:mx-0">
                            {/* Main Question */}
                            <div className="mb-8">
                                <h1 className="text-4xl font-bold text-gray-900 mb-2">
                                    What's the main reason?
                                </h1>

                                {/* Instruction */}
                                <p className="text-lg text-gray-700 mb-4">
                                    Please take a minute to let us know why:
                                </p>
                            </div>

                            {/* Cancellation Reason Options */}
                            <div className="space-y-4 mb-8">
                                {[
                                    'Too expensive',
                                    'Platform not helpful',
                                    'Not enough relevant jobs',
                                    'Decided not to move',
                                    'Other'
                                ].map((reason) => (
                                    <label key={reason} className="flex items-center space-x-3 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="cancellationReason"
                                            value={reason}
                                            checked={cancellationReason === reason}
                                            className="w-4 h-4 text-purple-600 border-gray-300 focus:ring-purple-500"
                                            readOnly
                                        />
                                        <span className="text-lg text-gray-900">{reason}</span>
                                    </label>
                                ))}
                            </div>

                            {/* Conditional Input Field */}
                            {cancellationReason === 'Too expensive' && (
                                <div className="mt-4">
                                    <div className="flex items-center space-x-2">
                                        <span className="text-gray-500">$</span>
                                        <input
                                            type="text"
                                            placeholder="0.00"
                                            value={cancellationReasonInput}
                                            onChange={(e) => setCancellationReasonInput(e.target.value)}
                                            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                        />
                                    </div>
                                    <p className="text-sm text-gray-600 mt-2">
                                        What would be the maximum you would be willing to pay?*
                                    </p>
                                </div>
                            )}

                            {cancellationReason === 'Platform not helpful' && (
                                <div className="mt-4">
                                    <p className="text-red-600 text-sm mb-2">
                                        What can we change to make the platform more helpful?*
                                    </p>
                                    <div className="relative">
                                        <textarea
                                            placeholder="Tell us more about how we can improve..."
                                            value={cancellationReasonInput}
                                            onChange={(e) => setCancellationReasonInput(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                            rows={4}
                                        />
                                        <div className="absolute bottom-2 right-2 text-xs text-gray-500">
                                            Min 25 characters ({cancellationReasonInput.length}/25)
                                        </div>
                                    </div>
                                </div>
                            )}

                            {cancellationReason === 'Not enough relevant jobs' && (
                                <div className="mt-4">
                                    <p className="text-red-600 text-sm mb-2">
                                        In which way can we make the jobs more relevant?*
                                    </p>
                                    <div className="relative">
                                        <textarea
                                            placeholder="What types of jobs are you looking for?"
                                            value={cancellationReasonInput}
                                            onChange={(e) => setCancellationReasonInput(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                            rows={4}
                                        />
                                        <div className="absolute bottom-2 right-2 text-xs text-gray-500">
                                            Min 25 characters ({cancellationReasonInput.length}/25)
                                        </div>
                                    </div>
                                </div>
                            )}

                            {cancellationReason === 'Decided not to move' && (
                                <div className="mt-4">
                                    <p className="text-red-600 text-sm mb-2">
                                        What changed for you to decide to not move?*
                                    </p>
                                    <div className="relative">
                                        <textarea
                                            placeholder="What changed your mind about moving?"
                                            value={cancellationReasonInput}
                                            onChange={(e) => setCancellationReasonInput(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                            rows={4}
                                        />
                                        <div className="absolute bottom-2 right-2 text-xs text-gray-500">
                                            Min 25 characters ({cancellationReasonInput.length}/25)
                                        </div>
                                    </div>
                                </div>
                            )}

                            {cancellationReason === 'Other' && (
                                <div className="mt-4">
                                    <p className="text-red-600 text-sm mb-2">
                                        What would have helped you the most?*
                                    </p>
                                    <div className="relative">
                                        <textarea
                                            placeholder="Please tell us more..."
                                            value={cancellationReasonInput}
                                            onChange={(e) => setCancellationReasonInput(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                            rows={4}
                                        />
                                        <div className="absolute bottom-2 right-2 text-xs text-gray-500">
                                            Min 25 characters ({cancellationReasonInput.length}/25)
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Action Buttons */}
                            <div className="space-y-4 mt-8">
                                {/* Check if input is valid */}
                                {((cancellationReason === 'Too expensive' && cancellationReasonInput.trim()) ||
                                    (cancellationReason !== 'Too expensive' && cancellationReasonInput.length >= 25)) ? (
                                    <>
                                        {/* Discount Offer Button */}
                                        <button
                                            onClick={() => setCurrentStep('step-d')}
                                            className="w-full py-4 px-6 bg-green-600 text-white rounded-lg font-semibold text-lg hover:bg-green-700 transition-colors border-2 border-blue-500"
                                        >
                                            Get 50% off | $12.50 <span className="line-through">$25</span>
                                        </button>

                                        {/* Complete Cancellation Button */}
                                        <button
                                            onClick={() => setCurrentStep('step-d')}
                                            className="w-full py-4 px-6 bg-gray-300 text-gray-700 rounded-lg font-semibold text-lg hover:bg-gray-400 transition-colors"
                                        >
                                            Complete cancellation
                                        </button>
                                    </>
                                ) : (
                                    <div className="text-center">
                                        <p className="text-red-600 text-sm">
                                            {cancellationReason === 'Too expensive'
                                                ? 'Please enter a price to continue'
                                                : 'Please provide at least 25 characters to continue'
                                            }
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                );

            case 'step-d':
                return (
                    <div className="p-8">
                        <div className="max-w-md mx-auto lg:mx-0">
                            {/* Main Heading */}
                            <div className="mb-8">
                                <h1 className="text-4xl font-bold text-gray-900 mb-2">
                                    Sorry to see you go, mate.
                                </h1>
                                <h2 className="text-4xl font-bold text-gray-900 mb-6">
                                    Thanks for being with us, and you're always welcome back.
                                </h2>
                            </div>

                            {/* Subscription Details */}
                            <div className="mb-8 space-y-4">
                                <p className="text-lg text-gray-700 leading-relaxed">
                                    Your subscription is set to end on <strong>{new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</strong>.
                                </p>
                                <p className="text-lg text-gray-700 leading-relaxed">
                                    You'll still have full access until then. No further charges after that.
                                </p>
                                <p className="text-lg text-gray-700 leading-relaxed">
                                    Changed your mind? You can reactivate anytime before your end date.
                                </p>
                            </div>

                            {/* Action Button */}
                            <div className="mt-8">
                                <button
                                    onClick={handleCompleteCancellation}
                                    className="w-full py-4 px-6 bg-purple-600 text-white rounded-lg font-semibold text-lg hover:bg-purple-700 transition-colors"
                                >
                                    Back to Jobs
                                </button>
                            </div>
                        </div>
                    </div>
                );

            default:
                return null;
        }
    };

    const getStepIndicator = () => {
        const stepOrder = ['initial', 'job-found', 'feedback', 'immigration-lawyer', 'immigration-lawyer-external', 'visa-question', 'visa-support', 'completion'];
        const currentStepIndex = stepOrder.indexOf(currentStep);

        if (currentStepIndex === -1) return null;

        const totalSteps = 3; // We now have 3 main phases
        let currentPhase = 1;

        if (currentStep === 'initial') currentPhase = 1;
        else if (['job-found', 'job-still-looking'].includes(currentStep)) currentPhase = 1;
        else if (['feedback'].includes(currentStep)) currentPhase = 2;
        else if (['immigration-lawyer', 'immigration-lawyer-external', 'visa-question'].includes(currentStep)) currentPhase = 3;
        else if (['visa-support', 'completion'].includes(currentStep)) currentPhase = 3;
        else if (currentStep === 'downsell') currentPhase = 1; // Downsell is Step 1 of 3
        else if (currentStep === 'downsell-accepted') currentPhase = 2; // Downsell accepted is Step 2 of 3
        else if (currentStep === 'downsell-job-listings') currentPhase = 3; // Job listings is Step 3 of 3
        else if (currentStep === 'downsell-feedback') currentPhase = 2; // Feedback is Step 2 of 3
        else if (currentStep === 'step-c1') currentPhase = 3; // Step C1 is Step 3 of 3
        else if (currentStep === 'step-c2') currentPhase = 3; // Step C2 is Step 3 of 3
        else if (currentStep === 'step-d') currentPhase = 3; // Step D is Step 3 of 3

        return (
            <div className="flex items-center space-x-2">
                <div className="flex space-x-1">
                    {[1, 2, 3].map((step) => (
                        <div
                            key={step}
                            className={`w-3 h-3 rounded-full ${step <= currentPhase ? 'bg-green-500' : 'bg-gray-300'
                                }`}
                        />
                    ))}
                </div>
                <span className="text-sm text-gray-600 font-medium">
                    Step {currentPhase} of {totalSteps}
                </span>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                    <button
                        onClick={handleBack}
                        className="flex items-center text-gray-600 hover:text-gray-800 transition-colors"
                    >
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        Back
                    </button>

                    <div className="text-center">
                        <h2 className="text-lg font-semibold text-gray-900">
                            {currentStep === 'downsell-accepted' ? 'Subscription' : 'Subscription Cancellation'}
                        </h2>
                        {getStepIndicator()}
                    </div>

                    <button
                        onClick={handleClose}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                        aria-label="Close"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Content */}
                <div className="flex h-full">
                    {/* Left Section - Dynamic Content */}
                    <div className="flex-1 overflow-y-auto">
                        {renderStepContent()}
                    </div>

                    {/* Right Section - Image */}
                    <div className="w-120 flex-shrink-0 hidden lg:block">
                        <div className="h-full p-4">
                            <div className="h-full bg-white rounded-lg shadow-lg overflow-hidden">
                                <Image
                                    src="/empire-state-compressed.jpg"
                                    alt="New York City skyline at twilight with Empire State Building"
                                    width={600}
                                    height={500}
                                    className="w-full h-full object-cover rounded-lg"
                                    priority
                                    quality={100}
                                    style={{ objectPosition: 'center 30%' }}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CancellationFlow;
