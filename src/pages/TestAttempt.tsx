

import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { Button } from "../components/ui/button"
import { Card, CardContent } from "../components/ui/card"
import { RadioGroup, RadioGroupItem } from "../components/ui/radio-group"
import { Label } from "../components/ui/label"
import { Badge } from "../components/ui/badge"
import { Progress } from "../components/ui/progress"
import { ScrollArea } from "../components/ui/scroll-area"
import NavigatorPopup from "../components/ui/NavigatorPopup"
import PauseDialog from "../components/ui/PauseDialog"
import FeedbackDialog from "../components/ui/FeedbackDialog"
import {
  ArrowLeft,
  ArrowRight,
  Flag,
  Clock,
  Home,
  Pause,
  Settings,
  HelpCircle,
  BookOpen,
  Highlighter,
  Strikethrough,
  Grid3X3,
  Zap,
  CheckCircle,
  XCircle,
  List, // New icon for key points
} from "lucide-react"

// Remove mockQuestions and Question interface, define new types for API data
interface Passage {
  id: string;
  content: string;
}

interface ApiQuestion {
  id: string;
  text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
}

interface Question {
  id: string;
  question: string;
  options: { id: string; text: string }[];
  correctAnswer?: string; // Will be set from API response
  explanation?: string;   // Not provided by API initially
  flagged: boolean;
  answered: boolean;
  // Persisted per-question user state
  userAnswer?: string;
  isCorrect?: boolean | null;
  imageUrl?: string;
}

export default function TestAttempt() {
  const { testId } = useParams();
  const navigate = useNavigate();
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string>("");
  const [timeRemaining, setTimeRemaining] = useState(1021); // 00:17:01 in seconds
  const [questions, setQuestions] = useState<Question[]>([]);
  const [passage, setPassage] = useState<Passage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  // Add new state for explanation, imageUrl, and isCorrect
  const [explanation, setExplanation] = useState<string>("");
  const [imageUrl, setImageUrl] = useState<string>("");
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  // New state for key points
  const [keyPoints, setKeyPoints] = useState<string[]>([]);
  const [showKeyPoints, setShowKeyPoints] = useState(false); // To toggle visibility
  const [keyPointsLoading, setKeyPointsLoading] = useState(false);
  const [keyPointsError, setKeyPointsError] = useState<string | null>(null);


  const currentQuestion = questions[currentQuestionIndex];
  const totalQuestions = questions.length;
  const isLocked = currentQuestion?.isCorrect !== undefined && currentQuestion?.isCorrect !== null;

  // Fetch passage and questions
  useEffect(() => {
    async function fetchData() {
      console.log("useEffect: Starting data fetch...");
      setLoading(true);
      setError(null);
      try {
        // Fetch passage
        const passageRes = await fetch("http://localhost:8080/api/passages");
        if (!passageRes.ok) {
          const errorBody = await passageRes.text();
          console.error("Failed to fetch passage. Status:", passageRes.status, "Body:", errorBody);
          throw new Error(`Failed to fetch passage: ${passageRes.status}`);
        }
        const passageData: Passage[] = await passageRes.json();
        console.log("Passage data fetched:", passageData);
        const passageObj = passageData[0]; // Assuming only one passage for simplicity
        if (!passageObj || !passageObj.id) {
          throw new Error("No passage data found or passage is missing an 'id'.");
        }
        setPassage(passageObj);

        // Fetch questions for this passage
        const questionsRes = await fetch(`http://localhost:8080/api/questions?passageId=${passageObj.id}`);
        if (!questionsRes.ok) {
          const errorBody = await questionsRes.text();
          console.error("Failed to fetch questions. Status:", questionsRes.status, "Body:", errorBody);
          throw new Error(`Failed to fetch questions: ${questionsRes.status}`);
        }
        const questionsData: ApiQuestion[] = await questionsRes.json();
        console.log("Questions data fetched:", questionsData);
        // Map API questions to UI questions
        const mappedQuestions: Question[] = questionsData.map((q) => ({
          id: q.id,
          question: q.text,
          options: [
            { id: "A", text: q.option_a },
            { id: "B", text: q.option_b },
            { id: "C", text: q.option_c },
            { id: "D", text: q.option_d },
          ],
          flagged: false,
          answered: false,
        }));
        // Fetch server-side attempt state and merge
        let mergedQuestions = mappedQuestions;
        try {
          const attemptRes = await fetch(`http://localhost:8080/api/attempt-state?passageId=${passageObj.id}`);
          if (attemptRes.ok) {
            const attemptList: Array<{
              id: string;
              userAnswer?: string | null;
              isCorrect?: boolean | null;
              correctAnswer?: string | null;
              explanation?: string | null;
              imageUrl?: string | null;
            }> = await attemptRes.json();
            const byId = new Map(attemptList.map(a => [a.id, a]));
            mergedQuestions = mappedQuestions.map(mq => {
              const a = byId.get(mq.id);
              if (!a) return mq;
              return {
                ...mq,
                userAnswer: a.userAnswer ?? undefined,
                isCorrect: a.isCorrect ?? null,
                correctAnswer: a.correctAnswer ?? undefined,
                explanation: a.explanation ?? undefined,
                imageUrl: a.imageUrl ?? undefined,
                answered: a.userAnswer ? true : mq.answered,
              } as Question;
            });
          } else {
            console.warn('Attempt-state fetch failed with status', attemptRes.status);
          }
        } catch (e) {
          console.warn('Attempt-state fetch error', e);
        }
        setQuestions(mergedQuestions);
        setCurrentQuestionIndex(0);
      } catch (err: any) {
        console.error("Error during initial data fetch:", err);
        setError(err.message || "Unknown error during initial fetch");
      } finally {
        setLoading(false);
        console.log("Initial data fetch completed. Loading:", false);
      }
    }
    fetchData();
  }, []);

  // Timer effect
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 0) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const handleAnswerSelect = (answer: string) => {
    // Only record the selection and mark as answered; do NOT fetch/show response yet
    setSelectedAnswer(answer);
    setShowExplanation(false);
    setQuestions(prev => prev.map((q, idx) =>
      idx === currentQuestionIndex ? { ...q, answered: true, userAnswer: answer } : q
    ));
  };

  // New: submit the currently selected answer to backend and show feedback
  const handleSubmit = async () => {
    const q = currentQuestion;
    if (!q || !selectedAnswer) return;
    try {
      const response = await fetch("http://localhost:8080/api/submit-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: q.id, selectedAnswer })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Submit answer error:', response.status, errorText);
        throw new Error(`Failed to submit answer: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      // Apply response to local UI state
      setExplanation(data.explanation || "");
      setImageUrl(data.imageUrl || "");
      // Note: backend uses isCorrect; some previous code used 'correct'. Normalize here
      const normalizedCorrect = (typeof data.isCorrect === "boolean") ? data.isCorrect : (typeof data.correct === "boolean" ? data.correct : null);
      setIsCorrect(normalizedCorrect);
      setShowExplanation(true);

      // Persist evaluation into the question record
      setQuestions(prev => prev.map((qq, idx) => {
        if (idx !== currentQuestionIndex) return qq;
        return {
          ...qq,
          answered: true,
          userAnswer: selectedAnswer,
          isCorrect: normalizedCorrect,
          correctAnswer: data.correctAnswer ?? qq.correctAnswer,
          explanation: data.explanation ?? qq.explanation,
          imageUrl: data.imageUrl ?? qq.imageUrl,
        };
      }));

      // Optional: fetch key points after submit
      if (passage?.id) {
        fetchKeyPoints();
      }
    } catch (err: any) {
      console.error('Error submitting answer:', err);
      setExplanation("Could not get explanation from server.");
      setImageUrl("");
      setIsCorrect(null);
      setKeyPoints(["Could not retrieve key points from server."]);
      setKeyPointsError(err.message || "Failed to load key points.");
      setShowKeyPoints(true);
      setKeyPointsLoading(false);
    }
  };

  const handleNext = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex(prev => prev + 1)
    }
  }

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1)
    }
  }

  const handleFlag = () => {
    setQuestions(prev => prev.map((q, idx) =>
      idx === currentQuestionIndex ? { ...q, flagged: !q.flagged } : q
    ))
  }

  const handlePause = () => {
    // Handle pause logic here - could navigate away or show paused state
    console.log("Test paused")
  }

  const handleEndTest = () => {
    navigate("/qbank/previoustests")
  }

  const handleQuestionSelect = (index: number) => {
    setCurrentQuestionIndex(index)
  }

  // Modified function to fetch key points - still needs to be called
  // Now, it's called automatically from handleAnswerSelect
  const fetchKeyPoints = async () => {
    console.log("fetchKeyPoints: Initiated automatically.");
    if (!passage?.id) {
      console.warn("fetchKeyPoints: No passage ID available. Current passage state:", passage);
      setKeyPointsError("No passage ID available to fetch key points.");
      setKeyPointsLoading(false); // Ensure loading is reset
      return;
    }
    console.log("fetchKeyPoints: Attempting to fetch key points for passageId:", passage.id);
    setKeyPointsLoading(true);
    setKeyPointsError(null);
    setShowKeyPoints(true); // Ensure visibility is true when attempting to fetch

    try {
      const response = await fetch(`http://localhost:8080/api/keypoints?passageId=${passage.id}`);
      console.log("fetchKeyPoints: API response status:", response.status);
      if (!response.ok) {
        const errorText = await response.text();
        console.error('fetchKeyPoints: Fetch key points error:', response.status, errorText);
        throw new Error(`Failed to fetch key points: ${response.status} ${response.statusText}`);
      }
      const data: string[] = await response.json();
      console.log("fetchKeyPoints: Fetched key points data:", data);
      setKeyPoints(data);
    } catch (err: any) {
      console.error('fetchKeyPoints: Error fetching key points:', err);
      setKeyPoints(["Could not retrieve key points from server."]);
      setKeyPointsError(err.message || "Failed to load key points.");
    } finally {
      setKeyPointsLoading(false);
      console.log("fetchKeyPoints: Key points fetch completed. Loading:", false);
    }
  };


  // Log state changes for debugging rendering
  useEffect(() => {
    console.log("Render Update: showKeyPoints:", showKeyPoints, "keyPointsLoading:", keyPointsLoading, "keyPointsError:", keyPointsError, "keyPoints:", keyPoints);
  }, [showKeyPoints, keyPointsLoading, keyPointsError, keyPoints]);

  // Restore per-question UI state when navigating between questions
  useEffect(() => {
    const q = questions[currentQuestionIndex];
    if (!q) return;
    setSelectedAnswer(q.userAnswer || "");
    // Only show explanation if the question was actually submitted/evaluated
    const wasSubmitted = q.isCorrect !== undefined && q.isCorrect !== null;
    setShowExplanation(!!wasSubmitted);
    setExplanation(q.explanation || "");
    setImageUrl(q.imageUrl || "");
    setIsCorrect(q.isCorrect ?? null);
    // Key points are passage-level; keep existing behavior (do not auto-fetch on nav)
  }, [currentQuestionIndex, questions]);

  // Persist attempt to localStorage on changes
  useEffect(() => {
    if (!passage?.id || questions.length === 0) return;
    const attemptKey = `attempt:${passage.id}`;
    const payload = {
      currentQuestionIndex,
      questions: questions.map(q => ({
        id: q.id,
        userAnswer: q.userAnswer ?? null,
        isCorrect: q.isCorrect ?? null,
        correctAnswer: q.correctAnswer ?? null,
        explanation: q.explanation ?? null,
        imageUrl: q.imageUrl ?? null,
      })),
    };
    try {
      localStorage.setItem(attemptKey, JSON.stringify(payload));
    } catch (e) {
      console.warn('Failed to persist attempt to localStorage', e);
    }
  }, [passage?.id, questions, currentQuestionIndex]);


  const getOptionClass = (optionId: string) => {
    if (!selectedAnswer || isCorrect === null) return ""

    // Use API response for correct answer detection
    if (isCorrect && optionId === selectedAnswer) {
      return "bg-green-100 border-green-500 text-green-800"
    } else if (!isCorrect && optionId === selectedAnswer) {
      return "bg-red-100 border-red-500 text-red-800"
    }

    // Show correct answer if available from API and user was wrong
    if (!isCorrect && currentQuestion?.correctAnswer && optionId === currentQuestion.correctAnswer) {
      return "bg-green-100 border-green-500 text-green-800"
    }

    return ""
  }

  // Update render logic to use passage and questions
  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-xl">Loading...</div>;
  }
  if (error) {
    return <div className="min-h-screen flex items-center justify-center text-xl text-red-600">{error}</div>;
  }
  if (!passage || questions.length === 0) {
    return <div className="min-h-screen flex items-center justify-center text-xl">No passage or questions found.</div>;
  }

  return (
    <div className="min-h-screen bg-[rgb(var(--bg))] text-[rgb(var(--fg))]">
      {/* Header */}
      <div className="bg-[rgb(var(--surface))] px-6 py-4 flex items-center justify-between border-b border-[rgb(var(--border))]/60">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-medium text-[rgb(var(--fg))]">Medical College Admission Test - swaroop reddy</h1>
        </div>

        <div className="flex items-center gap-8">
          <div className="text-center">
            <div className="text-sm font-medium text-[rgb(var(--fg))]">Test Id: {testId || "396167553"} (Untutored, Timed)</div>
            <div className="text-sm text-[rgb(var(--fg))]/60">QId: 400982 (5365993)</div>
          </div>

          <div className="flex items-center gap-2 text-[rgb(var(--fg))]">
            <Clock className="h-5 w-5" />
            <span className="text-sm font-medium">Time Remaining: {formatTime(timeRemaining)}</span>
          </div>

          <div className="flex items-center gap-2 text-[rgb(var(--fg))]">
            <BookOpen className="h-5 w-5" />
            <span className="text-sm font-medium">{currentQuestionIndex + 1} of {totalQuestions}</span>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-[rgb(var(--surface))] px-6 py-3 flex items-center justify-between border-b border-[rgb(var(--border))]/60">
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            className="bg-yellow-500 text-black hover:bg-yellow-600 focus:bg-yellow-600 active:bg-yellow-700 border-0 font-medium px-4 py-2 h-8 shadow-sm transition-colors duration-200"
          >
            <Highlighter className="h-4 w-4 mr-2" />
            Highlight
          </Button>
          <Button
            size="sm"
            className="text-[rgb(var(--fg))] border-[rgb(var(--border))]/60 hover:bg-[rgb(var(--surface))]/60 focus:bg-[rgb(var(--surface))]/60 active:bg-[rgb(var(--surface))]/80 font-medium px-4 py-2 h-8 bg-transparent border transition-colors duration-200"
          >
            <Strikethrough className="h-4 w-4 mr-2" />
            Strikethrough
          </Button>
          {/* REMOVED: Key Points Button */}
          <FeedbackDialog />
        </div>

        <div className="flex items-center gap-3">
          <Button
            size="sm"
            className="text-[rgb(var(--fg))] border-[rgb(var(--border))]/60 hover:bg-[rgb(var(--surface))]/60 focus:bg-[rgb(var(--surface))]/60 active:bg-[rgb(var(--surface))]/80 h-8 w-8 p-0 bg-transparent border transition-colors duration-200"
          >
            <HelpCircle className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            className="text-[rgb(var(--fg))] border-[rgb(var(--border))]/60 hover:bg-[rgb(var(--surface))]/60 focus:bg-[rgb(var(--surface))]/60 active:bg-[rgb(var(--surface))]/80 h-8 w-8 p-0 bg-transparent border transition-colors duration-200"
          >
            <Settings className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            className="text-[rgb(var(--fg))] border-[rgb(var(--border))]/60 hover:bg-[rgb(var(--surface))]/60 focus:bg-[rgb(var(--surface))]/60 active:bg-[rgb(var(--surface))]/80 h-8 w-8 p-0 bg-transparent border transition-colors duration-200"
          >
            <Zap className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            className="text-[rgb(var(--fg))] border-[rgb(var(--border))]/60 hover:bg-[rgb(var(--surface))]/60 focus:bg-[rgb(var(--surface))]/60 active:bg-[rgb(var(--surface))]/80 h-8 w-8 p-0 bg-transparent border transition-colors duration-200"
          >
            <Grid3X3 className="h-4 w-4" />
          </Button>
          <Button
            onClick={handleFlag}
            size="sm"
            className={`font-medium px-4 py-2 h-8 border transition-colors duration-200 ${
              currentQuestion?.flagged 
                ? "bg-orange-500 text-white border-orange-600 hover:bg-orange-600" 
                : "text-[rgb(var(--fg))] border-[rgb(var(--border))]/60 hover:bg-[rgb(var(--surface))]/60 focus:bg-[rgb(var(--surface))]/60 active:bg-[rgb(var(--surface))]/80 bg-transparent"
            }`}
          >
            <Flag className="h-4 w-4 mr-2" />
            {currentQuestion?.flagged ? "Flagged" : "Flag for Review"}
          </Button>
        </div>
      </div>

      {/* Pause Button */}
      <div className="flex justify-center py-3 bg-[rgb(var(--surface))]">
        <PauseDialog onPause={handlePause} />
      </div>

      {/* Main Content */}
      <div className="flex h-[calc(100vh-200px)]">
        {/* Left Side - Passage */}
        <div className="w-1/2 bg-[rgb(var(--card))] text-[rgb(var(--fg))] border-r border-[rgb(var(--border))]/60">
          <ScrollArea className="h-full">
            <div className="p-8">
              <div className="space-y-6">
                <h2 className="text-xl font-semibold text-[rgb(var(--fg))]">
                  Passage 1 (Questions 1–6)
                </h2>

                <div className="text-base leading-relaxed space-y-6 text-[rgb(var(--fg))]/80">
                  <p className="text-justify">
                    {passage.content}
                  </p>

                  {/* Molecular Structure Placeholder - UNCOMMENT THIS IF YOU WANT THE IMAGE TO APPEAR */}
                  {/*
                  <div className="my-8 flex justify-center">
                    <div className="w-64 h-40 bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center shadow-sm">
                      <div className="text-center text-gray-500">
                        <div className="mb-2 font-medium">Molecular Structure</div>
                        <div className="text-sm">Figure 1</div>
                      </div>
                    </div>
                  </div>

                  <div className="text-center text-base font-semibold text-gray-900">
                    <strong>Figure 1</strong> Structure of phenacetin
                  </div>
                  */}

                  {/* Key Points Section - REMAINS HERE */}
                  
                </div>
              </div>
            </div>
          </ScrollArea>
        </div>

        {/* Right Side - Question */}
        <div className="w-1/2 bg-[rgb(var(--card))] text-[rgb(var(--fg))]">
          <ScrollArea className="h-full">
            <div className="p-8">
              <div className="space-y-8">
                <div className="flex justify-between items-center">
                  <h2 className="text-xl font-semibold text-[rgb(var(--fg))]">Question {currentQuestionIndex + 1}</h2>
                  {currentQuestion?.flagged && (
                    <Badge variant="outline" className="text-orange-600 border-orange-600 bg-orange-50">
                      <Flag className="h-3 w-3 mr-1" />
                      Flagged
                    </Badge>
                  )}
                </div>

                <p className="text-base leading-relaxed text-[rgb(var(--fg))]/80">
                  {currentQuestion?.question}
                </p>

                {/* Answer Options */}
                <RadioGroup
                  value={selectedAnswer}
                  onValueChange={isLocked ? () => {} : handleAnswerSelect}
                  className={`space-y-3 ${isLocked ? 'opacity-90' : ''}`}
                >
                  {currentQuestion?.options.map((option) => (
                    <div
                      key={option.id}
                      className={`flex items-start space-x-4 p-3 rounded-lg transition-all duration-200 ${getOptionClass(option.id)} ${isLocked ? 'cursor-not-allowed' : ''}`}
                      title={isLocked ? 'Answer submitted. Editing disabled.' : ''}
                    >
                      <RadioGroupItem
                        value={option.id}
                        id={option.id}
                        className="mt-1 text-[rgb(var(--fg))]"
                        disabled={isLocked}
                      />
                      <Label
                        htmlFor={option.id}
                        className="flex-1 cursor-pointer text-base leading-relaxed"
                      >
                        <span className="font-semibold mr-3">{option.id}.</span>
                        {option.text}
                      </Label>
                      {/* Show icons based on API response only */}
                      {selectedAnswer && isCorrect === true && option.id === selectedAnswer && (
                        <CheckCircle className="h-5 w-5 text-green-600 mt-1" />
                      )}
                      {selectedAnswer && isCorrect === false && option.id === selectedAnswer && (
                        <XCircle className="h-5 w-5 text-red-600 mt-1" />
                      )}
                      {selectedAnswer && isCorrect === false && currentQuestion?.correctAnswer && option.id === currentQuestion.correctAnswer && (
                        <CheckCircle className="h-5 w-5 text-green-600 mt-1" />
                      )}
                    </div>
                  ))}
                </RadioGroup>

                {/* Submit Button */}
                <div className="flex justify-end">
                  <Button
                    onClick={handleSubmit}
                    disabled={!selectedAnswer || (currentQuestion?.isCorrect !== undefined && currentQuestion?.isCorrect !== null)}
                    className="bg-[rgb(var(--primary))] hover:bg-[rgb(var(--primary))]/90 focus:bg-[rgb(var(--primary))]/90 active:bg-[rgb(var(--primary))]/80 disabled:bg-[rgb(var(--muted-fg))]/30 disabled:opacity-50 text-[rgb(var(--on-primary))] font-medium px-6 py-2 h-10 shadow-sm transition-colors duration-200"
                  >
                    {currentQuestion?.isCorrect !== undefined && currentQuestion?.isCorrect !== null ? 'Submitted' : 'Submit'}
                  </Button>
                </div>

                {/* Answer Feedback - Only show based on API response */}
                {showExplanation && isCorrect !== null && (
                  <div className="mt-6">
                    <div className={`p-4 rounded-lg border-l-4 ${
                      isCorrect
                        ? "bg-green-50 border-green-500"
                        : "bg-red-50 border-red-500"
                    }`}>
                      <div className="flex items-center gap-2 mb-2">
                        {isCorrect ? (
                          <CheckCircle className="h-5 w-5 text-green-600" />
                        ) : (
                          <XCircle className="h-5 w-5 text-red-600" />
                        )}
                        <span className={`font-semibold ${
                          isCorrect ? "text-green-800" : "text-red-800"
                        }`}>
                          {isCorrect ? "Correct!" : "Incorrect"}
                        </span>
                      </div>
                      {!isCorrect && currentQuestion?.correctAnswer && (
                        <p className="text-red-700 text-sm">
                          The correct answer is {currentQuestion.correctAnswer}.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Explanation Section */}
                {showExplanation && explanation && (
                  <div className="mt-8 p-6 bg-[rgb(var(--surface))] border border-[rgb(var(--border))]/60 rounded-lg">
                    <h3 className="text-lg font-semibold text-[rgb(var(--fg))] mb-4 flex items-center gap-2">
                      <BookOpen className="h-5 w-5" />
                      Explanation
                    </h3>

                    <div className="space-y-6">
                      <p className="text-base leading-relaxed text-[rgb(var(--fg))]/80">{explanation}</p>
                      {imageUrl && (
                        <div className="flex justify-center">
                          <img src={imageUrl} alt="Explanation visual" className="rounded-lg w-80 h-60 object-cover" />
                        </div>
                      )}
                    </div>
                    {showKeyPoints && (
                    <div className="mt-8 p-6 bg-purple-50 border border-purple-200 rounded-lg">
                      <h3 className="text-lg font-semibold text-purple-900 mb-4 flex items-center gap-2">
                        <List className="h-5 w-5" />
                        Key Points
                      </h3>
                      {keyPointsLoading && <p className="text-[rgb(var(--fg))]/60">Generating key points...</p>}
                      {keyPointsError && <p className="text-red-600">{keyPointsError}</p>}
                      {!keyPointsLoading && !keyPointsError && keyPoints.length > 0 && (
                        <ul className="list-disc pl-5 space-y-2 text-[rgb(var(--fg))]/80">
                          {keyPoints.map((point, index) => (
                            <li key={index}>{point}</li>
                          ))}
                        </ul>
                      )}
                      {!keyPointsLoading && !keyPointsError && keyPoints.length === 0 && (
                          <p className="text-[rgb(var(--fg))]/60">No key points generated.</p>
                      )}
                    </div>
                  )}
                  </div>
                )}
              </div>
            </div>
          </ScrollArea>
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className="bg-[rgb(var(--surface))] px-6 py-4 flex justify-between items-center border-t border-[rgb(var(--border))]/60">
        <div className="flex gap-4">
          <Button
            onClick={handleEndTest}
            className="bg-[rgb(var(--primary))] hover:bg-[rgb(var(--primary))]/90 focus:bg-[rgb(var(--primary))]/90 active:bg-[rgb(var(--primary))]/80 text-[rgb(var(--on-primary))] font-medium px-6 py-2 h-10 shadow-sm transition-colors duration-200"
          >
            <Home className="h-4 w-4 mr-2" />
            End
          </Button>
        </div>

        <div className="flex gap-4">
          <Button
            onClick={handlePrevious}
            disabled={currentQuestionIndex === 0}
            className="bg-[rgb(var(--primary))] hover:bg-[rgb(var(--primary))]/90 focus:bg-[rgb(var(--primary))]/90 active:bg-[rgb(var(--primary))]/80 disabled:bg-[rgb(var(--muted-fg))]/30 disabled:opacity-50 text-[rgb(var(--on-primary))] font-medium px-6 py-2 h-10 shadow-sm transition-colors duration-200"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Previous
          </Button>

          <NavigatorPopup
            questions={questions}
            currentQuestionIndex={currentQuestionIndex}
            totalQuestions={totalQuestions}
            onQuestionSelect={handleQuestionSelect}
          />

          <Button
            onClick={handleNext}
            disabled={currentQuestionIndex === totalQuestions - 1}
            className="bg-[rgb(var(--primary))] hover:bg-[rgb(var(--primary))]/90 focus:bg-[rgb(var(--primary))]/90 active:bg-[rgb(var(--primary))]/80 disabled:bg-[rgb(var(--muted-fg))]/30 disabled:opacity-50 text-[rgb(var(--on-primary))] font-medium px-6 py-2 h-10 shadow-sm transition-colors duration-200"
          >
            Next
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  )
}