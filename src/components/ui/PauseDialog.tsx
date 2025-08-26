
import React from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger, 
} from "../../components/ui/alert-dialog"
import { Button } from "../../components/ui/button"
import { Pause } from "lucide-react"

interface PauseDialogProps {
  onPause: () => void
}

export default function PauseDialog({ onPause }: PauseDialogProps) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button 
          size="sm" 
          className="bg-[rgb(var(--surface))] text-[rgb(var(--fg))] hover:bg-[rgb(var(--surface))]/80 focus:bg-[rgb(var(--surface))]/80 active:bg-[rgb(var(--surface))]/70 shadow-sm font-medium px-6 py-2 h-8 border border-[rgb(var(--border))]/60 transition-colors duration-200"
        >
          <Pause className="h-4 w-4 mr-2" />
          Pause
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="sm:max-w-md bg-[rgb(var(--card))] text-[rgb(var(--fg))] border border-[rgb(var(--border))]/60">
        <AlertDialogHeader className="bg-[rgb(var(--surface))] -m-6 mb-4 p-4 rounded-t-lg">
          <AlertDialogTitle className="text-xl font-medium text-[rgb(var(--fg))]">Warning</AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogDescription className="text-base text-[rgb(var(--fg))]/80 space-y-4">
          <p>You have selected to pause your test.</p>
          <p>You may resume your test at a later time.</p>
          <div className="mt-6 space-y-2">
            <p>To pause your test, click OK.</p>
            <p>To remain in your test, click Cancel.</p>
          </div>
        </AlertDialogDescription>
        <AlertDialogFooter className="flex justify-end gap-3 mt-6">
          <AlertDialogCancel className="bg-[rgb(var(--surface))] text-[rgb(var(--fg))] border border-[rgb(var(--border))]/60 hover:bg-[rgb(var(--surface))]/80 px-6 py-2">
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction 
            onClick={onPause}
            className="bg-[rgb(var(--primary))] text-[rgb(var(--on-primary))] hover:bg-[rgb(var(--primary))]/90 px-8 py-2"
          >
            OK
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
