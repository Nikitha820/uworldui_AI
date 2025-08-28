import { useState, useEffect } from "react"
import { Info, Plus } from "lucide-react"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import { Label } from "./ui/label"
import { RadioGroup, RadioGroupItem } from "./ui/radio-group"
import { Checkbox } from "./ui/checkbox"
import { Switch } from "./ui/switch"
import { useNavigate } from 'react-router-dom';
import { Collapsible, CollapsibleContent } from "./ui/collapsible"

const filterOptions = [
  { id: "unused", label: "Unused", count: 100, checked: true },
  { id: "incorrect", label: "Incorrect", count: 0 },
  { id: "marked", label: "Marked", count: 0 },
  { id: "omitted", label: "Omitted", count: 0 },
  { id: "correct", label: "Correct", count: 0 },
]

interface CreateTestFormProps {
  taskDetails?: {
    taskName: string;
    selectedSubjects: string[];
    selectedUnits: string[];
    selectedQuestionModes: string[];
    estimatedTime: number;
    taskDate: string;
  } | null;
}

export function CreateTestForm({ taskDetails }: CreateTestFormProps) {
  const [title, setTitle] = useState(taskDetails?.taskName || "")
  const [testMode, setTestMode] = useState("tutor")
  const [questionMode, setQuestionMode] = useState("standard")
  const [selectedFilters, setSelectedFilters] = useState<string[]>(
    taskDetails?.selectedQuestionModes.map(mode => mode.toLowerCase()) || ["unused"]
  )
  const [maxQuestions, setMaxQuestions] = useState(taskDetails?.estimatedTime.toString() || "0")
  const [expandedSubjects, setExpandedSubjects] = useState<string[]>([])
  const [subjects, setSubjects] = useState<any[]>([])
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([])
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>(
    taskDetails?.selectedUnits || []
  )
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const navigate = useNavigate();

  useEffect(() => {
    // Fetch subjects from API
    fetch("http://localhost:8080/api/subjects")
      .then(res => res.json())
      .then(data => setSubjects(data))
      .catch(() => setSubjects([]))
    
    // If no taskDetails prop, try to get from localStorage
    if (!taskDetails) {
      const storedTaskDetails = localStorage.getItem('practiceQuestionTaskDetails')
      if (storedTaskDetails) {
        try {
          const parsedDetails = JSON.parse(storedTaskDetails)
          setTitle(parsedDetails.taskName || "")
          setSelectedFilters(parsedDetails.selectedQuestionModes?.map((mode: string) => mode.toLowerCase()) || ["unused"])
          setMaxQuestions(parsedDetails.estimatedTime?.toString() || "0")
          setSelectedSubjectIds(parsedDetails.selectedSubjects || [])
          setSelectedUnitIds(parsedDetails.selectedUnits || [])
          
          // Clear the stored task details after using them
          localStorage.removeItem('practiceQuestionTaskDetails')
        } catch (error) {
          console.error('Failed to parse stored task details:', error)
        }
      }
    }
  }, [taskDetails])

  const allSubjectIds = subjects.map(s => s.id)
  const allUnitIds = subjects.flatMap((s: any) => s.units?.map((u: any) => u.id) || [])
  const areAllItemsSelected = allSubjectIds.concat(allUnitIds).every((id: string) => selectedSubjectIds.includes(id) || selectedUnitIds.includes(id))

  const toggleAllSubjects = () => {
    if (expandedSubjects.length === subjects.length) {
      setExpandedSubjects([])
    } else {
      setExpandedSubjects(subjects.map((s: any) => s.id))
    }
  }

  const toggleSubject = (subjectId: string) => {
    setExpandedSubjects(prev =>
      prev.includes(subjectId)
        ? prev.filter(id => id !== subjectId)
        : [...prev, subjectId]
    )
  }

  const handleFilterChange = (filterId: string) => {
    setSelectedFilters(prev =>
      prev.includes(filterId)
        ? prev.filter(id => id !== filterId)
        : [...prev, filterId]
    )
  }

  const handleSubjectChange = (subjectId: string) => {
    setSelectedSubjectIds(prev =>
      prev.includes(subjectId)
        ? prev.filter(id => id !== subjectId)
        : [...prev, subjectId]
    )
  }

  const handleUnitChange = (unitId: string) => {
    setSelectedUnitIds(prev =>
      prev.includes(unitId)
        ? prev.filter(id => id !== unitId)
        : [...prev, unitId]
    )
  }

  const handleMainCheckboxChange = () => {
    if (areAllItemsSelected) {
      setSelectedSubjectIds([])
      setSelectedUnitIds([])
    } else {
      setSelectedSubjectIds(allSubjectIds)
      setSelectedUnitIds(allUnitIds)
    }
  }

  async function handleSubmit() {
    if (!title.trim()) {
      setError("Please enter a test title")
      return
    }

    setIsSubmitting(true)
    setError(null)
    setSuccess(false)

    try {
      const cleanSubjectIds = [...selectedSubjectIds].filter(id => id && typeof id === 'string')
      const cleanUnitIds = [...selectedUnitIds].filter(id => id && typeof id === 'string')

      const payload = {
        title: title.trim(),
        mode: testMode === "tutor" ? "Tutor" : "Timed",
        questionMode: questionMode === "standard" ? "Standard" : "Custom",
        subjectIds: [...cleanSubjectIds],
        unitIds: [...cleanUnitIds],
        totalQuestions: Number(maxQuestions) || 0,
        correct: 0,
        incorrect: 0,
        marked: 0,
        omitted: 0,
      }

      const res = await fetch("http://localhost:8080/api/tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const errorText = await res.text()
        throw new Error(`Failed to create test: ${res.status} ${errorText}`)
      }

      const result = await res.json()
      if (result && result.id) {
        navigate(`/qbank/test/${result.id}`)
      } else {
        setSuccess(true)
        setTitle("")
        setSelectedSubjectIds([])
        setSelectedUnitIds([])
        setMaxQuestions("0")
      }
    } catch (e: any) {
      setError(e.message || "Unknown error")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="w-full h-full p-8 space-y-8 bg-[rgb(var(--surface))]">
      <div className="flex items-center justify-between border-b border-[rgb(var(--border))]/30 pb-6">
        <h1 className="text-3xl font-semibold text-[rgb(var(--fg))]">Create Test</h1>
        {(selectedSubjectIds.length > 0 || selectedUnitIds.length > 0) && (
          <div className="flex items-center space-x-4 text-sm text-gray-600">
            <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full font-medium">
              {selectedSubjectIds.length} Subject{selectedSubjectIds.length !== 1 ? 's' : ''}
            </span>
            <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full font-medium">
              {selectedUnitIds.length} Unit{selectedUnitIds.length !== 1 ? 's' : ''}
            </span>
          </div>
        )}
      </div>

      {/* Task Details Summary - Only show when form is pre-populated from a task */}
      {taskDetails && (
        <div className="p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-xl border border-green-200">
          <h3 className="text-base font-semibold text-gray-800 mb-3 flex items-center">
            <span className="w-5 h-5 bg-green-100 rounded flex items-center justify-center text-green-600 text-xs mr-2">📋</span>
            Task Details
          </h3>
          <div className="grid grid-cols-2 gap-4 text-sm text-gray-700">
            <div>
              <strong>Task Name:</strong> {taskDetails.taskName}
            </div>
            <div>
              <strong>Date:</strong> {new Date(taskDetails.taskDate).toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </div>
            <div>
              <strong>Estimated Time:</strong> {taskDetails.estimatedTime} minutes
            </div>
            <div>
              <strong>Question Modes:</strong> {taskDetails.selectedQuestionModes.join(', ')}
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="test-title" className="text-base text-[rgb(var(--muted))]">Test Title</Label>
        <Input
          id="test-title"
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Enter test title"
          className="w-full"
        />
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-medium text-[rgb(var(--fg))]">Test Mode</h2>
          <Info className="h-4 w-4 text-[rgb(var(--muted))]" />
        </div>
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-3">
            <Switch
              checked={testMode === "tutor"}
              onCheckedChange={(checked: boolean) => setTestMode(checked ? "tutor" : "timed")}
            />
            <Label className="text-base text-[rgb(var(--muted))]">Tutor</Label>
          </div>
          <div className="flex items-center gap-3">
            <Switch
              checked={testMode === "timed"}
              onCheckedChange={(checked: boolean) => setTestMode(checked ? "timed" : "tutor")}
            />
            <Label className="text-base text-[rgb(var(--muted))]">Timed</Label>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <h2 className="text-base font-medium text-[rgb(var(--fg))]">Question Mode</h2>
          <Info className="h-4 w-4 text-[rgb(var(--muted))]" />
          <span className="text-base text-[rgb(var(--muted))]">Total Available</span>
          <span className="bg-[rgb(var(--surface))] text-[rgb(var(--muted))] text-base px-3 py-1.5 rounded">100</span>
          <span className="bg-[rgb(var(--primary))]/15 text-[rgb(var(--primary))] text-base px-3 py-1.5 rounded">3515</span>
        </div>
        <RadioGroup value={questionMode} onValueChange={setQuestionMode} className="flex gap-8">
          <div className="flex items-center space-x-3">
            <RadioGroupItem value="standard" id="standard" />
            <Label htmlFor="standard" className="text-base text-[rgb(var(--muted))]">Standard</Label>
          </div>
          <div className="flex items-center space-x-3">
            <RadioGroupItem value="custom" id="custom" />
            <Label htmlFor="custom" className="text-base text-[rgb(var(--muted))]">Custom</Label>
          </div>
        </RadioGroup>
      </div>

      <div className="space-y-4">
        <div className="flex gap-8 flex-wrap">
          {filterOptions.map((filter) => (
            <div key={filter.id} className="flex items-center space-x-3">
              <Checkbox
                id={filter.id}
                checked={selectedFilters.includes(filter.id) || filter.checked}
                onCheckedChange={() => handleFilterChange(filter.id)}
              />
              <Label htmlFor={filter.id} className="text-base text-[rgb(var(--muted))] flex items-center gap-3">
                {filter.label}
                <span className="bg-[rgb(var(--surface))] text-[rgb(var(--muted))] text-base px-3 py-1.5 rounded">
                  {filter.count}
                </span>
              </Label>
            </div>
          ))}
        </div>
      </div>

      {/* Selected Items Summary */}
      {(selectedSubjectIds.length > 0 || selectedUnitIds.length > 0) && (
        <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl border border-blue-200">
          <h3 className="text-base font-semibold text-gray-800 mb-3 flex items-center">
            <span className="w-5 h-5 bg-blue-100 rounded flex items-center justify-center text-blue-600 text-xs mr-2">📋</span>
            Selected Items Summary
          </h3>
          <div className="space-y-2">
            {selectedSubjectIds.length > 0 && (
              <div className="text-sm text-gray-700">
                <strong>Selected Subjects:</strong>
                <div className="ml-4 mt-1 space-y-1">
                  {selectedSubjectIds.map(subjectId => {
                    const subject = subjects.find(s => s.id === subjectId);
                    return (
                      <div key={subjectId} className="flex items-center space-x-2">
                        <span className="w-2 h-2 bg-blue-400 rounded-full"></span>
                        <span>{subject?.name || 'Unknown Subject'}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {selectedUnitIds.length > 0 && (
              <div className="text-sm text-gray-700">
                <strong>Selected Units:</strong>
                <div className="ml-4 mt-1 space-y-1">
                  {selectedUnitIds.map(unitId => {
                    const unit = subjects
                      .flatMap(s => s.units || [])
                      .find(u => u.id === unitId);
                    return (
                      <div key={unitId} className="flex items-center space-x-2">
                        <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
                        <span>{unit?.name || 'Unknown Unit'}</span>
                        <span className="text-xs text-gray-500">
                          (from {subjects.find(s => s.units?.some(u => u.id === unitId))?.name || 'Unknown Subject'})
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Checkbox 
              id="subjects-units" 
              checked={areAllItemsSelected}
              onCheckedChange={handleMainCheckboxChange}
            />
            <Label htmlFor="subjects-units" className="text-base font-bold text-[rgb(var(--fg))]">
              Subjects and Units
            </Label>
          </div>
          <button
            onClick={toggleAllSubjects}
            className="text-base text-[rgb(var(--primary))] hover:brightness-110 font-medium flex items-center gap-2"
          >
            <Plus className="h-5 w-5" />
            Expand All
          </button>
        </div>

        <div className="grid grid-cols-2 gap-12">
          {subjects.map((subject: any) => (
            <div key={subject.id} className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <Checkbox
                    id={subject.id}
                    checked={selectedSubjectIds.includes(subject.id)}
                    onCheckedChange={() => handleSubjectChange(subject.id)}
                  />
                  <span className={`text-base font-medium ${
                    selectedUnitIds.some(unitId => 
                      subject.units?.some(u => u.id === unitId)
                    ) ? 'text-purple-600' : 'text-[rgb(var(--fg))]'
                  }`}>
                    {subject.name}
                  </span>
                  <span className="bg-[rgb(var(--primary))]/15 text-[rgb(var(--primary))] text-sm px-3 py-1.5 rounded-full font-medium">
                    {subject.units?.filter((u: any) => selectedUnitIds.includes(u.id)).length || 0}
                  </span>
                  <span className="text-gray-400 text-sm">/</span>
                  <span className="bg-[rgb(var(--surface))] text-[rgb(var(--muted))] text-sm px-3 py-1.5 rounded-full">
                    {subject.units?.length || 0}
                  </span>
                  <span className="text-xs text-gray-500">units</span>
                </div>
                <button
                  onClick={() => toggleSubject(subject.id)}
                  className="text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))]"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>

              <Collapsible
                open={expandedSubjects.includes(subject.id)}
                onOpenChange={() => toggleSubject(subject.id)}
              >
                <CollapsibleContent className="ml-8 space-y-4">
                  {subject.units?.map((unit: any) => (
                    <div key={unit.id} className="flex items-center space-x-4">
                      <Checkbox
                        id={unit.id}
                        checked={selectedUnitIds.includes(unit.id)}
                        onCheckedChange={() => handleUnitChange(unit.id)}
                      />
                      <span className={`text-base ${
                        selectedUnitIds.includes(unit.id) 
                          ? 'text-purple-600 font-medium' 
                          : 'text-[rgb(var(--muted))]'
                      }`}>
                        {unit.name}
                      </span>
                      {selectedUnitIds.includes(unit.id) && (
                        <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
                      )}
                    </div>
                  ))}
                </CollapsibleContent>
              </Collapsible>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-base font-medium text-[rgb(var(--fg))]">No. of Questions</h2>
        <div className="flex items-center gap-6">
          <Input
            type="number"
            value={maxQuestions}
            onChange={(e) => setMaxQuestions(e.target.value)}
            className="w-24"
            min="0"
          />
          <Label className="text-base text-[rgb(var(--muted))]">Max allowed per block</Label>
          <span className="bg-[rgb(var(--surface))] text-[rgb(var(--muted))] text-base px-3 py-1.5 rounded">0</span>
        </div>
      </div>

      <div className="pt-8">
        <Button
          className="px-10 py-4 font-medium rounded-md text-base"
          onClick={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Creating…' : 'Create Test'}
        </Button>
        {error && <div className="text-red-500 mt-2">{error}</div>}
        {success && <div className="text-green-600 mt-2">Test created successfully!</div>}
      </div>
    </div>
  )
}

export default CreateTestForm
