
import { useState } from "react"
import { Button } from "../../components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,  
  DialogTrigger,
} from "../../components/ui/dialog"
import { Textarea } from "../../components/ui/textarea"
import { MessageSquare, Star, X } from "lucide-react"

interface FeedbackDialogProps {
  trigger?: React.ReactNode
}

export default function FeedbackDialog({ trigger }: FeedbackDialogProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [rating, setRating] = useState(0)
  const [feedback, setFeedback] = useState("")
  const [isTechnicalIssue, setIsTechnicalIssue] = useState(false)

  const handleSubmit = () => {
    console.log("Feedback submitted:", { rating, feedback, isTechnicalIssue })
    // Reset form
    setRating(0)
    setFeedback("")
    setIsTechnicalIssue(false)
    setIsOpen(false)
  }

  const handleCancel = () => {
    setRating(0)
    setFeedback("")
    setIsTechnicalIssue(false)
    setIsOpen(false)
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button 
            size="sm" 
            className="text-white border-white hover:bg-blue-500 focus:bg-blue-500 active:bg-blue-400 font-medium px-4 py-2 h-8 bg-transparent border transition-colors duration-200"
          >
            <MessageSquare className="h-4 w-4 mr-2" />
            Feedback
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md bg-gray-100 border-0 p-0">
        <DialogHeader className="bg-gray-200 px-6 py-4 border-b border-gray-300">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-lg font-normal text-black">Feedback</DialogTitle>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleCancel}
              className="h-6 w-6 p-0 hover:bg-gray-300"
            >
              <X className="h-4 w-4 text-gray-600" />
            </Button>
          </div>
        </DialogHeader>
        
        <div className="p-6 space-y-6">
          <div>
            <h3 className="text-base font-normal text-black mb-4">
              How would you rate this Content?
            </h3>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setRating(star)}
                  className="p-0 border-0 bg-transparent hover:scale-110 transition-transform"
                >
                  <Star 
                    className={`h-8 w-8 ${
                      star <= rating 
                        ? "fill-yellow-400 text-yellow-400" 
                        : "fill-gray-300 text-gray-300"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <Textarea
              placeholder="We appreciate your feedback. This feedback will be received and reviewed by UWorld team only. Please provide as much detail as possible in the space provided avoiding simplistic feedback like 'good question', 'hard question', etc."
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              className="min-h-[200px] resize-none border-gray-300 text-gray-500 placeholder:text-gray-400 text-sm p-3"
            />
          </div>

          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="technical-issue"
              checked={isTechnicalIssue}
              onChange={(e) => setIsTechnicalIssue(e.target.checked)}
              className="mt-1 h-4 w-4 text-blue-600 border-gray-300 rounded"
            />
            <label htmlFor="technical-issue" className="text-sm text-black">
              Check here if your concern is for a software/technical issue.
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button 
              variant="ghost" 
              onClick={handleCancel}
              className="text-blue-600 hover:bg-blue-50"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6"
            >
              Submit
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
