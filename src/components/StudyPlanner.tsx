import React, { useEffect, useState } from 'react';
import { Calendar, CheckSquare, FileText, ChevronDown } from '../icons';
import { fetchPlans, PlanDto } from '../api/actions';


interface StudyPlannerProps {
  onPlanSelect: (screen: string, plan?: PlanDto) => void;
}

const StudyPlanner: React.FC<StudyPlannerProps> = ({ onPlanSelect }) => {
  const [selectedPlan, setSelectedPlan] = useState<string>('');
  const [plans, setPlans] = useState<PlanDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);

  useEffect(() => {
    const loadPlans = async () => {
      try {
        setLoading(true);
        setError(null);
        const result = await fetchPlans();
        setPlans(result);
        console.log('Loaded plans from backend:', result);
      } catch (err) {
        console.error('Failed to load plans:', err);
        setError('Failed to load study plans. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    loadPlans();
  }, []);

  const handleGetStarted = () => {
    const planNameMap: Record<string, string> = {
      'curriculum': 'Curriculum',
      'select-study': 'Select Study',
      'max-flex': 'Max Flex',
    };

    const selectedPlanName = planNameMap[selectedPlan];
    const selectedPlanObj = plans.find(p => p.planName === selectedPlanName);

    switch (selectedPlan) {
      case 'curriculum':
        onPlanSelect('curriculum-setup', selectedPlanObj);
        break;
      case 'select-study':
        onPlanSelect('select-study-setup', selectedPlanObj);
        break;
      case 'max-flex':
        onPlanSelect('max-flex-setup', selectedPlanObj);
        break;
    }
  };

  // Helper function to get plan by name
  const getPlanByName = (planName: string) => {
    return plans.find(p => p.planName === planName);
  };

  // Get the actual plan data from backend
  const curriculumPlan = getPlanByName('Curriculum');
  const selectStudyPlan = getPlanByName('Select Study');
  const maxFlexPlan = getPlanByName('Max Flex');

  return (
    <div className="p-8 max-w-6xl mx-auto text-[rgb(var(--fg))]">
      <div className="flex items-center justify-between mb-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-premium bg-[rgb(var(--primary))]/10 flex items-center justify-center shadow-premium-sm">
            <Calendar className="text-[rgb(var(--primary))]" size={22} weight="duotone" />
          </div>
          <div>
            <h1 className="text-2xl font-heading font-bold">Study Planner</h1>
            <p className="text-sm text-[rgb(var(--muted))]">Create your personalized premium study plan</p>
          </div>
          <div className="ml-4 px-3 py-1 rounded-premium bg-[rgb(var(--primary))]/10 text-[rgb(var(--primary))] text-xs font-medium shadow-premium-sm">
            Premium Plan Active
          </div>
        </div>
        
        <div className="flex items-center gap-4 text-sm">
          <button className="flex items-center gap-2 px-3 py-1.5 rounded-premium bg-[rgb(var(--surface))] text-[rgb(var(--fg))] hover:bg-[rgb(var(--surface))]/80 transition-colors shadow-premium-sm border border-[rgb(var(--border))]/40">
            <Calendar size={16} weight="duotone" className="text-[rgb(var(--primary))]" />
            <span>Test Date</span>
          </button>
          
          {/* Filter dropdown */}
          <div className="relative">
            <button 
              className="flex items-center gap-2 px-3 py-1.5 rounded-premium bg-[rgb(var(--surface))] text-[rgb(var(--fg))] hover:bg-[rgb(var(--surface))]/80 transition-colors shadow-premium-sm border border-[rgb(var(--border))]/40"
              onClick={() => setFilterMenuOpen(!filterMenuOpen)}
            >
              <span>Filter</span>
              <ChevronDown size={16} />
            </button>
            {filterMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-300 rounded-md shadow-lg z-10">
                <div className="py-1">
                  <button className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">All Plans</button>
                  <button className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Recommended</button>
                  <button className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Popular</button>
                </div>
              </div>
            )}
          </div>
          
          <button className="flex items-center gap-2 px-3 py-1.5 rounded-premium bg-[rgb(var(--primary))]/10 text-[rgb(var(--primary))] hover:bg-[rgb(var(--primary))]/20 transition-colors shadow-premium-sm">
            <FileText size={16} weight="duotone" />
            <span>Launch Tutorial</span>
          </button>
        </div>
      </div>

      <div className="text-center mb-10">
        <h2 className="text-3xl font-heading font-bold mb-3 gradient-text">Choose Your Premium Plan</h2>
        <p className="text-[rgb(var(--muted))] max-w-2xl mx-auto">Select the study plan that best fits your learning style and schedule</p>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="text-center mb-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[rgb(var(--primary))] mx-auto mb-4"></div>
          <p className="text-[rgb(var(--muted))]">Loading study plans...</p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="text-center mb-12">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <p className="text-red-500 mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="bg-[rgb(var(--primary))] hover:bg-[rgb(var(--primary))]/90 text-white font-medium px-6 py-2 rounded-premium"
          >
            Retry
          </button>
        </div>
      )}

      {/* Plans Grid */}
      {!loading && !error && (
        <div className="grid grid-cols-3 gap-8 mb-12">
          {/* Curriculum Plan */}
          <div 
            className={`bg-[rgb(var(--card))] backdrop-blur-sm border border-[rgb(var(--border))]/40 rounded-premium p-6 cursor-pointer transition-all duration-300 ${selectedPlan === 'curriculum' ? 'shadow-premium-lg ring-2 ring-[rgb(var(--primary))]/30 transform scale-[1.02]' : 'shadow-premium-md hover:shadow-premium-lg hover:border-[rgb(var(--border))]/60'}`} 
            onClick={() => setSelectedPlan('curriculum')}
          >
            <div className="mb-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="plan"
                    value="curriculum"
                    checked={selectedPlan === 'curriculum'}
                    onChange={() => setSelectedPlan('curriculum')}
                    className="w-5 h-5 accent-[rgb(var(--primary))] focus:ring-2 focus:ring-[rgb(var(--primary))]/20"
                  />
                  <h3 className="text-xl font-heading font-bold">Curriculum</h3>
                </div>
                <div className="inline-flex items-center rounded-premium bg-[rgb(var(--primary))]/10 px-3 py-1 text-xs font-medium text-[rgb(var(--primary))] shadow-premium-sm">
                  Recommended
                </div>
              </div>
              <div className="flex justify-end">
                <div className="inline-block rounded-premium bg-[rgb(var(--surface))] px-3 py-1.5 text-sm shadow-premium-sm">
                  <span className="font-bold">{curriculumPlan?.hoursNeeded || 370} hrs</span>
                  <span className="text-[rgb(var(--muted))] ml-1">to complete</span>
                </div>
              </div>
            </div>
            
            <p className="text-[rgb(var(--muted))] mb-5 text-sm leading-relaxed">
              {curriculumPlan?.planDescription || 'Best for those who want a structured and comprehensive review, this fixed plan consists of all the curricular components crafted by our experts.'}
            </p>
            
            <div className="space-y-3 bg-[rgb(var(--surface))]/80 p-4 rounded-premium border border-[rgb(var(--border))]/40 shadow-premium-sm">
              <div className="text-sm font-medium">This premium plan includes:</div>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <CheckSquare size={16} weight="duotone" className="text-[rgb(var(--primary))]" />
                  <span>Review UBooks</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckSquare size={16} weight="duotone" className="text-[rgb(var(--primary))]" />
                  <span>Practice Questions</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckSquare size={16} weight="duotone" className="text-[rgb(var(--primary))]" />
                  <span>Flashcard Quizzes</span>
                </div>
              </div>
            </div>
          </div>

          {/* Select Study Plan */}
          <div 
            className={`bg-[rgb(var(--card))] backdrop-blur-sm border border-[rgb(var(--border))]/40 rounded-premium p-6 cursor-pointer transition-all duration-300 ${selectedPlan === 'select-study' ? 'shadow-premium-lg ring-2 ring-[rgb(var(--primary))]/30 transform scale-[1.02]' : 'shadow-premium-md hover:shadow-premium-lg hover:border-[rgb(var(--border))]/60'}`} 
            onClick={() => setSelectedPlan('select-study')}
          >
            <div className="mb-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="plan"
                    value="select-study"
                    checked={selectedPlan === 'select-study'}
                    onChange={() => setSelectedPlan('select-study')}
                    className="w-5 h-5 accent-[rgb(var(--primary))] focus:ring-2 focus:ring-[rgb(var(--primary))]/20"
                  />
                  <h3 className="text-xl font-heading font-bold">Select Study</h3>
                </div>
                <div className="inline-flex items-center rounded-premium bg-[rgb(var(--accent))]/10 px-3 py-1 text-xs font-medium text-[rgb(var(--accent))] shadow-premium-sm">
                  Popular
                </div>
              </div>
              <div className="flex justify-end">
                <div className="inline-block rounded-premium bg-[rgb(var(--surface))] px-3 py-1.5 text-sm shadow-premium-sm">
                  <span className="font-bold">{selectStudyPlan?.hoursNeeded || 379} hrs</span>
                  <span className="text-[rgb(var(--muted))] ml-1">to complete</span>
                </div>
              </div>
            </div>
            
            <p className="text-[rgb(var(--muted))] mb-5 text-sm leading-relaxed">
              {selectStudyPlan?.planDescription || 'Best for those with limited study time, this plan lets you select which curricular components you want, then add custom tasks as needed.'}
            </p>
            
            <div className="space-y-3 bg-[rgb(var(--surface))]/80 p-4 rounded-premium border border-[rgb(var(--border))]/40 shadow-premium-sm">
              <div className="text-sm font-medium">This premium plan includes:</div>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <CheckSquare size={16} weight="duotone" className="text-[rgb(var(--primary))]" />
                  <span>Review UBooks</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckSquare size={16} weight="duotone" className="text-[rgb(var(--primary))]" />
                  <span>Practice Questions</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckSquare size={16} weight="duotone" className="text-[rgb(var(--primary))]" />
                  <span>Flashcard Quizzes</span>
                </div>
              </div>
            </div>
          </div>

          {/* Max Flex Plan */}
          <div 
            className={`bg-[rgb(var(--card))] backdrop-blur-sm border border-[rgb(var(--border))]/40 rounded-premium p-6 cursor-pointer transition-all duration-300 ${selectedPlan === 'max-flex' ? 'shadow-premium-lg ring-2 ring-[rgb(var(--primary))]/30 transform scale-[1.02]' : 'shadow-premium-md hover:shadow-premium-lg hover:border-[rgb(var(--border))]/60'}`} 
            onClick={() => setSelectedPlan('max-flex')}
          >
            <div className="mb-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="plan"
                    value="max-flex"
                    checked={selectedPlan === 'max-flex'}
                    onChange={() => setSelectedPlan('max-flex')}
                    className="w-5 h-5 accent-[rgb(var(--primary))] focus:ring-2 focus:ring-[rgb(var(--primary))]/20"
                  />
                  <h3 className="text-xl font-heading font-bold">Max Flex</h3>
                </div>
              </div>
              <div className="flex justify-end">
                <div className="inline-block rounded-premium bg-[rgb(var(--surface))] px-3 py-1.5 text-sm shadow-premium-sm">
                  <span className="font-bold">{maxFlexPlan?.hoursNeeded || 'Custom'}</span>
                  <span className="text-[rgb(var(--muted))] ml-1">{maxFlexPlan?.hoursNeeded ? 'hrs' : 'duration'}</span>
                </div>
              </div>
            </div>
            
            <p className="text-[rgb(var(--muted))] mb-5 text-sm leading-relaxed">
              {maxFlexPlan?.planDescription || 'Best for those who want maximum flexibility, this plan starts with a blank calendar and lets you create customizable tasks to build your own study plan.'}
            </p>
            
            <div className="space-y-3 bg-[rgb(var(--surface))]/80 p-4 rounded-premium border border-[rgb(var(--border))]/40 shadow-premium-sm">
              <div className="text-sm font-medium">This premium plan includes:</div>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <CheckSquare size={16} weight="duotone" className="text-[rgb(var(--primary))]" />
                  <span>Customizable Calendar</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckSquare size={16} weight="duotone" className="text-[rgb(var(--primary))]" />
                  <span>Flexible Task Creation</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckSquare size={16} weight="duotone" className="text-[rgb(var(--primary))]" />
                  <span>Progress Tracking</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-center mt-12">
        <button 
          className="bg-[rgb(var(--primary))] hover:bg-[rgb(var(--primary))]/90 text-white font-medium text-lg px-10 py-3.5 rounded-premium shadow-premium-md hover:shadow-premium-lg transition-all duration-300 flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={handleGetStarted}
          disabled={!selectedPlan}
        >
          <span>Get Started</span>
          <FileText size={20} weight="bold" />
        </button>
      </div>

      {/* <div className="flex items-center justify-center space-x-2 mt-8 text-sm text-gray-500">
        <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center text-white text-xs">
          2
        </div>
        <span>/ 6</span>
      </div> */}

      <footer className="mt-8 text-center text-xs text-gray-500">
        Copyright © UWorld. All rights reserved.
      </footer>
    </div>
  );
};

export default StudyPlanner;