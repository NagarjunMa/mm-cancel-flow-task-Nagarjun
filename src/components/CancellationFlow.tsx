'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { markSubscriptionInactive } from '../lib/database';

interface CancellationFlowProps {
    userId: string;
    onComplete: () => void;
    onBack: () => void;
}

type FlowStep = 'initial' | 'job-found' | 'job-still-looking' | 'feedback' | 'immigration-lawyer' | 'immigration-lawyer-external' | 'visa-question' | 'visa-support' | 'completion' | 'completed';

interface JobDetails {
    foundWithMigrateMate: boolean | null;
    applicationsCount: string | null;
    companiesEmailed: string | null;
    companiesInterviewed: string | null;
}

const CancellationFlow: React.FC<CancellationFlowProps> = ({ userId, onComplete, onBack }) => {
    const [currentStep, setCurrentStep] = useState<FlowStep>('initial');
    const [jobDetails, setJobDetails] = useState<JobDetails>({
        foundWithMigrateMate: null,
        applicationsCount: null,
        companiesEmailed: null,
        companiesInterviewed: null
    });
    const [feedback, setFeedback] = useState('');
    const [visaQuestionAnswered, setVisaQuestionAnswered] = useState<boolean | null>(null);
    const [visaType, setVisaType] = useState('');

    // Load saved data from localStorage on component mount
    React.useEffect(() => {
        const savedData = localStorage.getItem(`cancellationFlow_${userId}`);
        if (savedData) {
            try {
                const parsed = JSON.parse(savedData);
                if (parsed.jobDetails) setJobDetails(parsed.jobDetails);
                if (parsed.feedback) setFeedback(parsed.feedback);
                if (parsed.visaQuestionAnswered !== undefined) setVisaQuestionAnswered(parsed.visaQuestionAnswered);
                if (parsed.visaType) setVisaType(parsed.visaType);
                if (parsed.currentStep) setCurrentStep(parsed.currentStep);
            } catch (error) {
                console.error('Error parsing saved data:', error);
            }
        }
    }, [userId]);

    // Save data to localStorage whenever it changes
    React.useEffect(() => {
        const dataToSave = {
            jobDetails,
            feedback,
            visaQuestionAnswered,
            visaType,
            currentStep,
            timestamp: Date.now()
        };
        localStorage.setItem(`cancellationFlow_${userId}`, JSON.stringify(dataToSave));
    }, [jobDetails, feedback, visaQuestionAnswered, visaType, currentStep, userId]);

    // Clear saved data when flow completes
    const clearSavedData = () => {
        localStorage.removeItem(`cancellationFlow_${userId}`);
    };

    const handleJobStatusSelect = (status: 'found' | 'still-looking') => {
        if (status === 'found') {
            setCurrentStep('job-found');
        } else {
            setCurrentStep('job-still-looking');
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
        onComplete();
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
        onComplete();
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
            case 'initial':
                onBack();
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
                        <h2 className="text-lg font-semibold text-gray-900">Subscription Cancellation</h2>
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
                <div className="flex flex-col lg:flex-row">
                    {/* Left Section - Dynamic Content */}
                    {renderStepContent()}

                    {/* Right Section - Image */}
                    <div className="flex-1 lg:block hidden">
                        <div className="h-full relative overflow-hidden">
                            <div className="absolute inset-0 m-4 bg-white rounded-lg shadow-lg">
                                <Image
                                    src="/empire-state-compressed.jpg"
                                    alt="New York City skyline at twilight with Empire State Building"
                                    fill
                                    className="object-cover rounded-lg"
                                    priority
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
