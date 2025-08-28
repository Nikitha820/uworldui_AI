import React, { useEffect, useState } from 'react';
import { CreateTestForm } from '../../components/CreateTestForm';

interface TaskDetails {
  taskName: string;
  selectedSubjects: string[];
  selectedQuestionModes: string[];
  estimatedTime: number;
  taskDate: string;
}

const CreateTestPage: React.FC = () => {
  const [taskDetails, setTaskDetails] = useState<TaskDetails | null>(null);

  useEffect(() => {
    // Check if we have task details from the Add Task modal
    const storedTaskDetails = localStorage.getItem('practiceQuestionTaskDetails');
    if (storedTaskDetails) {
      try {
        const parsedDetails = JSON.parse(storedTaskDetails);
        setTaskDetails(parsedDetails);
        console.log('Loaded task details for CreateTest:', parsedDetails);
        
        // Clear the stored details after loading to prevent persistence
        localStorage.removeItem('practiceQuestionTaskDetails');
      } catch (error) {
        console.error('Error parsing task details:', error);
      }
    }
  }, []);

  return (
    <div>
      <CreateTestForm taskDetails={taskDetails} />
    </div>
  );
};

export default CreateTestPage;
