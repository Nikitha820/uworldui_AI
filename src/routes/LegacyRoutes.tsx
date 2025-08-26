import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Dashboard from '../components/Dashboard';
import CalendarView from '../components/CalendarView';
import UBooks from '../components/UBooks';
import StudyPlanner from '../components/StudyPlanner';
import CurriculumSetup from '../components/CurriculumSetup';
import SelectStudySetup from '../components/SelectStudySetup';
import MaxFlexSetup from '../components/MaxFlexSetup';
import UBookLessonPage from '../pages/UBookLesson';
import { fetchPlanById, fetchPlans, PlanDto } from '../api/actions';
import { useState, useEffect } from 'react';
 
export function DashboardRoute() {
  const navigate = useNavigate();
  return (
    <Dashboard
      onNavigate={(screen) => {
        switch (screen) {
          case 'study-planner':
            navigate('/study-planner');
            break;
          case 'curriculum-setup':
            navigate('/setup/curriculum');
            break;
          case 'select-study-setup':
            navigate('/setup/select');
            break;
          case 'max-flex-setup':
            navigate('/setup/max-flex');
            break;
          case 'calendar-view':
            navigate('/planner');
            break;
          case 'ubooks':
            navigate('/ubooks');
            break;
          default:
            break;
        }
      }}
    />
  );
}
 
export function CalendarRoute() {
  const navigate = useNavigate();
  return <CalendarView onNavigate={(screen) => navigate('/planner')} />;
}
 
export function UBooksRoute() {
  const navigate = useNavigate();
  return <UBooks onNavigate={(screen) => navigate('/ubooks')} />;
}
export function StudyPlannerRoute() {
  const navigate = useNavigate();
  
  return (
    <StudyPlanner
      onPlanSelect={(screen, plan) => {
        console.log('StudyPlannerRoute - onPlanSelect called:', { screen, plan });
        switch (screen) {
          case 'curriculum-setup':
            console.log('StudyPlannerRoute - Navigating to curriculum with plan:', plan);
            if (plan?.id) {
              navigate(`/setup/curriculum/${plan.id}`);
            } else {
              navigate('/setup/curriculum/default');
            }
            break;
          case 'select-study-setup':
            console.log('StudyPlannerRoute - Navigating to select-study with plan:', plan);
            if (plan?.id) {
              navigate(`/setup/select/${plan.id}`);
            } else {
              navigate('/setup/select/default');
            }
            break;
          case 'max-flex-setup':
            console.log('StudyPlannerRoute - Navigating to max-flex with plan:', plan);
            if (plan?.id) {
              navigate(`/setup/max-flex/${plan.id}`);
            } else {
              navigate('/setup/max-flex/default');
            }
            break;
          default:
            break;
        }
      }}
    />
  );
}
 
export function CurriculumSetupRoute() {
  const navigate = useNavigate();
  const { planId } = useParams<{ planId?: string }>();
  const [plan, setPlan] = useState<PlanDto | undefined>(undefined);

  useEffect(() => {
    const loadPlan = async () => {
      if (planId && planId !== 'default') {
        try {
          const fetchedPlan = await fetchPlanById(planId);
          setPlan(fetchedPlan);
        } catch (error) {
          console.error('Failed to fetch plan for CurriculumSetup:', error);
          setPlan(undefined);
        }
      } else {
        // For 'default' or no planId, set plan to undefined
        setPlan(undefined);
      }
    };

    loadPlan();
  }, [planId]);

  return (
    <CurriculumSetup
      selectedPlan={plan}
      onNavigate={(screen) => {
        switch (screen) {
          case 'study-planner':
            navigate('/study-planner');
            break;
          case 'calendar-view':
            navigate('/planner');
            break;
          default:
            navigate('/study-planner');
        }
      }}
    />
  );
}
 
export function SelectStudySetupRoute() {
  const navigate = useNavigate();
  const { planId } = useParams<{ planId: string }>();
  const [plan, setPlan] = React.useState<PlanDto | undefined>(undefined);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const loadPlan = async () => {
      try {
        setLoading(true);
        if (planId && planId !== 'default') {
          const plans = await fetchPlans();
          const foundPlan = plans.find(p => p.id === planId);
          if (foundPlan) {
            setPlan(foundPlan);
            console.log('SelectStudySetupRoute - Loaded plan from API:', foundPlan);
          } else {
            console.error('SelectStudySetupRoute - Plan not found:', planId);
          }
        }
      } catch (error) {
        console.error('SelectStudySetupRoute - Failed to load plan:', error);
      } finally {
        setLoading(false);
      }
    };

    loadPlan();
  }, [planId]);

  console.log('SelectStudySetupRoute - Plan ID from URL:', planId);
  console.log('SelectStudySetupRoute - Loaded plan:', plan);
  
  if (loading) {
    return <div className="p-6">Loading plan...</div>;
  }
  
  return (
    <SelectStudySetup
      selectedPlan={plan}
      onNavigate={(screen: string) => {
        switch (screen) {
          case 'study-planner':
            navigate('/study-planner');
            break;
          case 'select-study-calendar':
            navigate(`/select-study-calendar/${planId}`);
            break;
          case 'calendar-view':
            navigate('/planner');
            break;
          default:
            navigate('/study-planner');
        }
      }}
    />
  );
}
 
export function MaxFlexSetupRoute() {
  const navigate = useNavigate();
  const { planId } = useParams<{ planId: string }>();
  const [plan, setPlan] = React.useState<PlanDto | undefined>(undefined);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const loadPlan = async () => {
      try {
        setLoading(true);
        if (planId && planId !== 'default') {
          const plans = await fetchPlans();
          const foundPlan = plans.find(p => p.id === planId);
          if (foundPlan) {
            setPlan(foundPlan);
            console.log('MaxFlexSetupRoute - Loaded plan from API:', foundPlan);
          } else {
            console.error('MaxFlexSetupRoute - Plan not found:', planId);
          }
        }
      } catch (error) {
        console.error('MaxFlexSetupRoute - Failed to load plan:', error);
      } finally {
        setLoading(false);
      }
    };

    loadPlan();
  }, [planId]);

  console.log('MaxFlexSetupRoute - Plan ID from URL:', planId);
  console.log('MaxFlexSetupRoute - Loaded plan:', plan);
  
  if (loading) {
    return <div className="p-6">Loading plan...</div>;
  }
  
  return (
    <MaxFlexSetup
      selectedPlan={plan}
      onNavigate={(screen: string) => {
        switch (screen) {
          case 'study-planner':
            navigate('/study-planner');
            break;
          case 'max-flex-calendar':
            navigate(`/max-flex-calendar/${planId}`);
            break;
          case 'calendar-view':
            navigate('/planner');
            break;
          default:
            navigate('/study-planner');
        }
      }}
    />
  );
}
 
export function UBookLessonRoute() {
  return <UBookLessonPage />;
}
 
 
 