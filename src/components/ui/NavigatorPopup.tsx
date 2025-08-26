
import React from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from "../../components/ui/sheet"
import { Button } from "../../components/ui/button"
import { Settings, X } from "lucide-react"
import { cn } from "../../lib/utils"

interface Question {
  id: string; // changed from number to string
  answered: boolean;
  flagged: boolean;
}

interface NavigatorPopupProps {
  questions: Question[]
  currentQuestionIndex: number
  totalQuestions: number
  onQuestionSelect: (index: number) => void
}

export default function NavigatorPopup({ 
  questions, 
  currentQuestionIndex, 
  totalQuestions,
  onQuestionSelect 
}: NavigatorPopupProps) {
  const completedCount = questions.filter(q => q.answered).length
  const unseenCount = totalQuestions - completedCount

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button 
          className="bg-blue-500 hover:bg-blue-600 focus:bg-blue-600 active:bg-blue-700 text-white font-medium px-6 py-2 h-10 shadow-sm transition-colors duration-200"
        >
          <Settings className="h-4 w-4 mr-2" />
          Navigator
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[500px] sm:w-[600px] bg-white">
        <SheetHeader className="border-b border-gray-200 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-blue-600" />
              <SheetTitle className="text-lg font-medium text-gray-900">Navigator</SheetTitle>
            </div>
            <SheetClose asChild>
              <Button variant="ghost" size="icon" className="h-6 w-6">
                <X className="h-4 w-4" />
              </Button>
            </SheetClose>
          </div>
        </SheetHeader>

        <div className="mt-6">
          {/* Header Row */}
          <div className="bg-blue-100 rounded-t-lg p-4 flex justify-between items-center font-medium text-gray-700 border-b border-gray-200">
            <span>Question #</span>
            <span>Status</span>
          </div>

          {/* Questions List */}
          <div className="max-h-[400px] overflow-y-auto">
            {Array.from({ length: totalQuestions }, (_, index) => {
              const questionNumber = index + 1
              const isCurrentQuestion = index === currentQuestionIndex
              const isAnswered = questions[index]?.answered || false
              const questionId = `#40098${index}`
              
              return (
                <div 
                  key={index}
                  className={cn(
                    "flex justify-between items-center p-4 border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors",
                    isCurrentQuestion && "bg-yellow-200 hover:bg-yellow-100"
                  )}
                  onClick={() => onQuestionSelect(index)}
                >
                  <span className="font-medium text-gray-900">
                    {questionNumber} - {questionId}
                  </span>
                  <span className={cn(
                    "font-medium",
                    isAnswered ? "text-gray-500" : "text-red-600"
                  )}>
                    {isAnswered ? "Complete" : "Unseen"}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Footer Summary */}
        <div className="absolute bottom-0 left-0 right-0 bg-blue-600 text-white p-4 flex justify-between items-center">
          <span className="font-medium">
            {totalQuestions} Questions, {unseenCount} Unseen
          </span>
          <SheetClose asChild>
            <Button variant="ghost" className="text-white hover:bg-blue-500">
              <X className="h-4 w-4 mr-1" />
              Close
            </Button>
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  )
}
