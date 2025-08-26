import { useState, useEffect, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { SidebarProvider } from "../../components/ui/sidebar"
// import { AppSidebar } from "../../components/AppSidebar"
// import { TopHeader } from "../../components/TopHeader"
import { Button } from "../../components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card"
import { Input } from "../../components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table"
import { Badge } from "../../components/ui/badge"
import { Play, List, Edit } from "lucide-react"
import { 
  Pagination, 
  PaginationContent, 
  PaginationItem, 
  PaginationLink, 
  PaginationNext, 
  PaginationPrevious 
} from "../../components/ui/pagination"

export default function PreviousTests() {
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState("")
  const [showColumns, setShowColumns] = useState("Columns")
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [testResults, setTestResults] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [subjects, setSubjects] = useState<any[]>([])

  useEffect(() => {
    setLoading(true)
    setError(null)
    fetch("http://localhost:8080/api/tests")
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to fetch tests")
        const data = await res.json()
        // Debug: inspect sample to verify shape
        if (Array.isArray(data) && data.length > 0) {
          console.log("PreviousTests sample:", data[0])
        }
        setTestResults(data)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  // Fetch subjects for id->name mapping (to show names when only IDs are stored)
  useEffect(() => {
    fetch("http://localhost:8080/api/subjects")
      .then(res => res.json())
      .then(data => setSubjects(Array.isArray(data) ? data : []))
      .catch(() => setSubjects([]))
  }, [])

  const subjectNameById = useMemo(() => {
    const map = new Map<string, string>()
    subjects.forEach((s: any) => {
      if (s?.id) map.set(String(s.id), s.name || s.title || "")
      if (s?._id) map.set(String(s._id), s.name || s.title || "")
    })
    return map
  }, [subjects])

  const unitNameById = useMemo(() => {
    const map = new Map<string, string>()
    subjects.forEach((s: any) => {
      const units = Array.isArray(s?.units) ? s.units : []
      units.forEach((u: any) => {
        if (u?.id) map.set(String(u.id), u.name || u.title || "")
        if (u?._id) map.set(String(u._id), u.name || u.title || "")
      })
    })
    return map
  }, [subjects])

  // More robust helpers to support various backend shapes
  function getSubjects(subjectsInput: any, subjectIds?: any): string {
    // Accepts array of strings or objects, or an object with subjects/subjectsAndUnits array
    let arr = subjectsInput
    if (!Array.isArray(arr)) {
      if (Array.isArray(subjectsInput?.subjectsAndUnits)) arr = subjectsInput.subjectsAndUnits
      else if (Array.isArray(subjectsInput?.subjects)) arr = subjectsInput.subjects
      else arr = []
    }
    const subjectsFromShape = arr
      .map((s: any) => (typeof s === "string" ? s : s?.subject ?? s?.name ?? s?.title ?? ""))
      .filter(Boolean)
    if (subjectsFromShape.length > 0) return subjectsFromShape.join(", ")
    // Fallback: if we only have IDs
    const ids = Array.isArray(subjectIds) ? subjectIds : []
    const names = ids.map((id: any) => subjectNameById.get(String(id)) || "").filter(Boolean)
    return names.join(", ")
  }

  function getUnits(subjectsInput: any, unitIds?: any): string {
    // Accepts same shapes as above; drills into units arrays that may be strings or objects
    let arr = subjectsInput
    if (!Array.isArray(arr)) {
      if (Array.isArray(subjectsInput?.subjectsAndUnits)) arr = subjectsInput.subjectsAndUnits
      else if (Array.isArray(subjectsInput?.subjects)) arr = subjectsInput.subjects
      else arr = []
    }
    const units = arr.flatMap((s: any) => {
      const unitsArr = Array.isArray(s?.units) ? s.units : []
      return unitsArr.map((u: any) => (typeof u === "string" ? u : u?.unit ?? u?.name ?? "")).filter(Boolean)
    })
    if (units.length > 0) return units.join(", ")
    // Fallback: use unitIds mapping
    const ids = Array.isArray(unitIds) ? unitIds : []
    const names = ids.map((id: any) => unitNameById.get(String(id)) || "").filter(Boolean)
    return names.join(", ")
  }

   const handleViewTest = (testId: string) => {
    console.log("Resuming test:", testId)
    navigate(`/qbank/test/${testId}`)
  }

  const handleViewDetails = (testId: string) => {
    console.log("Viewing details for test:", testId)
    alert(`Viewing details for test ${testId}`)
  }

  const handleAnalyzeTest = (testId: string) => {
    console.log("Analyzing test:", testId)
    alert(`Analyzing test ${testId}`)
  }

  const filteredResults = testResults.filter(test =>
    (test.title?.toLowerCase() ?? "").includes(searchTerm.toLowerCase()) ||
    (getSubjects(test.subjectsAndUnits, test.subjectIds || test.subjectIDs)?.toLowerCase() ?? "").includes(searchTerm.toLowerCase()) ||
    (test.testMode?.toLowerCase() ?? "").includes(searchTerm.toLowerCase())
  )

  const totalPages = Math.ceil(filteredResults.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentResults = filteredResults.slice(startIndex, endIndex)

  return (
    <SidebarProvider>
      {/* <div className="min-h-screen flex w-full bg-gray-50">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          <TopHeader /> */}
          
          <main className="flex-1 overflow-auto p-6 bg-[rgb(var(--surface))]">
            <Card className="w-full">
              <CardHeader>
                <CardTitle className="text-2xl font-semibold">Previous Tests</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-[rgb(var(--muted))]">Show:</span>
                    <Select value={showColumns} onValueChange={setShowColumns}>
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Columns">Columns</SelectItem>
                        <SelectItem value="All">All</SelectItem>
                        <SelectItem value="Essential">Essential</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="Search tests..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-64"
                    />
                  </div>
                </div>

                <div className="border border-[rgb(var(--border))]/30 rounded-lg overflow-hidden">
                  {loading ? (
                    <div className="p-8 text-center text-[rgb(var(--muted))]">Loading...</div>
                  ) : error ? (
                    <div className="p-8 text-center text-red-500">{error}</div>
                  ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-[rgb(var(--surface))]">
                        <TableHead className="font-semibold text-[rgb(var(--muted))] text-xs">SCORE</TableHead>
                        <TableHead className="font-semibold text-[rgb(var(--muted))] text-xs">NAME</TableHead>
                        <TableHead className="font-semibold text-[rgb(var(--muted))] text-xs">DATE</TableHead>
                        <TableHead className="font-semibold text-[rgb(var(--muted))] text-xs">MODE</TableHead>
                        <TableHead className="font-semibold text-[rgb(var(--muted))] text-xs">Q.POOL</TableHead>
                        <TableHead className="font-semibold text-[rgb(var(--muted))] text-xs">SUBJECTS</TableHead>
                        <TableHead className="font-semibold text-[rgb(var(--muted))] text-xs">UNITS</TableHead>
                        <TableHead className="font-semibold text-[rgb(var(--muted))] text-xs"># QS</TableHead>
                        <TableHead className="font-semibold text-[rgb(var(--muted))] text-xs">ACTIONS</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {currentResults.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={9} className="text-center text-[rgb(var(--muted))]">No tests found.</TableCell>
                        </TableRow>
                      ) : (
                        currentResults.map((test, idx) => (
                          <TableRow key={test.id || test._id || idx} className="hover:bg-[rgb(var(--surface))]">
                            <TableCell>
                              <div className="flex items-center">
                                <div className="w-10 h-10 bg-[rgb(var(--surface))] rounded-full flex items-center justify-center text-sm font-medium text-[rgb(var(--muted))]">
                                  N/A
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="font-medium text-[rgb(var(--fg))]">{test.title ?? "N/A"}</TableCell>
                            <TableCell className="text-[rgb(var(--muted))]">
                              {test.createdAt ? new Date(test.createdAt).toLocaleDateString() : "N/A"}
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary" className="text-xs">
                                {test.testMode ?? "N/A"}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-[rgb(var(--muted))]">{test.questionMode?.type ?? "N/A"}</TableCell>
                            <TableCell className="text-[rgb(var(--muted))]">{getSubjects(test.subjectsAndUnits ?? test.subjects, test.subjectIds || test.subjectIDs)}</TableCell>
                            <TableCell className="text-[rgb(var(--muted))]">{getUnits(test.subjectsAndUnits ?? test.subjects, test.unitIds || test.unitIDs)}</TableCell>
                            <TableCell className="text-[rgb(var(--muted))]">{test.numberOfQuestions ?? "N/A"}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleViewTest(test.id || test._id || idx)}
                                  className="h-8 w-8 p-0 text-[rgb(var(--primary))] hover:brightness-110 hover:bg-[rgb(var(--primary))]/10"
                                  title="View Test"
                                >
                                  <Play className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleViewDetails(test.id || test._id || idx)}
                                  className="h-8 w-8 p-0 text-[rgb(var(--primary))] hover:brightness-110 hover:bg-[rgb(var(--primary))]/10"
                                  title="View Details"
                                >
                                  <List className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleAnalyzeTest(test.id || test._id || idx)}
                                  className="h-8 w-8 p-0 text-[rgb(var(--primary))] hover:brightness-110 hover:bg-[rgb(var(--primary))]/10"
                                  title="Analyze Test"
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-[rgb(var(--muted))]">Items per page:</span>
                    <Select value={itemsPerPage.toString()} onValueChange={(value) => setItemsPerPage(Number(value))}>
                      <SelectTrigger className="w-20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">5</SelectItem>
                        <SelectItem value="10">10</SelectItem>
                        <SelectItem value="20">20</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-[rgb(var(--muted))]">
                      {startIndex + 1} - {Math.min(endIndex, filteredResults.length)} of {filteredResults.length}
                    </span>
                    
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious 
                            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                            className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                          />
                        </PaginationItem>
                        
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                          <PaginationItem key={page}>
                            <PaginationLink
                              onClick={() => setCurrentPage(page)}
                              isActive={currentPage === page}
                              className="cursor-pointer"
                            >
                              {page}
                            </PaginationLink>
                          </PaginationItem>
                        ))}
                        
                        <PaginationItem>
                          <PaginationNext 
                            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                            className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  </div>
                </div>
              </CardContent>
            </Card>
          </main>
        {/* </div>
      </div> */}
    </SidebarProvider>
  )
}
