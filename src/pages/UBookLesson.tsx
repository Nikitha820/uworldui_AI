import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Settings, Search, X, BookOpen, Lightning, Notebook, FilePlus } from '../icons';
import { LessonsApi, PdfApi, ChaptersApi, UnitsApi } from '../api/subjects';
import { API_ORIGIN } from '../api/client';
import type { LessonDto, PdfFileDto, ChapterDto, UnitDto } from '../api/types';
import { Document, Page, pdfjs } from 'react-pdf';
// Vite: load worker from pdfjs-dist via URL import so the worker can be fetched correctly
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.js?url';
pdfjs.GlobalWorkerOptions.workerSrc = workerSrc as string;
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';
import { withLessonNumberPrefix } from '../utils/format';
import { scrollToLessonPdfSectionByText } from '../utils/pdfScroll';
import VideoPlayer, { type VideoPlayerRef } from '../components/VideoPlayer';
import { useHeader } from '../contexts/HeaderContext';

// TypeScript declarations for requestIdleCallback (if not already available)
interface IdleDeadline {
  timeRemaining(): number;
  didTimeout: boolean;
}

// Type for PDF text content items that we'll use internally
interface PdfTextItem {
  str: string;
  dir?: string;
  width?: number;
  height?: number;
  transform?: number[];
  fontName?: string;
  hasEOL?: boolean;
}

// Lightweight debounce hook for smoother search UX
function useDebouncedValue<T>(value: T, delay: number) {
  const [debounced, setDebounced] = React.useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced as T;
}


export default function UBookLessonPage() {
  const { lessonId } = useParams();
  const headerContext = useHeader();
  const [lesson, setLesson] = useState<LessonDto | null>(null);
  const [pdfFiles, setPdfFiles] = useState<PdfFileDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [textLowerByPage, setTextLowerByPage] = useState<Record<number, string[]>>({});

  const [chapterBounds, setChapterBounds] = useState<{ start?: number; end?: number }>({});
  const [lessonsInChapter, setLessonsInChapter] = useState<LessonDto[]>([]);
  const [chapter, setChapter] = useState<ChapterDto | null>(null);
  const [unit, setUnit] = useState<UnitDto | null>(null);
  const [allChapters, setAllChapters] = useState<ChapterDto[]>([]);
  const [activeTab, setActiveTab] = useState<'lessons' | 'flashcards' | 'notebook' | 'annotations'>('lessons');
  const pdfContainerRef = useRef<HTMLDivElement>(null);
  const tocContainerRef = useRef<HTMLDivElement>(null);
  const activeLessonRef = useRef<HTMLButtonElement | null>(null);
  const prevActiveRef = useRef<number | null>(null);
  const videoPlayerRef = useRef<VideoPlayerRef>(null);

  const [pdfWidth, setPdfWidth] = useState<number | undefined>(undefined);
  const [isSynchronizing, setIsSynchronizing] = useState(false);
  const navigate = useNavigate();

  // Handle lesson click with video synchronization and PDF auto-scroll (UWorld-style)
  const handleLessonClick = useCallback(async (clickedLesson: LessonDto) => {
    console.log('🎯 Lesson clicked:', clickedLesson.title);
    console.log('🔍 Debug info:', {
      clickedLessonId: clickedLesson.id,
      currentLessonId: lesson?.id,
      isSameLesson: clickedLesson.id === lesson?.id,
      textLowerByPageKeys: Object.keys(textLowerByPage),
      chapterBounds,
      pdfContainerRef: !!pdfContainerRef.current
    });
    


    // If clicking on the same lesson, synchronize video and scroll PDF
    if (clickedLesson.id === lesson?.id) {
      setIsSynchronizing(true);

      try {
        // For now, just play the video from the beginning since we don't have timing info
        if (videoPlayerRef.current) {
          videoPlayerRef.current.seekTo(0);
          // Play the video if it's not already playing
          if (!videoPlayerRef.current.isPlaying()) {
            videoPlayerRef.current.play();
          }
        }

        // Auto-scroll PDF to the lesson's section using frontend-only approach
        const chapterStart = chapterBounds.start ?? 1;

        // Use frontend-only approach (search by lesson title)
        if (Object.keys(textLowerByPage).length > 0) {
          console.log('🔄 Re-scrolling to current lesson:', clickedLesson.title);
          await scrollToLessonPdfSectionByText(clickedLesson, pdfContainerRef, textLowerByPage, chapterStart);
        }
      } finally {
        setIsSynchronizing(false);
      }
      return;
    }

    // For different lessons: Immediate PDF scroll + navigation (UWorld-style behavior)
    setIsSynchronizing(true);

    try {
      // Immediate PDF auto-scroll before navigation for instant feedback
      const chapterStart = chapterBounds.start ?? 1;
      const hasTextData = Object.keys(textLowerByPage).length > 0;

      console.log('⚡ Immediate PDF scroll attempt for:', clickedLesson.title);
      console.log('📄 Text data available:', hasTextData, 'pages:', Object.keys(textLowerByPage).length);
      console.log('📖 Chapter start:', chapterStart);

      if (hasTextData) {
        console.log('🎯 Executing immediate PDF scroll...');
        await scrollToLessonPdfSectionByText(clickedLesson, pdfContainerRef, textLowerByPage, chapterStart);
      } else {
        console.warn('⚠️ PDF text not yet extracted, will rely on useEffect after navigation');
      }

      // Then navigate to the new lesson
      navigate(`/ubooks/lesson/${clickedLesson.id}`);
    } finally {
      setIsSynchronizing(false);
    }
  }, [lesson?.id, navigate, chapterBounds.start, textLowerByPage, pdfContainerRef]);


  // Search functionality
  const [searchQuery, setSearchQuery] = useState(''); // raw input, debounced for compute
  const [textItemsByPage, setTextItemsByPage] = useState<Record<number, PdfTextItem[]>>({});
  const [matchesByPage, setMatchesByPage] = useState<Record<number, Array<{ itemIndex: number; start: number; length: number; globalIndex: number }>>>({});
  const totalMatches = useMemo(() => Object.values(matchesByPage).reduce((sum, arr) => sum + arr.length, 0), [matchesByPage]);
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // When activeMatchIndex changes, toggle active class and scroll that match into view
  const debouncedQuery = useDebouncedValue(searchQuery, 300); // Increased debounce delay

  useEffect(() => {
    if (!debouncedQuery.trim() || totalMatches === 0) return;

    // Use multiple attempts with increasing delays to ensure DOM elements are ready
    const attemptHighlighting = (attempt: number = 1) => {
      const container = pdfContainerRef.current;
      if (!container) {
        console.log('No PDF container found');
        return;
      }

      // Remove previous active class from all elements
      container.querySelectorAll('.pdf-search-mark.active').forEach(el => {
        el.classList.remove('active');
      });

      // Add active class to current match
      const el = container.querySelector(`[data-match-idx="${activeMatchIndex}"]`) as HTMLElement | null;
      console.log(`Attempt ${attempt}: Looking for match with index ${activeMatchIndex}`, el);

      if (el) {
        el.classList.add('active');
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        prevActiveRef.current = activeMatchIndex;
        console.log(`Attempt ${attempt}: Successfully added active to match ${activeMatchIndex}`, el);
      } else {
        console.log(`Attempt ${attempt}: No element found for match index ${activeMatchIndex}`);

        // If first few attempts fail, try again with longer delay
        if (attempt < 5) {
          const delay = attempt * 100; // Increasing delay: 100ms, 200ms, 300ms, 400ms
          setTimeout(() => attemptHighlighting(attempt + 1), delay);
        } else {
          // Debug: log all available match elements after final attempt
          const allMatches = container.querySelectorAll('[data-match-idx]');
          console.log('Final attempt failed. Available matches:', Array.from(allMatches).map(m => m.getAttribute('data-match-idx')));
        }
      }
    };

    // Start with immediate attempt
    attemptHighlighting(1);
  }, [activeMatchIndex, totalMatches, debouncedQuery]);

  // Additional effect to ensure first match gets highlighted when matches are found
  useEffect(() => {
    if (totalMatches > 0 && activeMatchIndex === 0 && debouncedQuery.trim()) {
      // Wait a bit longer for DOM to be ready, then ensure first match is highlighted
      const timeoutId = setTimeout(() => {
        const container = pdfContainerRef.current;
        if (container) {
          const firstMatch = container.querySelector('[data-match-idx="0"]');
          if (firstMatch && !firstMatch.classList.contains('active')) {
            console.log('Fallback: Ensuring first match is highlighted');
            // Remove any existing active classes
            container.querySelectorAll('.pdf-search-mark.active').forEach(el => {
              el.classList.remove('active');
            });
            // Add active class to first match
            firstMatch.classList.add('active');
            prevActiveRef.current = 0;
          }
        }
      }, 500); // Longer delay for fallback

      return () => clearTimeout(timeoutId);
    }
  }, [totalMatches, activeMatchIndex, debouncedQuery]);

  // Zoom functionality
  const [zoomLevel, setZoomLevel] = useState(100);
  const [showZoomDropdown, setShowZoomDropdown] = useState(false);
  const zoomDropdownRef = useRef<HTMLDivElement>(null);


  const toPdfUrl = (p?: string): string | undefined => {
    if (!p) return undefined;
    if (!/\.pdf(\?|$)/i.test(p)) return undefined;
    if (/^https?:\/\//i.test(p)) return p;
    if (/^file:\/\//i.test(p) || /[A-Za-z]:\\/.test(p)) return undefined; // local paths cannot be embedded
    // If only a filename is provided, default to /pdfs/<filename>
    let path = p;
    if (!p.includes('/')) path = `/pdfs/${p}`; // filename only → assume /pdfs/
    else if (!p.startsWith('/')) path = `/${p}`; // relative path
    return `${API_ORIGIN}${path}`;
  };



  useEffect(() => {
    // Lock page scroll while the UBook player is mounted
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, []);

  // Track PDF container width so Page renders crisply and resizes in real time
  useEffect(() => {
    const el = pdfContainerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setPdfWidth(el.clientWidth || undefined);
    });
    ro.observe(el);
    // Initial measure
    setPdfWidth(el.clientWidth || undefined);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!lessonId) return;
    (async () => {
      try {
        const l = await LessonsApi.get(lessonId);
        console.log('📹 Lesson data loaded:', {
          id: l.id,
          title: l.title,
          videoUrl: l.videoUrl,
          hasVideoUrl: !!l.videoUrl
        });
        setLesson(l);
        if (l.chapterId) {
          const [p, ch, lessons] = await Promise.all([
            PdfApi.byChapter(l.chapterId),
            ChaptersApi.get(l.chapterId).catch(() => null),
            LessonsApi.byChapter(l.chapterId).catch(() => []),
          ]);
          console.log('📄 PDF API Response:', {
            chapterId: l.chapterId,
            pdfFiles: p,
            pdfFilesLength: p.length
          });
          setPdfFiles(p);
          setLessonsInChapter(lessons);
          console.log('📚 All lessons in chapter:', lessons.map(lesson => ({
            id: lesson.id,
            title: lesson.title,
            videoUrl: lesson.videoUrl,
            hasVideoUrl: !!lesson.videoUrl
          })));
          if (ch) {
            setChapter(ch);
            setChapterBounds({ start: (ch as any).startPage, end: (ch as any).endPage });

            // Fetch unit information if chapter has unitId
            if (ch.unitId) {
              try {
                const unitData = await UnitsApi.get(ch.unitId);
                setUnit(unitData);
                
                // Fetch all chapters in this unit for navigation
                const allChaptersInUnit = await ChaptersApi.byUnit(ch.unitId);
                setAllChapters(allChaptersInUnit);
              } catch (error) {
                console.warn('Failed to fetch unit data:', error);
              }
            }
          }
        }
      } catch (e) {
        console.error('Failed to load lesson data:', e);
      } finally {
        setLoading(false);
      }
    })();
  }, [lessonId]);

  // Disabled: Auto-scroll active lesson into view within the TOC when lesson changes
  // User preference: TOC should only scroll when user manually scrolls, not when clicking lessons
  // useEffect(() => {
  //   // Don't scroll TOC during synchronization to keep it in place
  //   if (isSynchronizing) return;

  //   const activeEl = activeLessonRef.current;
  //   const container = tocContainerRef.current;
  //   if (!activeEl || !container) return;
  //   const activeTop = activeEl.offsetTop;
  //   const activeBottom = activeTop + activeEl.offsetHeight;
  //   const viewTop = container.scrollTop;
  //   const viewBottom = viewTop + container.clientHeight;
  //   if (activeTop < viewTop || activeBottom > viewBottom) {
  //     container.scrollTo({ top: activeTop - container.clientHeight / 2, behavior: 'smooth' });
  //   }
  // }, [lesson?.id, isSynchronizing]);

  // Scroll to lesson's PDF section when lesson changes
  useEffect(() => {
    if (!lesson) return;

    console.log('🔍 PDF Auto-scroll triggered for lesson:', lesson.title);
    console.log('📄 Available PDF pages:', Object.keys(textLowerByPage).length);
    console.log('📖 Chapter bounds:', chapterBounds);

    // Wait a bit for the PDF to render and text to be extracted before scrolling
    const timeoutId = setTimeout(async () => {
      const chapterStart = chapterBounds.start ?? 1;

      // Use frontend-only approach (search by lesson title)
      if (Object.keys(textLowerByPage).length > 0) {
        console.log('🎯 Attempting PDF auto-scroll for:', lesson.title);
        await scrollToLessonPdfSectionByText(lesson, pdfContainerRef, textLowerByPage, chapterStart);
      } else {
        console.warn('⚠️ PDF text not yet extracted, skipping auto-scroll');
      }
    }, 1500); // Increased timeout to give more time for PDF text extraction

    return () => clearTimeout(timeoutId);
  }, [lesson?.id, chapterBounds.start, textLowerByPage]);

  // Update header context when unit/chapter/lessons change
  useEffect(() => {
    if (unit && chapter && allChapters.length > 0) {
      const currentChapterIndex = allChapters.findIndex(c => c.id === chapter.id);
      const hasPrevious = currentChapterIndex > 0;
      const hasNext = currentChapterIndex >= 0 && currentChapterIndex < allChapters.length - 1;

      headerContext.setHeaderInfo({
        unitName: unit.name,
        chapterName: chapter.title,
        hasPreviousChapter: hasPrevious,
        hasNextChapter: hasNext,
        onPreviousChapter: hasPrevious ? () => {
          const prevChapter = allChapters[currentChapterIndex - 1];
          if (prevChapter && prevChapter.lessons && prevChapter.lessons.length > 0) {
            // Navigate to the first lesson of the previous chapter
            navigate(`/ubooks/lesson/${prevChapter.lessons[0].id}`);
          }
        } : undefined,
        onNextChapter: hasNext ? () => {
          const nextChapter = allChapters[currentChapterIndex + 1];
          if (nextChapter && nextChapter.lessons && nextChapter.lessons.length > 0) {
            // Navigate to the first lesson of the next chapter
            navigate(`/ubooks/lesson/${nextChapter.lessons[0].id}`);
          }
        } : undefined,
      });
    }

    // Clear header info when component unmounts
    return () => {
      headerContext.clearHeaderInfo();
    };
  }, [unit, chapter, allChapters, lesson?.id, headerContext, navigate]);

  // Keyboard navigation: Left/Right arrows to go previous/next chapter
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      // Ignore when typing in inputs or editable content
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName.toLowerCase();
        const isEditable = (target as HTMLElement).isContentEditable;
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || isEditable) return;
      }
      
      if (!chapter || !allChapters.length) return;
      
      const currentChapterIndex = allChapters.findIndex(c => c.id === chapter.id);
      if (currentChapterIndex < 0) return;
      
      if (e.key === 'ArrowLeft' && currentChapterIndex > 0) {
        e.preventDefault();
        const prevChapter = allChapters[currentChapterIndex - 1];
        if (prevChapter && prevChapter.lessons && prevChapter.lessons.length > 0) {
          navigate(`/ubooks/lesson/${prevChapter.lessons[0].id}`);
        }
      } else if (e.key === 'ArrowRight' && currentChapterIndex < allChapters.length - 1) {
        e.preventDefault();
        const nextChapter = allChapters[currentChapterIndex + 1];
        if (nextChapter && nextChapter.lessons && nextChapter.lessons.length > 0) {
          navigate(`/ubooks/lesson/${nextChapter.lessons[0].id}`);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [allChapters, chapter?.id, navigate]);

  // Build page match index when debouncedQuery or cached lowercase text changes
  useEffect(() => {
    const q = debouncedQuery.trim();
    if (!q) {
      setMatchesByPage({});
      setIsSearching(false);
      return;
    }

    setIsSearching(true);

    // Use requestIdleCallback for non-blocking search processing
    const searchWithIdleCallback = (deadline?: IdleDeadline) => {
      const lcq = q.toLowerCase();
      const newMatches: Record<number, Array<{ itemIndex: number; start: number; length: number; globalIndex: number }>> = {};
      let global = 0;

      const entries = Object.entries(textLowerByPage);
      let processedEntries = 0;

      // Process entries in chunks to avoid blocking the main thread
      const processChunk = () => {
        const chunkSize = 5; // Process 5 pages at a time
        const endIndex = Math.min(processedEntries + chunkSize, entries.length);

        for (let i = processedEntries; i < endIndex; i++) {
          const [pageStr, lowers] = entries[i];
          const page = Number(pageStr);
          const arr: Array<{ itemIndex: number; start: number; length: number; globalIndex: number }> = [];

          (lowers as string[]).forEach((lcs, idx) => {
            // Optimize search: only search if text item is long enough
            if (lcs.length < lcq.length) return;

            let pos = 0;
            while (true) {
              const found = lcs.indexOf(lcq, pos);
              if (found === -1) break;
              arr.push({ itemIndex: idx, start: found, length: lcq.length, globalIndex: global++ });
              pos = found + lcq.length;
            }
          });

          if (arr.length) newMatches[page] = arr;
        }

        processedEntries = endIndex;

        // If we have more to process and time remaining, continue
        if (processedEntries < entries.length) {
          if (deadline && deadline.timeRemaining() > 1) {
            processChunk();
          } else {
            // Schedule next chunk
            if (window.requestIdleCallback) {
              window.requestIdleCallback(searchWithIdleCallback);
            } else {
              setTimeout(() => searchWithIdleCallback(), 0);
            }
            return;
          }
        }

        // All done, update state
        setMatchesByPage(newMatches);
        const newActiveIndex = global > 0 ? 0 : 0; // Always start with first match (index 0)
        console.log(`Search completed. Total matches: ${global}, setting activeMatchIndex to: ${newActiveIndex}`);
        setActiveMatchIndex(newActiveIndex);
        setIsSearching(false);

        // Force highlighting after search completes - use multiple attempts
        if (global > 0) {
          const attemptPostSearchHighlighting = (attempt: number = 1) => {
            console.log(`Post-search highlighting attempt ${attempt} for first match`);
            const success = triggerHighlighting(0);
            if (!success && attempt < 10) {
              // Retry with exponential backoff
              const delay = Math.min(attempt * 50, 500); // Max 500ms delay
              setTimeout(() => attemptPostSearchHighlighting(attempt + 1), delay);
            } else if (success) {
              console.log(`Post-search highlighting succeeded on attempt ${attempt}`);
            } else {
              console.log(`Post-search highlighting failed after ${attempt} attempts`);
            }
          };

          // Start attempts immediately and with small delay
          attemptPostSearchHighlighting(1);
          setTimeout(() => attemptPostSearchHighlighting(1), 100);
        }
      };

      processChunk();
    };

    // Start the search process
    if (window.requestIdleCallback) {
      window.requestIdleCallback(searchWithIdleCallback);
    } else {
      setTimeout(() => searchWithIdleCallback(), 0);
    }
  }, [debouncedQuery, textLowerByPage]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    const has = !!query.trim();
    setShowSearchResults(has);
    if (!has) {
      setMatchesByPage({});
      setActiveMatchIndex(0);
      setIsSearching(false);
      console.log('Cleared search');
    } else {
      console.log('Starting search for:', query);
    }
  };


  const clearSearch = () => {
    setSearchQuery('');
    setMatchesByPage({});
    setActiveMatchIndex(0);
    setShowSearchResults(false);
    setIsSearching(false);
  };

  const navigateSearchResults = (direction: 'next' | 'prev') => {
    if (totalMatches === 0) return;
    if (direction === 'next') {
      setActiveMatchIndex((prev) => (prev + 1) % totalMatches);
    } else {
      setActiveMatchIndex((prev) => (prev - 1 + totalMatches) % totalMatches);
    }
  };

  // Function to manually trigger highlighting for a specific match
  const triggerHighlighting = (matchIndex: number) => {
    const container = pdfContainerRef.current;
    if (!container) {
      console.log('No container found for highlighting');
      return;
    }

    // Remove previous active class
    if (prevActiveRef.current != null) {
      const prevEl = container.querySelector(`[data-match-idx="${prevActiveRef.current}"]`);
      if (prevEl) {
        prevEl.classList.remove('active');
        console.log(`Manually removed active from match ${prevActiveRef.current}`);
      }
    }

    // Add active class to target match
    const el = container.querySelector(`[data-match-idx="${matchIndex}"]`) as HTMLElement | null;
    console.log(`Manually looking for match with index ${matchIndex}`, el);
    if (el) {
      el.classList.add('active');
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      prevActiveRef.current = matchIndex;
      console.log(`Manually added active to match ${matchIndex}`, el);
      return true;
    } else {
      console.log(`No element found for manual match index ${matchIndex}`);
      // Debug: log all available match elements
      const allMatches = container.querySelectorAll('[data-match-idx]');
      console.log('Available matches for manual highlighting:', Array.from(allMatches).map(m => m.getAttribute('data-match-idx')));
      return false;
    }
  };

  // Debug function to manually test highlighting
  const debugHighlighting = () => {
    const container = pdfContainerRef.current;
    if (!container) {
      console.log('No container found');
      return;
    }
    const allMarks = container.querySelectorAll('.pdf-search-mark');
    console.log('Found marks:', allMarks.length);
    allMarks.forEach((mark, i) => {
      console.log(`Mark ${i}:`, mark, 'data-match-idx:', mark.getAttribute('data-match-idx'));
      if (i === 0) {
        mark.classList.add('active');
        console.log('Added active class to first mark');
      }
    });
  };

  // Add to window for debugging
  React.useEffect(() => {
    (window as any).debugHighlighting = debugHighlighting;
    (window as any).triggerHighlighting = triggerHighlighting;
  }, []);

  const handleZoomChange = (newZoom: number) => {
    setZoomLevel(newZoom);
    setShowZoomDropdown(false);
  };


  // Stable renderer for text spans with highlights. Does not depend on activeMatchIndex
  const renderTextSpan = useCallback(({ str, itemIndex, pageNumber: pn }: { str: string; itemIndex: number; pageNumber: number }) => {
    if (!debouncedQuery.trim()) return str;

    // Early return if no matches for this page
    const pageMatches = matchesByPage[pn];
    if (!pageMatches || pageMatches.length === 0) return str;

    // Filter matches for this specific text item
    const matches = pageMatches.filter((m) => m.itemIndex === itemIndex);
    if (matches.length === 0) return str;

    // Use a more efficient escaping function
    const esc = (s: string) => {
      return s.replace(/[&<>]/g, (char) => {
        switch (char) {
          case '&': return '&amp;';
          case '<': return '&lt;';
          case '>': return '&gt;';
          default: return char;
        }
      });
    };

    // Pre-allocate array with estimated size
    const pieces: string[] = new Array(matches.length * 2 + 1);
    let pieceIndex = 0;
    let last = 0;
    const original = str;

    // Sort matches once
    const sortedMatches = matches.sort((a, b) => a.start - b.start);

    for (const m of sortedMatches) {
      if (m.start > last) {
        pieces[pieceIndex++] = esc(original.slice(last, m.start));
      }
      const text = esc(original.slice(m.start, m.start + m.length));
      pieces[pieceIndex++] = `<mark class="pdf-search-mark" data-match-idx="${m.globalIndex}">${text}</mark>`;
      last = m.start + m.length;
    }

    if (last < original.length) {
      pieces[pieceIndex++] = esc(original.slice(last));
    }

    // Trim array to actual size and join
    return pieces.slice(0, pieceIndex).join('');
  }, [debouncedQuery, matchesByPage]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (zoomDropdownRef.current && !zoomDropdownRef.current.contains(event.target as Node)) {
        setShowZoomDropdown(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setShowSearchResults(false);
      }
    };

    if (showZoomDropdown || showSearchResults) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showZoomDropdown, showSearchResults]);

  return (
    <div className="absolute inset-0 overflow-hidden flex flex-col bg-[rgb(var(--bg))] text-[rgb(var(--fg))]">
      {/* Top toolbar */}
      <div className="flex items-center justify-between px-4 h-12 border-b border-slate-200/60 dark:border-[rgb(var(--border))] bg-[rgb(var(--surface))]">
        <div className="flex items-center gap-3 text-sm">
          <Link to="/ubooks" className="text-slate-500 hover:text-slate-700 flex items-center" title="Back to UBooks">
            <ChevronLeft size={16} />
          </Link>
          {unit && (
            <span className="hidden sm:inline text-slate-500">{unit.name}</span>
          )}
          {chapter && (
            <span className="hidden sm:inline text-slate-600 font-medium">{chapter.title}</span>
          )}
        </div>
        <div className="flex items-center gap-4 text-sm">
          {(() => {
            const idx = lessonsInChapter.findIndex(l => l.id === lesson?.id);
            const prev = idx > 0 ? lessonsInChapter[idx - 1] : null;
            const next = idx >= 0 && idx < lessonsInChapter.length - 1 ? lessonsInChapter[idx + 1] : null;
            return (
              <div className="flex items-center gap-4 text-sm">
                <button
                  disabled={!prev}
                  className={`inline-flex items-center gap-1 ${prev ? 'text-slate-600 hover:text-slate-800' : 'text-slate-400 cursor-not-allowed'}`}
                  onClick={() => prev && navigate(`/ubooks/lesson/${prev.id}`)}
                >
                  <ChevronLeft size={14} /> Previous Chapter
                </button>
                <button
                  disabled={!next}
                  className={`inline-flex items-center gap-1 ${next ? 'text-slate-600 hover:text-slate-800' : 'text-slate-400 cursor-not-allowed'}`}
                  onClick={() => next && navigate(`/ubooks/lesson/${next.id}`)}
                >
                  Next Chapter <ChevronRight size={14} />
                </button>
              </div>
            );
          })()}
          <Settings size={18} className="text-slate-500" />
        </div>
      </div>

      {/* Split view */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 flex-1 min-h-0 overflow-hidden">
        {/* Left: Video player and lesson TOC */}
        <div className="flex flex-col h-full min-h-0 overflow-hidden border-r border-slate-200/60 dark:border-[rgb(var(--border))]">
          <div className="h-3/5 bg-black text-white flex items-center justify-center">
            <VideoPlayer
              key={lesson?.id} // Force re-render when lesson changes
              ref={videoPlayerRef}
              videoUrl={lesson?.videoUrl}
              className="w-full h-full"
              userId="temp-user-123" // Temporary user ID until authentication is implemented
              lessonId={lesson?.id}
              autoLoadProgress={true}
              autoSaveProgress={true}
            />
          </div>
          {/* Tabs */}
          <div className="flex items-center gap-8 px-4 h-12 border-b border-slate-200/60 dark:border-[rgb(var(--border))] bg-[rgb(var(--surface))]">
            <button 
              onClick={() => setActiveTab('lessons')}
              className={`flex items-center gap-2 text-sm font-medium transition-colors ${
                activeTab === 'lessons' 
                  ? 'text-blue-600 border-b-2 border-blue-600' 
                  : 'text-slate-600 hover:text-slate-800'
              } py-3`}
            >
              <BookOpen size={16} />
              Lessons
            </button>
            <button 
              onClick={() => setActiveTab('flashcards')}
              className={`flex items-center gap-2 text-sm font-medium transition-colors ${
                activeTab === 'flashcards' 
                  ? 'text-blue-600 border-b-2 border-blue-600' 
                  : 'text-slate-600 hover:text-slate-800'
              } py-3`}
            >
              <Lightning size={16} />
              Flashcards
            </button>
            <button 
              onClick={() => setActiveTab('notebook')}
              className={`flex items-center gap-2 text-sm font-medium transition-colors ${
                activeTab === 'notebook' 
                  ? 'text-blue-600 border-b-2 border-blue-600' 
                  : 'text-slate-600 hover:text-slate-800'
              } py-3`}
            >
              <Notebook size={16} />
              My Notebook
            </button>
            <button 
              onClick={() => setActiveTab('annotations')}
              className={`flex items-center gap-2 text-sm font-medium transition-colors ${
                activeTab === 'annotations' 
                  ? 'text-blue-600 border-b-2 border-blue-600' 
                  : 'text-slate-600 hover:text-slate-800'
              } py-3`}
            >
              <FilePlus size={16} />
              Annotations
            </button>
          </div>
          {/* TOC List */}
          <div className="flex-1 min-h-0 overflow-auto overscroll-none" ref={tocContainerRef}>
            <div className="divide-y divide-slate-200/60 dark:divide-[rgb(var(--border))]">
              {activeTab === 'lessons' && (
                lessonsInChapter.map((lsn) => {
                  const isActive = lsn.id === lesson?.id;
                  return (
                    <button
                      ref={isActive ? activeLessonRef : undefined}
                      key={lsn.id}
                      className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-[rgb(var(--surface))] text-sm transition-all duration-200 ${
                        isActive
                          ? 'border-l-2 border-blue-500 font-medium text-blue-700 dark:text-blue-300'
                          : 'border-l-2 border-transparent'
                      } lesson-with-pdf-scroll`}
                      onClick={() => handleLessonClick(lsn)}
                      title="Click to scroll to this lesson in the PDF"
                    >
                      <div className="flex items-center justify-between">
                        <span>{withLessonNumberPrefix(lsn.title, lsn.lessonNumber)}</span>
                        {isActive && (
                          <span className="text-xs text-blue-600 dark:text-blue-400 font-medium bg-blue-100 dark:bg-blue-800/50 px-2 py-1 rounded-full">
                            Now Playing
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
              
              {activeTab === 'flashcards' && (
                <div className="px-4 py-8 text-center">
                  <div className="text-slate-500 text-sm mb-4">Flashcards coming soon!</div>
                  <div className="text-xs text-slate-400">Practice with interactive flashcards for this chapter</div>
                </div>
              )}
              
              {activeTab === 'notebook' && (
                <div className="px-4 py-8 text-center">
                  <div className="text-slate-500 text-sm mb-4">My Notebook coming soon!</div>
                  <div className="text-xs text-slate-400">Take notes and organize your study materials</div>
                </div>
              )}
              
              {activeTab === 'annotations' && (
                <div className="px-4 py-8 text-center">
                  <div className="text-slate-500 text-sm mb-4">Annotations coming soon!</div>
                  <div className="text-xs text-slate-400">Add highlights and annotations to the PDF content</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: PDF */}
        <div className="h-full min-h-0 overflow-hidden flex flex-col">
          {/* Fixed header with search and controls */}
          <div className="px-4 h-16 flex items-center justify-between border-b border-slate-200/60 dark:border-[rgb(var(--border))] shadow-sm pt-4">
            {/* Search bar */}
            <div className="flex items-center flex-1 max-w-xl relative" ref={searchContainerRef}>
              <Search size={16} className="text-slate-400 mr-2" />
              <input
                className="flex-1 bg-transparent outline-none text-sm placeholder:text-slate-400 focus:placeholder:text-slate-300"
                placeholder="Enter word / phrase to search UBook"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
              />
              {searchQuery && (
                <button
                  onClick={clearSearch}
                  className="ml-2 p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                >
                  <X size={14} className="text-slate-400" />
                </button>
              )}
              {isSearching && (
                <div className="ml-2 flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-slate-300 border-t-slate-600"></div>
                </div>
              )}
              {showSearchResults && totalMatches > 0 && !isSearching && (
                <div className="absolute top-full left-0 mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded shadow-lg z-10 px-3 py-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-600 dark:text-slate-300 font-medium">
                      {activeMatchIndex + 1} of {totalMatches}
                    </span>
                    <button
                      onClick={() => navigateSearchResults('prev')}
                      className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                      disabled={totalMatches === 1}
                    >
                      <ChevronLeft size={12} className={`${totalMatches === 1 ? 'text-slate-300' : 'text-slate-400'}`} />
                    </button>
                    <button
                      onClick={() => navigateSearchResults('next')}
                      className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                      disabled={totalMatches === 1}
                    >
                      <ChevronRight size={12} className={`${totalMatches === 1 ? 'text-slate-300' : 'text-slate-400'}`} />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Zoom controls */}
            <div className="flex items-center gap-2 ml-4">
              <button
                onClick={() => handleZoomChange(Math.max(25, zoomLevel - 25))}
                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-300 transition-colors"
                disabled={zoomLevel <= 25}
              >
                <span className={`text-sm font-medium ${zoomLevel <= 25 ? 'text-slate-300' : ''}`}>−</span>
              </button>
              <button
                onClick={() => handleZoomChange(Math.min(200, zoomLevel + 25))}
                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-300 transition-colors"
                disabled={zoomLevel >= 200}
              >
                <span className={`text-sm font-medium ${zoomLevel >= 200 ? 'text-slate-300' : ''}`}>+</span>
              </button>
              <div className="relative" ref={zoomDropdownRef}>
                <button
                  onClick={() => setShowZoomDropdown(!showZoomDropdown)}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded flex items-center gap-2 transition-colors min-w-24"
                >
                  {zoomLevel}%
                  <ChevronLeft size={12} className="text-slate-400 rotate-90" />
                </button>
                {showZoomDropdown && (
                  <div className="absolute top-full right-0 mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded shadow-lg z-10 min-w-32">
                    <div className="py-1">
                      <button
                        onClick={() => handleZoomChange(25)}
                        className="w-full text-left px-3 py-1 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                      >
                        25%
                      </button>
                      <button
                        onClick={() => handleZoomChange(50)}
                        className="w-full text-left px-3 py-1 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                      >
                        50%
                      </button>
                      <button
                        onClick={() => handleZoomChange(75)}
                        className="w-full text-left px-3 py-1 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                      >
                        75%
                      </button>
                      <button
                        onClick={() => handleZoomChange(100)}
                        className="w-full text-left px-3 py-1 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                      >
                        100%
                      </button>
                      <button
                        onClick={() => handleZoomChange(125)}
                        className="w-full text-left px-3 py-1 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                      >
                        125%
                      </button>
                      <button
                        onClick={() => handleZoomChange(150)}
                        className="w-full text-left px-3 py-1 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                      >
                        150%
                      </button>
                      <div className="border-t border-slate-200 dark:border-slate-700 my-1"></div>
                      <button
                        onClick={() => handleZoomChange(100)}
                        className="w-full text-left px-3 py-1 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                      >
                        Actual Size

                      </button>
                      <button
                        onClick={() => handleZoomChange(100)}
                        className="w-full text-left px-3 py-1 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                      >
                        Page Width
                      </button>
                      <button
                        onClick={() => handleZoomChange(100)}
                        className="w-full text-left px-3 py-1 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                      >
                        Automatic Zoom
                      </button>
                    </div>
                  </div>
                )}
              </div>
                            </div>


          </div>

          {/* Scrollable PDF content */}
          <div className="flex-1 min-h-0 overflow-auto overscroll-none pdf-container" ref={pdfContainerRef}>
            {(() => {
              const firstPath = pdfFiles[0]?.filePath;
              const src = toPdfUrl(firstPath);
              console.log('🔍 PDF Debug:', {
                pdfFilesLength: pdfFiles.length,
                firstPdfFile: pdfFiles[0],
                firstPath,
                src,
                chapterBounds
              });
              if (!src) return <div className="h-full flex items-center justify-center text-slate-500">{loading ? 'Loading…' : 'PDF preview will appear here'}</div>;
              const start = chapterBounds.start ?? 1;
              const end = chapterBounds.end ?? start;
              const count = Math.max(1, end - start + 1);
              const width = pdfWidth ? (pdfWidth * zoomLevel) / 100 : undefined;
                              return (
                  <div className="flex justify-center w-full">
                    <Document file={src}>
                      {Array.from(new Array(count), (_, i) => {
                        const pageNumber = start + i;
                        return (
                          <div key={i} className="flex justify-center">
                            <Page
                              pageNumber={pageNumber}
                              width={width}
                              renderTextLayer={true}
                              renderAnnotationLayer={false}
                              onGetTextSuccess={(tc: any) => {
                                const items = tc?.items || [];
                                // Filter out TextMarkedContent items and only keep TextItem items with str property
                                const textItems = items.filter((item: any) => item.str !== undefined) as PdfTextItem[];
                                
                                // Only update if the data has actually changed
                                setTextItemsByPage((prev) => {
                                  if (prev[pageNumber] && prev[pageNumber].length === textItems.length) {
                                    return prev; // No change, avoid re-render
                                  }
                                  return { ...prev, [pageNumber]: textItems };
                                });
                                setTextLowerByPage((prev) => {
                                  const newLowerTexts = textItems.map((it: PdfTextItem) => ((it.str ?? '').toString().toLowerCase()));
                                  if (prev[pageNumber] && prev[pageNumber].length === newLowerTexts.length) {
                                    return prev; // No change, avoid re-render
                                  }
                                  return { ...prev, [pageNumber]: newLowerTexts };
                                });
                              }}
                              customTextRenderer={debouncedQuery.trim() ? renderTextSpan : undefined}
                            />
                          </div>
                        );
                      })}
                    </Document>
                  </div>
                );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}


