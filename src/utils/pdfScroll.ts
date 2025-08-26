/**
 * Utility functions for PDF scrolling and navigation
 */

/**
 * Easing function for smooth animations (ease-in-out cubic)
 */
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Custom smooth scroll implementation with easing
 */
function smoothScrollTo(element: HTMLElement, targetScrollTop: number, duration: number = 600): Promise<void> {
  return new Promise((resolve) => {
    const startScrollTop = element.scrollTop;
    const distance = targetScrollTop - startScrollTop;
    const startTime = performance.now();

    function animateScroll(currentTime: number) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeInOutCubic(progress);

      element.scrollTop = startScrollTop + distance * easedProgress;

      if (progress < 1) {
        requestAnimationFrame(animateScroll);
      } else {
        resolve();
      }
    }

    requestAnimationFrame(animateScroll);
  });
}

export interface ScrollToPdfSectionOptions {
  pdfContainerRef: React.RefObject<HTMLDivElement>;
  targetPage: number;
  yOffsetPct?: number; // 0.0 to 1.0, where 0 is top of page and 1 is bottom
  chapterStartPage?: number; // The starting page number for the chapter
  behavior?: ScrollBehavior; // 'smooth' | 'instant' | 'auto'
}

/**
 * Scrolls to a specific page and vertical position within a PDF viewer
 * @param options Configuration for the scroll operation
 * @returns Promise that resolves when scroll is complete (for smooth scrolling)
 */
export function scrollToPdfSection(options: ScrollToPdfSectionOptions): Promise<void> {
  const {
    pdfContainerRef,
    targetPage,
    yOffsetPct = 0,
    chapterStartPage = 1,
    behavior = 'smooth'
  } = options;

  return new Promise((resolve) => {
    const container = pdfContainerRef.current;
    if (!container) {
      console.warn('PDF container not found');
      resolve();
      return;
    }

    // Calculate the relative page index within the chapter
    const relativePageIndex = targetPage - chapterStartPage;
    
    // Find the target page element
    // The PDF pages are rendered as divs with a specific structure
    const pageElements = container.querySelectorAll('.react-pdf__Page');
    const targetPageElement = pageElements[relativePageIndex] as HTMLElement;

    if (!targetPageElement) {
      console.warn(`Target page element not found for page ${targetPage} (relative index: ${relativePageIndex})`);
      resolve();
      return;
    }

    // Calculate the scroll position
    const containerRect = container.getBoundingClientRect();
    const pageRect = targetPageElement.getBoundingClientRect();
    
    // Get the current scroll position
    const currentScrollTop = container.scrollTop;
    
    // Calculate the target scroll position
    // We want to position the page relative to the container's top
    const pageTopRelativeToContainer = pageRect.top - containerRect.top + currentScrollTop;
    
    // Apply the vertical offset within the page
    const pageHeight = pageRect.height;
    const verticalOffset = pageHeight * Math.max(0, Math.min(1, yOffsetPct));
    
    const targetScrollTop = pageTopRelativeToContainer + verticalOffset;

    // Add visual feedback during scroll
    const addScrollHighlight = () => {
      targetPageElement.classList.add('pdf-scroll-highlight');
      setTimeout(() => {
        targetPageElement.classList.remove('pdf-scroll-highlight');
      }, 2000);
    };

    // Perform the scroll with enhanced smooth animation
    if (behavior === 'smooth') {
      // Use custom smooth scrolling for better control
      smoothScrollTo(container, targetScrollTop, 600).then(() => {
        addScrollHighlight();
        resolve();
      });
    } else {
      container.scrollTo({
        top: targetScrollTop,
        behavior: behavior
      });
      addScrollHighlight();
      resolve();
    }
  });
}

/**
 * Frontend-only PDF auto-scroll: Search for lesson title in PDF text content
 * @param lesson The lesson containing title to search for
 * @param pdfContainerRef Reference to the PDF container element
 * @param textLowerByPage PDF text content by page (lowercase)
 * @param chapterStartPage The starting page number for the current chapter
 * @returns Promise that resolves when scroll is complete
 */
export function scrollToLessonPdfSectionByText(
  lesson: { title: string },
  pdfContainerRef: React.RefObject<HTMLDivElement>,
  textLowerByPage: Record<number, string[]>,
  chapterStartPage: number = 1
): Promise<void> {
  console.log('🔍 Starting PDF auto-scroll search for:', lesson.title);
  console.log('📊 Input validation:');
  console.log('  - PDF container exists:', !!pdfContainerRef.current);
  console.log('  - Text pages available:', Object.keys(textLowerByPage).length);
  console.log('  - Chapter start page:', chapterStartPage);
  console.log('  - Available page numbers:', Object.keys(textLowerByPage).map(p => parseInt(p)).sort((a, b) => a - b));

  if (!pdfContainerRef.current) {
    console.error('❌ PDF container ref is null - cannot scroll');
    return Promise.resolve();
  }

  if (Object.keys(textLowerByPage).length === 0) {
    console.error('❌ No PDF text data available - cannot search');
    return Promise.resolve();
  }

  // Clean the lesson title for searching
  const searchTerms = cleanLessonTitle(lesson.title);
  console.log('🧹 Cleaned search terms:', searchTerms);

  if (searchTerms.length === 0) {
    console.warn('❌ No valid search terms extracted from lesson title');
    return Promise.resolve();
  }

  // Find the best matching page
  const targetPage = findBestMatchingPage(searchTerms, textLowerByPage, chapterStartPage);

  if (!targetPage) {
    console.warn(`❌ Could not find PDF section for lesson: ${lesson.title}`);
    console.log('📄 Available pages:', Object.keys(textLowerByPage));
    console.log('🔍 Search terms used:', searchTerms);
    return Promise.resolve();
  }

  console.log(`✅ Found lesson "${lesson.title}" on page ${targetPage}`);
  console.log('🚀 Executing scroll to page...');

  return scrollToPdfSection({
    pdfContainerRef,
    targetPage,
    yOffsetPct: 0, // Always scroll to top of the section
    chapterStartPage,
    behavior: 'smooth'
  });
}

/**
 * Utility to check if a lesson has valid video timing information
 * @param lesson The lesson to check
 * @returns true if the lesson has valid video start time information
 */
export function hasValidVideoTimingInfo(lesson: { videoStartTime?: number }): boolean {
  return typeof lesson.videoStartTime === 'number' && lesson.videoStartTime >= 0;
}

/**
 * Clean lesson title for better PDF text matching (Enhanced UWorld-style)
 * @param title The lesson title to clean
 * @returns Array of search terms with multiple strategies
 */
function cleanLessonTitle(title: string): string[] {
  console.log('🧹 Cleaning lesson title:', title);

  // Strategy 1: Extract the core topic after lesson number
  const cleaned = title
    .replace(/^\d+\.\d+\s*/, '') // Remove lesson numbers like "1.1 "
    .replace(/^Lesson\s+\d+\.\d+\s*/i, '') // Remove "Lesson 1.1 "
    .replace(/^Chapter\s+\d+\s*/i, '') // Remove "Chapter 1 "
    .toLowerCase()
    .trim();

  // Strategy 2: Try to extract key scientific terms
  const scientificTerms = extractScientificTerms(cleaned);

  // Strategy 3: Split into individual words and filter out common words
  const words = cleaned.split(/\s+/).filter(word =>
    word.length > 2 &&
    !['the', 'and', 'or', 'of', 'in', 'to', 'for', 'with', 'on', 'at', 'by', 'from', 'are', 'is', 'was', 'were'].includes(word)
  );

  // Combine strategies: prioritize scientific terms, then all words
  const searchTerms = [...new Set([...scientificTerms, ...words])];

  console.log('🔍 Generated search terms:', searchTerms);
  return searchTerms;
}

/**
 * Extract scientific/technical terms that are likely to appear in textbooks
 * @param text The text to extract terms from
 * @returns Array of scientific terms
 */
function extractScientificTerms(text: string): string[] {
  const scientificPatterns = [
    // Biology terms
    /\b(protein|proteins|amino|acid|acids|nucleic|dna|rna|enzyme|enzymes|lipid|lipids|carbohydrate|carbohydrates|glucose|fructose|sucrose|phospholipid|membrane|cell|cellular|molecular|molecule|molecules|structure|synthesis|metabolism|biochemistry|organic|inorganic|polymer|monomer|peptide|polypeptide|nucleotide|nucleoside|base|bases|purine|pyrimidine|adenine|guanine|cytosine|thymine|uracil|ribose|deoxyribose|phosphate|hydroxyl|carbonyl|carboxyl|methyl|ethyl|functional|group|groups|bond|bonds|hydrogen|covalent|ionic|polar|nonpolar|hydrophobic|hydrophilic|amphipathic|saturated|unsaturated|fatty|glycerol|triglyceride|steroid|cholesterol|hormone|hormones|receptor|receptors|transport|diffusion|osmosis|active|passive|gradient|concentration|solution|solvent|solute|buffer|ph|acidic|basic|alkaline|neutral|oxidation|reduction|redox|electron|electrons|proton|protons|neutron|neutrons|ion|ions|isotope|isotopes|element|elements|compound|compounds|mixture|mixtures|reaction|reactions|catalyst|catalysts|substrate|substrates|product|products|reactant|reactants|equilibrium|kinetics|thermodynamics|energy|enthalpy|entropy|gibbs|free|activation|transition|state|intermediate|mechanism|pathway|pathways|cycle|cycles|glycolysis|krebs|citric|electron|transport|chain|atp|adp|amp|nadh|nad|fadh|fad|coenzyme|cofactor|vitamin|vitamins|mineral|minerals|trace|essential|nonessential)\b/gi,

    // Chemistry terms
    /\b(carbon|nitrogen|oxygen|hydrogen|sulfur|phosphorus|sodium|potassium|calcium|magnesium|chlorine|fluorine|bromine|iodine|iron|zinc|copper|manganese|selenium|chromium|molybdenum|cobalt|nickel|vanadium|boron|silicon|aluminum|lead|mercury|cadmium|arsenic|antimony|tin|bismuth|thallium|indium|gallium|germanium|tellurium|polonium|astatine|radon|francium|radium|actinium|thorium|protactinium|uranium|neptunium|plutonium|americium|curium|berkelium|californium|einsteinium|fermium|mendelevium|nobelium|lawrencium)\b/gi,

    // Process terms
    /\b(synthesis|degradation|catabolism|anabolism|hydrolysis|condensation|dehydration|phosphorylation|dephosphorylation|methylation|acetylation|ubiquitination|glycosylation|nitrosylation|sumoylation|citrullination|deamination|transamination|decarboxylation|hydroxylation|oxidation|reduction|isomerization|polymerization|depolymerization|cleavage|ligation|transcription|translation|replication|repair|recombination|mutation|insertion|deletion|substitution|inversion|translocation|duplication|amplification|silencing|activation|inhibition|regulation|modulation|signaling|cascade|network|feedback|feedforward|positive|negative|allosteric|competitive|noncompetitive|uncompetitive|reversible|irreversible|covalent|noncovalent)\b/gi
  ];

  const terms: string[] = [];
  for (const pattern of scientificPatterns) {
    const matches = text.match(pattern);
    if (matches) {
      terms.push(...matches.map(m => m.toLowerCase()));
    }
  }

  return [...new Set(terms)]; // Remove duplicates
}

/**
 * Find the best matching page for lesson terms in PDF text (Enhanced UWorld-style)
 * @param searchTerms Array of terms to search for
 * @param textLowerByPage PDF text content by page (lowercase)
 * @param chapterStartPage Starting page of the chapter
 * @returns Page number with best match, or null if not found
 */
function findBestMatchingPage(
  searchTerms: string[],
  textLowerByPage: Record<number, string[]>,
  chapterStartPage: number
): number | null {
  console.log('🔍 Searching for terms:', searchTerms);
  console.log('📄 Available pages:', Object.keys(textLowerByPage).map(p => parseInt(p)).sort((a, b) => a - b));
  console.log('📖 Chapter starts at page:', chapterStartPage);

  let bestPage: number | null = null;
  let bestScore = 0;
  const pageScores: Array<{ page: number; score: number; details: string }> = [];

  // Search through pages starting from chapter start
  for (const [pageStr, textLines] of Object.entries(textLowerByPage)) {
    const page = parseInt(pageStr);
    if (page < chapterStartPage) continue;

    const pageText = textLines.join(' ').toLowerCase();
    let score = 0;
    const matchDetails: string[] = [];

    // Strategy 1: Exact phrase matching (highest priority)
    const fullPhrase = searchTerms.join(' ');
    if (pageText.includes(fullPhrase)) {
      score += 100;
      matchDetails.push(`exact phrase: "${fullPhrase}"`);
    }

    // Strategy 2: Individual term matching with weighted scoring
    for (const term of searchTerms) {
      const regex = new RegExp(`\\b${term}\\b`, 'g');
      const matches = pageText.match(regex) || [];
      const termCount = matches.length;

      if (termCount > 0) {
        // Weight by term length and frequency
        const termWeight = term.length * termCount;
        score += termWeight;
        matchDetails.push(`"${term}": ${termCount}x (weight: ${termWeight})`);
      }
    }

    // Strategy 3: Partial word matching for scientific terms
    for (const term of searchTerms) {
      if (term.length > 4) { // Only for longer terms
        const partialRegex = new RegExp(term, 'g');
        const partialMatches = pageText.match(partialRegex) || [];
        if (partialMatches.length > 0) {
          score += partialMatches.length * 2; // Lower weight for partial matches
          matchDetails.push(`partial "${term}": ${partialMatches.length}x`);
        }
      }
    }

    // Strategy 4: Bonus for multiple term co-occurrence
    const uniqueTermsFound = searchTerms.filter(term =>
      new RegExp(`\\b${term}\\b`, 'i').test(pageText)
    ).length;

    if (uniqueTermsFound > 1) {
      const cooccurrenceBonus = uniqueTermsFound * 10;
      score += cooccurrenceBonus;
      matchDetails.push(`co-occurrence bonus: ${cooccurrenceBonus} (${uniqueTermsFound} terms)`);
    }

    // Strategy 5: Prefer earlier pages when scores are close
    if (score > 0) {
      const pagePositionPenalty = (page - chapterStartPage) * 0.1;
      score -= pagePositionPenalty;
    }

    pageScores.push({ page, score, details: matchDetails.join(', ') });

    if (score > bestScore) {
      bestScore = score;
      bestPage = page;
    }
  }

  // Log detailed scoring for debugging
  const topScores = pageScores
    .filter(p => p.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  console.log('🏆 Top scoring pages:');
  topScores.forEach(({ page, score, details }) => {
    console.log(`  Page ${page}: ${score.toFixed(1)} points (${details})`);
  });

  if (bestPage) {
    console.log(`✅ Best match: Page ${bestPage} with score ${bestScore.toFixed(1)}`);
  } else {
    console.log('❌ No matches found');
  }

  return bestScore > 0 ? bestPage : null;
}

/**
 * Debounced scroll function to prevent excessive scroll events
 * @param fn The scroll function to debounce
 * @param delay Delay in milliseconds
 * @returns Debounced function
 */
export function debounceScroll<T extends (...args: any[]) => any>(
  fn: T,
  delay: number = 100
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout;

  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}
