import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { Search, X, ArrowRight, ArrowLeft, Building2, MapPin, GraduationCap, Compass, SlidersHorizontal, BarChart2, Bookmark, Users, Star, Award, CheckCircle, TrendingUp, MonitorPlay, FileText } from 'lucide-react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CategoryType, SearchResultItem } from '../types';
import { searchInfostaan } from '../lib/searchEngine';
import { PencilLoader } from './PencilLoader';
import { SkeletonResultCards } from './SkeletonResultCards';
import { MascotArt } from './MascotArt';
import { FYJC_CUTOFFS } from '../data/fyjcCutoffs';
import { FilterCategoryType } from './CategoryFilterModal';
import { getCollegeRegion, matchItemRegion, applyStreamFilter, applyLevelFilter, parseMultiValue } from '../lib/categoryFilters';
import { formatCollegeTitle, getCollegeGroupingKey, getCollegeCutoffGroup } from '../lib/collegeData';
import { ResultFilterDrawer } from './ResultFilterDrawer';
import { PDFResource } from '../types';
import { fetchPDFResources, INITIAL_PDF_RESOURCES } from '../data/pdfResources';
import { useTheme } from '../context/ThemeContext';
import {
  EngineeringDataset,
  filterEngineeringInstitutes,
  getCachedEngineeringCutoffs,
  loadEngineeringCutoffs,
} from '../lib/engineeringCutoffs';
import {
  CutoffExplorerLayout,
  type CutoffCardItem,
  type CutoffFilterChip,
} from './CutoffExplorerLayout';

interface SearchResultsScreenProps {
  defaultCategory?: CategoryType;
  onNavigate: (path: string) => void;
  onSelectCollege: (collegeId: string) => void;
  onSaveItem?: (item: SearchResultItem) => void;
  savedItemIds?: string[];
  onOpenCutoff?: () => void;
  onOpenCategoryFilter?: (cat: FilterCategoryType) => void;
  onOpenClasses?: () => void;
  onOpenSignIn?: () => void;
}

type CutoffOrSearchItem =
  | SearchResultItem
  | {
    id: string;
    category: 'cutoffs';
    badgeCategory: string;
    badgeSub: string;
    title: string;
    subtitle: string;
    meta: string[];
    whyRelevant: string;
    tagColor: 'tertiary';
    actionLabel: string;
    collegeSlug: string;
    collegeId?: string;
    href?: string;
    slug?: string;
    action?: string;
  };

const getItemCollegeId = (item: CutoffOrSearchItem): string | undefined =>
  item.collegeSlug || (item as { collegeId?: string }).collegeId;

export const SearchResultsScreen: React.FC<SearchResultsScreenProps> = ({
  defaultCategory,
  onNavigate,
  onSelectCollege,
  onSaveItem,
  savedItemIds = [],
  onOpenCutoff,
  onOpenCategoryFilter,
  onOpenClasses,
  onOpenSignIn,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toggleTheme } = useTheme();

  const query = searchParams.get('query') || '';
  const activeCategory = (searchParams.get('category') as CategoryType) || defaultCategory || 'all';
  const [pdfResources, setPdfResources] = useState<PDFResource[]>(INITIAL_PDF_RESOURCES);

  useEffect(() => {
    let isActive = true;
    fetchPDFResources().then((resources) => {
      if (isActive) setPdfResources(resources);
    });
    return () => {
      isActive = false;
    };
  }, []);

  const [inputValue, setInputValue] = useState(query);

  const regionParam = searchParams.get('region');
  const streamParam = searchParams.get('stream');
  const fieldParam = searchParams.get('field');
  const interestParam = searchParams.get('interest');
  const industryParam = searchParams.get('industry');
  const levelParam = searchParams.get('level');
  const specializationParam = searchParams.get('specialization');
  const percentageParam = searchParams.get('percentage');
  const rangeParam = searchParams.get('range');
  const educationLevelParam = searchParams.get('educationLevel');
  const branchParam = searchParams.get('branch');
  const capRoundParam = searchParams.get('capRound');
  const seatCategoryParam = searchParams.get('seatCategory');
  const statusParam = searchParams.get('status');
  const sortParam = searchParams.get('sort');

  const isEngineeringCutoff = educationLevelParam === 'engineering';
  const [engDataset, setEngDataset] = useState<EngineeringDataset | null>(() => getCachedEngineeringCutoffs());
  const [isEngLoading, setIsEngLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!isEngineeringCutoff || engDataset) return;
    let mounted = true;
    setIsEngLoading(true);
    loadEngineeringCutoffs()
      .then((data) => {
        if (mounted) {
          setEngDataset(data);
          setIsEngLoading(false);
        }
      })
      .catch(() => {
        if (mounted) setIsEngLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [isEngineeringCutoff, engDataset]);

  const showResults = true;
  const hasCategoryFilters = activeCategory !== 'pdfs' && activeCategory !== 'connect';

  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const pageParam = parseInt(searchParams.get('page') || '1', 10);
  const currentPage = isNaN(pageParam) || pageParam < 1 ? 1 : pageParam;
  const ITEMS_PER_PAGE = 16;

  const handlePageChange = (newPage: number) => {
    const next = new URLSearchParams(searchParams);
    if (newPage <= 1) {
      next.delete('page');
    } else {
      next.set('page', newPage.toString());
    }
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    setInputValue(query);
  }, [query]);

  useEffect(() => {
    const handler = setTimeout(() => {
      if (inputValue !== query) {
        const params = new URLSearchParams(searchParams);
        if (inputValue) {
          params.set('query', inputValue);
        } else {
          params.delete('query');
        }
        setSearchParams(params);
      }
    }, 400);
    return () => clearTimeout(handler);
  }, [inputValue, query, searchParams, setSearchParams]);

  const setActiveCategory = (newCategory: CategoryType) => {
    if (newCategory === 'all') {
      navigate('/search');
    } else if (newCategory === 'pdf' || newCategory === 'pdfs' || newCategory === 'connect') {
      const params = new URLSearchParams(searchParams);
      params.set('category', newCategory);
      navigate(`/search?${params.toString()}`);
    } else {
      const params = new URLSearchParams(searchParams);
      params.delete('category');
      const qStr = params.toString();
      navigate(`/${newCategory}${qStr ? '?' + qStr : ''}`);
    }
  };

  const handleModifyFilters = () => {
    setIsFilterDrawerOpen(true);
  };

  const getPageHeaderInfo = () => {
    switch (activeCategory) {
      case 'colleges':
        return { badge: 'Mumbai Colleges', title: 'Colleges in Mumbai' };
      case 'courses':
        return { badge: 'Mumbai Courses & Degrees', title: 'Courses in Mumbai' };
      case 'careers':
        return { badge: 'Mumbai Career Pathways', title: 'Careers in Mumbai' };
      case 'classes':
        return { badge: 'Mumbai Coaching Classes', title: 'Coaching Classes in Mumbai' };
      case 'cutoffs':
        return isEngineeringCutoff
          ? { badge: 'Engineering Cutoff Explorer', title: 'Engineering Cutoffs (CAP Rounds 1–4)' }
          : { badge: 'Mumbai Cutoff Explorer', title: 'Admission Cutoffs in Mumbai' };
      case 'pdf':
      case 'pdfs':
        return { badge: 'Mumbai Study Resources', title: 'Educational PDF Resources' };
      case 'connect':
        return { badge: 'Infostaan Connect', title: 'Connect with Professionals' };
      default:
        return { badge: 'Mumbai Student Catalog', title: 'Search Mumbai Programs & Resources' };
    }
  };

  const headerInfo = getPageHeaderInfo();
  const searchSuggestions = useMemo(() => {
    const q = inputValue.trim();
    if (!q) return [];
    if (isEngineeringCutoff) {
      return filterEngineeringInstitutes(engDataset, { query: q }).slice(0, 6);
    }
    return searchInfostaan(q, 'all', pdfResources).slice(0, 6);
  }, [inputValue, isEngineeringCutoff, engDataset, pdfResources]);

  const containerRef = useRef<HTMLDivElement>(null);
  const resultsContainerRef = useRef<HTMLDivElement>(null);

  const getLoaderMessage = (cat: CategoryType) => {
    switch (cat) {
      case 'colleges': return 'Finding relevant colleges in Mumbai...';
      case 'courses': return 'Finding relevant courses in Mumbai...';
      case 'careers': return 'Exploring Mumbai career paths...';
      case 'classes': return 'Finding relevant classes in Mumbai...';
      case 'cutoffs': return 'Finding relevant admission cutoffs...';
      case 'pdf':
      case 'pdfs': return 'Finding relevant study resources & PDFs...';
      case 'connect': return 'Finding relevant professionals...';
      default: return "Finding what's relevant in Mumbai...";
    }
  };

  const filteredResults = useMemo<CutoffOrSearchItem[]>(() => {
    if (isEngineeringCutoff) {
      const engItems = filterEngineeringInstitutes(engDataset, {
        region: regionParam,
        branch: branchParam,
        range: rangeParam,
        percentage: percentageParam,
        capRound: capRoundParam,
        seatCategory: seatCategoryParam,
        status: statusParam,
        query,
        sort: sortParam,
      });
      return Array.from(new Map(engItems.map((entry) => [entry.id, entry])).values());
    }

    if (activeCategory === 'cutoffs' || percentageParam || rangeParam || educationLevelParam) {
      let cutoffs = FYJC_CUTOFFS;

      if (regionParam && regionParam !== 'All Mumbai') {
        const regions = parseMultiValue(regionParam);
        cutoffs = cutoffs.filter((c) => {
          const colReg = getCollegeRegion(c.collegeName);
          return regions.includes(colReg) || regions.some((r) => matchItemRegion({ title: c.collegeName }, r));
        });
      }

      if (streamParam && !streamParam.startsWith('All')) {
        cutoffs = cutoffs.filter((c) => c.stream.toLowerCase() === streamParam.toLowerCase());
      }

      if (rangeParam) {
        let bounds: [number, number] | undefined;
        const normalized = rangeParam.trim().replace(/%/g, '').replace(/[–—]/g, '-');
        const parts = normalized.split('-');
        if (parts.length === 2) {
          const min = parseFloat(parts[0]);
          const max = parseFloat(parts[1]);
          if (!isNaN(min) && !isNaN(max)) {
            bounds = [min, max];
          }
        }

        if (bounds) {
          cutoffs = cutoffs.filter((c) => typeof c.cutoff === 'number' && !isNaN(c.cutoff) && c.cutoff >= bounds![0] && c.cutoff <= bounds![1]);
        } else {
          cutoffs = [];
        }
      } else if (percentageParam) {
        const userPct = parseFloat(percentageParam);
        if (!isNaN(userPct)) {
          cutoffs = cutoffs.filter((c) => typeof c.cutoff === 'number' && !isNaN(c.cutoff) && c.cutoff <= userPct);
        }
      }

      if (query) {
        const q = query.toLowerCase().trim();
        cutoffs = cutoffs.filter((c) => c.collegeName.toLowerCase().includes(q) || c.stream.toLowerCase().includes(q));
      }

      if (sortParam === 'cutoff_asc') {
        cutoffs = [...cutoffs].sort((a, b) => a.cutoff - b.cutoff);
      } else {
        cutoffs = [...cutoffs].sort((a, b) => b.cutoff - a.cutoff);
      }

      const grouped = new Map<string, typeof FYJC_CUTOFFS[0][]>();
      cutoffs.forEach((c) => {
        const key = getCollegeGroupingKey(c);
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key)!.push(c);
      });

      const mappedCutoffs = Array.from(grouped.values()).map((group) => {
        const primary = group[0];
        const names = group.map((c) => c.collegeName.trim());
        names.sort((a, b) => {
          const aPenalty = a.endsWith('&') || a.endsWith('AND') ? -20 : 0;
          const bPenalty = b.endsWith('&') || b.endsWith('AND') ? -20 : 0;
          return (b.length + bPenalty) - (a.length + aPenalty);
        });
        const bestName = names[0];

        const streams = Array.from(new Set(group.map((c) => c.stream)));
        const streamText = streams.join(', ');
        const slug = primary.collegeId || bestName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

        return {
          id: `cutoff-${slug}`,
          category: 'cutoffs' as const,
          badgeCategory: streams.length > 1 ? 'MULTIPLE' : `${primary.stream}`,
          badgeSub: group.length > 1 ? `${primary.cutoff}% (Top)` : `${primary.cutoff}% (${primary.year})`,
          title: formatCollegeTitle(bestName),
          subtitle: group.length > 1
            ? `${group.length} Cutoffs • Range: ${Math.min(...group.map((g) => g.cutoff))}% - ${Math.max(...group.map((g) => g.cutoff))}%`
            : `FYJC Cutoff: ${primary.cutoff}% • Code: ${primary.choiceCode}`,
          meta: [streamText, `Region: ${getCollegeRegion(bestName)}`],
          whyRelevant: `Highest cutoff threshold: ${primary.cutoff}%`,
          tagColor: 'tertiary' as const,
          actionLabel: 'View College Details',
          collegeSlug: slug,
        };
      });

      const dedupedCutoffs = Array.from(
        new Map(mappedCutoffs.map((entry) => [entry.id, entry])).values()
      );

      if (sortParam === 'name_asc') {
        dedupedCutoffs.sort((a, b) =>
          a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
        );
      }

      return dedupedCutoffs;
    }

    let raw = searchInfostaan(query, activeCategory, pdfResources);

    if (regionParam && regionParam !== 'All Mumbai') {
      raw = raw.filter((item) => matchItemRegion(item, regionParam));
    }

    const streamFilter = streamParam || fieldParam || interestParam || industryParam || specializationParam;
    raw = applyStreamFilter(raw, streamFilter);
    const effectiveLevel = levelParam || educationLevelParam;
    raw = applyLevelFilter(raw, effectiveLevel);

    if (sortParam) {
      const getCutoffNum = (item: SearchResultItem): number => {
        const m = (item.subtitle || item.whyRelevant || item.badgeSub || '').match(/(\d+(\.\d+)?)\s*%/);
        return m ? parseFloat(m[1]) : 0;
      };

      if (sortParam === 'cutoff_desc') {
        raw.sort((a, b) => getCutoffNum(b) - getCutoffNum(a) || a.title.localeCompare(b.title));
      } else if (sortParam === 'cutoff_asc') {
        raw.sort((a, b) => {
          const aNum = getCutoffNum(a);
          const bNum = getCutoffNum(b);
          if (aNum === 0 && bNum > 0) return 1;
          if (bNum === 0 && aNum > 0) return -1;
          return aNum - bNum || a.title.localeCompare(b.title);
        });
      } else if (sortParam === 'name_asc') {
        raw.sort((a, b) => a.title.localeCompare(b.title));
      }
    }

    return raw;
  }, [query, activeCategory, pdfResources, regionParam, streamParam, fieldParam, interestParam, industryParam, specializationParam, percentageParam, rangeParam, educationLevelParam, sortParam, isEngineeringCutoff, engDataset, branchParam, capRoundParam, seatCategoryParam, statusParam]);

  const [searchPhase, setSearchPhase] = useState<'idle' | 'understanding' | 'skeleton' | 'done'>('done');

  useEffect(() => {
    if (query) {
      setSearchPhase('done');
    }
  }, [query, activeCategory]);

  useEffect(() => {
    if (searchParams.has('page')) {
      const next = new URLSearchParams(searchParams);
      next.delete('page');
      setSearchParams(next, { replace: true });
    }
  }, [activeCategory, query, streamParam, regionParam, rangeParam, percentageParam, sortParam, educationLevelParam, branchParam, capRoundParam, seatCategoryParam, statusParam]);

  const totalPages = Math.max(1, Math.ceil(filteredResults.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedResults = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredResults.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredResults, safePage]);

  const handleActionClick = useCallback((item: CutoffOrSearchItem) => {
    const qs = streamParam && streamParam !== 'All Streams' ? `?stream=${streamParam}` : '';
    const targetCollegeId = getItemCollegeId(item);

    if (item.action === 'toggle-theme') {
      toggleTheme();
    } else if (item.action === 'open-profile') {
      onOpenSignIn?.();
    } else if (item.href) {
      navigate(item.href);
    } else if (item.category === 'pdfs' && item.slug) {
      navigate(`/pdf-resources/${item.slug}`);
    } else if (item.category === 'connect') {
      navigate(`/mentor/${item.id}`);
    } else if (item.category === 'careers') {
      navigate('/career-roadmap');
    } else if (item.category === 'classes' && (item.slug || item.id)) {
      navigate(`/class/${item.slug || item.id}`);
    } else if (item.category === 'pdf') {
      navigate(`/pdf-resources/${item.slug || item.id}`);
    } else if (targetCollegeId) {
      onSelectCollege(targetCollegeId + qs);
    } else if (item.category === 'colleges' || item.category === 'cutoffs') {
      const slug = item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      onSelectCollege((slug || 'mithibai') + qs);
    }
  }, [streamParam, toggleTheme, onOpenSignIn, navigate, onSelectCollege]);

  const handleResetCutoffFilters = useCallback(() => {
    const next = new URLSearchParams(searchParams);
    ['region', 'stream', 'range', 'percentage', 'branch', 'capRound', 'seatCategory', 'status', 'sort', 'query', 'page'].forEach((k) =>
      next.delete(k)
    );
    setInputValue('');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const cutoffChips: CutoffFilterChip[] = useMemo(() => {
    const chips: CutoffFilterChip[] = [];
    const removeParam = (key: string) => () => {
      const next = new URLSearchParams(searchParams);
      next.delete(key);
      setSearchParams(next, { replace: true });
    };

    if (regionParam && regionParam !== 'All Mumbai' && regionParam !== 'All Maharashtra') {
      chips.push({ id: 'region', label: `Region: ${regionParam}`, onRemove: removeParam('region') });
    }
    if (streamParam && !streamParam.startsWith('All')) {
      chips.push({ id: 'stream', label: `Stream: ${streamParam}`, onRemove: removeParam('stream') });
    }
    if (branchParam && !branchParam.startsWith('All')) {
      chips.push({ id: 'branch', label: `Branch: ${branchParam}`, onRemove: removeParam('branch') });
    }
    if (rangeParam) {
      chips.push({ id: 'range', label: `Range: ${rangeParam}`, onRemove: removeParam('range') });
    }
    if (percentageParam) {
      chips.push({ id: 'pct', label: `≤ ${percentageParam}%`, onRemove: removeParam('percentage') });
    }
    if (capRoundParam) {
      chips.push({ id: 'round', label: `CAP Round ${capRoundParam}`, onRemove: removeParam('capRound') });
    }
    if (seatCategoryParam) {
      chips.push({ id: 'seat', label: `Category: ${seatCategoryParam}`, onRemove: removeParam('seatCategory') });
    }
    return chips;
  }, [searchParams, setSearchParams, regionParam, streamParam, branchParam, rangeParam, percentageParam, capRoundParam, seatCategoryParam]);

  const cutoffCards: CutoffCardItem[] = useMemo(() => {
    return filteredResults.map((item) => {
      const cutoffMatch = (item.badgeSub || item.subtitle || '').match(/(\d+(?:\.\d+)?)\s*%/);
      const metricValue = cutoffMatch ? `${cutoffMatch[1]}%` : '—';
      const subtitle = isEngineeringCutoff
        ? item.meta?.[1] || item.badgeSub || 'Maharashtra'
        : item.meta?.[1]?.replace('Region: ', '') || item.badgeSub || 'Mumbai';

      return {
        id: item.id,
        title: item.title,
        subtitle,
        badgeText: item.badgeCategory || (isEngineeringCutoff ? 'CAP' : 'FYJC'),
        yearText: isEngineeringCutoff ? '2026-27' : 'Expected',
        metricLabel: isEngineeringCutoff ? `${capRoundParam ? `R${capRoundParam} ` : ''}Cutoff` : 'FYJC Cutoff',
        metricValue,
        statusText: item.badgeSub?.match(/CAP R\d+/)?.[0] || (isEngineeringCutoff ? 'CAP' : 'Cutoff'),
        statusTone: 'warning',
        onClick: () => handleActionClick(item),
      };
    });
  }, [filteredResults, isEngineeringCutoff, capRoundParam, handleActionClick]);

  // Use CutoffExplorerLayout for the /cutoffs explorer view
  if (activeCategory === 'cutoffs') {
    if (isEngLoading || (isEngineeringCutoff && !engDataset)) {
      return (
        <main className="w-full pt-24 pb-20 bg-slate-100 dark:bg-[#070D18] min-h-screen">
          <div className="max-w-4xl mx-auto px-4 py-16">
            <PencilLoader size="medium" variant="spin" message="Loading Engineering CAP Round 1–4 cutoffs..." />
          </div>
        </main>
      );
    }

    const sidebarContent = (
      <ResultFilterDrawer
        isOpen={true}
        inline={true}
        onClose={() => { }}
        category="cutoffs"
      />
    );

    return (
      <CutoffExplorerLayout
        backLabel="Back to Home"
        onBack={() => navigate('/')}
        eyebrowText={headerInfo.badge}
        eyebrowTone={isEngineeringCutoff ? 'blue' : 'amber'}
        title={headerInfo.title}
        summaryText={`${filteredResults.length} results • ${isEngineeringCutoff ? 'CAP Rounds 1–4' : 'Mumbai & MMR'
          }`}
        searchQuery={inputValue}
        onSearchChange={setInputValue}
        searchPlaceholder={
          isEngineeringCutoff
            ? 'Search engineering colleges, DTE code, branch, or city...'
            : 'Search colleges, streams, or cutoff codes...'
        }
        sortValue={sortParam || 'default'}
        onSortChange={(val) => {
          const next = new URLSearchParams(searchParams);
          if (val === 'default') next.delete('sort');
          else next.set('sort', val);
          setSearchParams(next, { replace: true });
        }}
        sortOptions={[
          { value: 'default', label: 'Sort: Recommended' },
          { value: 'cutoff_desc', label: 'Percentage: High to Low' },
          { value: 'cutoff_asc', label: 'Percentage: Low to High' },
          { value: 'name_asc', label: 'Alphabetical: A to Z' },
        ]}
        chips={cutoffChips}
        activeFilterCount={cutoffChips.length + (query.trim() ? 1 : 0)}
        onResetFilters={handleResetCutoffFilters}
        sidebarContent={sidebarContent}
        drawerTitle="Filter Cutoffs"
        items={cutoffCards}
        emptyTitle="No matching cutoffs found"
        emptyDescription="Try resetting a filter, switching to All Mumbai, or searching for a broader college name."
        headerIcon={BarChart2}
      />
    );
  }

  return (
    <main
      ref={containerRef}
      className="w-full pt-20 sm:pt-24 pb-20 bg-slate-100 dark:bg-[#070D18] min-h-screen text-slate-900 dark:text-[#F4F7FB] transition-colors duration-200"
    >
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:gap-6 mb-6 sm:mb-8 text-left relative z-30 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-[#007DCC] dark:text-[#86cfff] text-xs font-bold uppercase tracking-wider mb-2">
                <MapPin className="w-3.5 h-3.5" />
                <span>{headerInfo.badge}</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-[#F4F7FB] break-words">
                {headerInfo.title}
              </h1>
            </div>
          </div>

          <div ref={searchContainerRef} className="relative z-30 w-full md:w-1/2 min-w-0">
            <div className="flex items-center w-full min-w-0 bg-white dark:bg-[#0D1828] rounded-2xl px-3 sm:px-4 py-3 shadow-xs transition-all border border-slate-300 dark:border-[#D3B5E8]/15 focus-within:border-[#007DCC] focus-within:ring-2 focus-within:ring-[#007DCC]/20">
              <Search className="text-[#007DCC] dark:text-[#9ccaff] mr-2 sm:mr-3 w-5 h-5 shrink-0" />
              <input
                aria-label="Search opportunities, courses, and institutions in Mumbai"
                type="text"
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  setIsSearchDropdownOpen(true);
                }}
                onFocus={() => setIsSearchDropdownOpen(true)}
                placeholder="Search colleges, courses, people, PDFs, and more..."
                className="w-full min-w-0 bg-transparent font-medium text-sm sm:text-base text-slate-900 dark:text-[#F4F7FB] placeholder:text-slate-400 dark:placeholder:text-[#A9B8CA]/60 focus:outline-none"
              />
              {inputValue && (
                <button
                  type="button"
                  onClick={() => setInputValue('')}
                  title="Clear search"
                  className="flex items-center justify-center shrink-0 w-8 h-8 text-slate-400 hover:text-slate-900 dark:text-[#A9B8CA] dark:hover:text-[#F4F7FB] rounded-full transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            {inputValue.trim().length > 0 && isSearchDropdownOpen && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-[#1a202b] border border-slate-300 dark:border-[#D3B5E8]/20 rounded-2xl shadow-xl overflow-hidden z-40 text-left">
                <div className="max-h-[min(60vh,420px)] overflow-y-auto p-2">
                  {searchSuggestions.length > 0 ? (
                    searchSuggestions.map((item) => (
                      <button
                        key={`${item.category}-${item.id}`}
                        type="button"
                        onClick={() => {
                          setIsSearchDropdownOpen(false);
                          if (item.action || item.href || item.category === 'pdf' || item.category === 'pdfs' || item.category === 'connect' || item.category === 'careers') {
                            handleActionClick(item);
                            return;
                          }
                          setSearchParams((prev) => {
                            const next = new URLSearchParams(prev);
                            next.set('query', inputValue.trim());
                            return next;
                          }, { replace: true });
                          setActiveCategory(item.category as CategoryType);
                          setSearchPhase('understanding');
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-slate-100 dark:hover:bg-[#242a36] rounded-xl transition-colors flex items-start gap-3"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-slate-800 dark:text-[#F4F7FB]">{item.title}</span>
                          <span className={`mt-0.5 text-xs text-slate-500 dark:text-[#A9B8CA] line-clamp-2 ${item.category === 'colleges' ? 'hidden sm:block' : 'block'}`}>{item.subtitle || item.badgeCategory}</span>
                        </span>
                        <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-slate-400">{item.badgeCategory}</span>
                      </button>
                    ))
                  ) : (
                    <div className="px-4 py-3 text-sm text-slate-500 dark:text-[#A9B8CA]">No matching results yet</div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSearchParams((prev) => {
                        const next = new URLSearchParams(prev);
                        next.set('query', inputValue.trim());
                        return next;
                      }, { replace: true });
                      setIsSearchDropdownOpen(false);
                      setActiveCategory('all');
                      setSearchPhase('understanding');
                    }}
                    className="w-full text-left px-4 py-2.5 mt-1 hover:bg-slate-100 dark:hover:bg-[#242a36] rounded-xl transition-colors flex items-center justify-between text-xs sm:text-sm font-semibold text-[#007DCC] dark:text-[#86cfff] border-t border-slate-100 dark:border-white/5"
                  >
                    <span>{`Search "${inputValue.trim()}" in All Categories`}</span>
                    <Search className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none" role="tablist">
              {[
                { id: 'all', label: 'All Results' },
                { id: 'colleges', label: 'Colleges' },
                { id: 'courses', label: 'Courses' },
                { id: 'careers', label: 'Careers' },
                { id: 'classes', label: 'Classes' },
                { id: 'cutoffs', label: 'Cutoffs' },
                { id: 'pdf', label: 'PDF Resources' },
                { id: 'connect', label: 'Connect' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveCategory(tab.id as CategoryType)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${activeCategory === tab.id
                    ? 'bg-[#007DCC] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-[#A9B8CA] dark:hover:text-[#F4F7FB] bg-white dark:bg-[#0D1828] hover:bg-slate-100 dark:hover:bg-[#161c27] border border-slate-300 dark:border-white/5'
                    }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            {showResults && (
              <div className="flex items-center gap-2">
                {(activeCategory === 'classes' || activeCategory === 'colleges' || activeCategory === 'all') && (
                  <select
                    className="px-3 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-white dark:bg-[#0D1828] text-slate-700 dark:text-[#A9B8CA] border border-slate-300 dark:border-white/10 focus:outline-none focus:border-[#007DCC] cursor-pointer"
                    value={sortParam || 'default'}
                    onChange={(e) => {
                      const val = e.target.value;
                      const next = new URLSearchParams(searchParams);
                      if (val === 'default') {
                        next.delete('sort');
                        next.delete('userLoc');
                        setSearchParams(next, { replace: true });
                      } else {
                        next.set('sort', val);
                        setSearchParams(next, { replace: true });
                      }
                    }}
                  >
                    <option value="default">Sort: Recommended</option>
                    {(activeCategory === 'colleges' || activeCategory === 'all') && (
                      <>
                        <option value="cutoff_desc">Percentage: High to Low</option>
                        <option value="cutoff_asc">Percentage: Low to High</option>
                      </>
                    )}
                    <option value="name_asc">Alphabetical: A to Z</option>
                  </select>
                )}
                {hasCategoryFilters && (
                  <button
                    type="button"
                    onClick={handleModifyFilters}
                    className="lg:hidden inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold bg-white dark:bg-[#0D1828] text-slate-700 dark:text-[#A9B8CA] border border-slate-300 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-[#161c27] transition-all whitespace-nowrap shrink-0"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    Modify Filters
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {activeCategory === 'careers' && showResults && (
          <div className="mb-6 p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0D1828] border border-slate-200 dark:border-white/10 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-[#007DCC] dark:text-[#86cfff] shrink-0">
                <Compass className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-sm text-slate-900 dark:text-[#F4F7FB]">Looking for step-by-step career pathways?</h4>
                <p className="text-xs text-slate-500 dark:text-[#71839A]">Explore structured Mumbai career roadmaps for CA, BMS, Tech &amp; Design.</p>
              </div>
            </div>
            <button
              onClick={() => navigate('/career-roadmap')}
              className="px-4 py-2 rounded-xl bg-[#007DCC] hover:bg-[#006cb0] text-white text-xs font-bold transition-all whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5"
            >
              <span>Open Career Roadmap</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start relative w-full">
          {hasCategoryFilters && (
            <aside className="hidden lg:block w-[300px] shrink-0 sticky top-28 z-20 h-[calc(100vh-8rem)]">
              <ResultFilterDrawer
                isOpen={true}
                inline={true}
                onClose={() => { }}
                category={
                  activeCategory === 'classes'
                    ? 'classes'
                    : activeCategory === 'courses'
                      ? 'courses'
                      : activeCategory === 'careers'
                        ? 'careers'
                        : 'colleges'
                }
              />
            </aside>
          )}

          <div ref={resultsContainerRef} className="flex-1 w-full min-w-0">
            {searchPhase === 'understanding' ? (
              <div className="py-12">
                <PencilLoader size="medium" variant="spin" message={getLoaderMessage(activeCategory)} />
              </div>
            ) : searchPhase === 'skeleton' ? (
              <SkeletonResultCards />
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 lg:gap-6 px-4 sm:px-0">
                  {filteredResults.length === 0 ? (
                    <div className="col-span-full w-full max-w-xl mx-auto p-6 sm:p-10 text-center rounded-2xl bg-white dark:bg-[#0D1828] text-slate-600 dark:text-[#A9B8CA] border border-slate-300 dark:border-white/10 shadow-xs">
                      <div className="mx-auto mb-5 w-28 sm:w-32">
                        <MascotArt variant="thinking" className="w-full" alt="InfoBuddy mascot helping a student retry a search" />
                      </div>
                      <p className="text-base font-semibold text-slate-900 dark:text-[#F4F7FB] mb-1">
                        No matching results found for your filters
                      </p>
                      <p className="text-xs sm:text-sm mb-5 leading-relaxed">
                        Try resetting a filter, switching to All Mumbai, or searching for a broader course or college name.
                      </p>
                      <button
                        onClick={() => {
                          setInputValue('Hinduja');
                          setActiveCategory('all');
                        }}
                        className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#007DCC] text-white text-xs sm:text-sm font-semibold hover:bg-[#006cb0] transition-colors"
                      >
                        Adjust search or filters
                      </button>
                    </div>
                  ) : (
                    paginatedResults.map((item) => {
                      const isCollege = item.category === 'colleges' || item.category === 'cutoffs';
                      const isCutoff = item.category === 'cutoffs';
                      const isCourse = item.category === 'courses';
                      const isCareer = item.category === 'careers';
                      const isClass = item.category === 'classes';
                      const isPdf = item.category === 'pdf';
                      const itemCollegeId = getItemCollegeId(item);

                      const getStreams = (): string[] => {
                        if (item.category === 'colleges' && item.subtitle) {
                          const offeredPart = item.subtitle.split('•')[0].replace(/^Offered:\s*/i, '').trim();
                          return offeredPart.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 4);
                        }
                        if (item.category === 'cutoffs' && item.meta) {
                          return [item.meta[0], item.badgeSub ? `${item.badgeSub.split(' ')[0]} Cutoff` : ''].filter(Boolean);
                        }
                        if ((item.category === 'careers' || item.category === 'courses' || item.category === 'classes' || item.category === 'pdf') && item.meta) {
                          return item.meta.slice(0, 3);
                        }
                        return [];
                      };

                      const streams = getStreams();

                      if (isCollege || isCourse || isCareer || isClass || isPdf) {
                        const facts: { icon: any; value: string; label: string }[] = [];
                        if (!isCutoff) {
                          if (isCareer) {
                            if (item.meta?.[0]) facts.push({ icon: Award, value: item.meta[0], label: 'Level' });
                            if (item.meta?.[1]) facts.push({ icon: TrendingUp, value: item.meta[1], label: 'Sector' });
                          } else if (isPdf) {
                            if (item.meta?.[0]) facts.push({ icon: FileText, value: item.meta[0], label: 'Category' });
                            if (item.meta?.[1]) facts.push({ icon: Award, value: item.meta[1], label: 'Format' });
                          } else {
                            item.meta.forEach((m) => {
                              if (isClass || isCollege) return;
                              const lower = m.toLowerCase();
                              if (lower.includes('autonomous') || lower.includes('university')) {
                                facts.push({ icon: Building2, value: m.split('•')[0].trim(), label: 'Status' });
                              } else if (lower.includes('naac') || lower.includes('grade')) {
                                facts.push({ icon: Star, value: m.split('•').find((p) => p.toLowerCase().includes('naac') || p.toLowerCase().includes('grade'))?.trim() || m, label: 'Rating' });
                              } else if (lower.includes('student') || lower.includes('batch')) {
                                facts.push({ icon: Users, value: m, label: 'Students' });
                              } else if (lower.includes('year') || lower.includes('exp')) {
                                facts.push({ icon: Award, value: m, label: 'Experience' });
                              } else {
                                facts.push({ icon: CheckCircle, value: m, label: isCourse ? 'Feature' : 'Info' });
                              }
                            });
                          }
                        }

                        const collegeCutoffGroup = isCollege ? getCollegeCutoffGroup(itemCollegeId || item.id) : null;
                        const highestCutoff = collegeCutoffGroup && collegeCutoffGroup.length > 0 ? Math.max(...collegeCutoffGroup.map((c) => c.cutoff)) : null;

                        const HeaderIcon = isCutoff ? BarChart2 : isCollege ? Building2 : isCourse ? GraduationCap : isCareer ? TrendingUp : isPdf ? FileText : MonitorPlay;

                        const isClickable = !!(
                          item.category === 'careers' ||
                          item.category === 'pdf' ||
                          (item.category === 'classes' && (item.slug || item.id)) ||
                          itemCollegeId ||
                          item.category === 'colleges' ||
                          item.category === 'cutoffs'
                        );

                        return (
                          <article
                            key={item.id}
                            className={`result-card-anim group flex flex-col p-0 min-w-0 rounded-2xl bg-white dark:bg-[#0D1828] transition-all duration-200 shadow-sm border border-slate-200 dark:border-[#D3B5E8]/12 text-left relative ${isClickable ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-[#121f33] hover:shadow-md hover:border-[#007DCC]/50 dark:hover:border-[#007DCC]/50' : ''
                              }`}
                            data-category={item.category}
                            onClick={isClickable ? () => handleActionClick(item) : undefined}
                          >
                            <div className="relative w-full h-[90px] sm:h-[110px] rounded-t-[15px] bg-gradient-to-br from-[#091540] via-[#0B3366] to-[#007DCC] shrink-0 flex items-start justify-between gap-2 p-3 sm:p-4 overflow-hidden">
                              <HeaderIcon
                                aria-hidden="true"
                                className="pointer-events-none absolute -right-2 -bottom-2 w-20 h-20 sm:w-28 sm:h-28 text-white/10"
                              />
                              <span className="relative min-w-0 px-2 py-1 rounded bg-[#007DCC] border border-white/20 text-white text-[10px] font-bold uppercase tracking-wider leading-snug break-words shadow-sm">
                                {item.badgeCategory || (isCutoff ? 'CUTOFF' : isCollege ? 'COLLEGE' : isCourse ? 'COURSE' : isCareer ? 'CAREER' : isPdf ? 'PDF RESOURCE' : 'CLASS')}
                              </span>
                              <button
                                type="button"
                                aria-label="Save"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (onSaveItem && item.category !== 'cutoffs') onSaveItem(item as SearchResultItem);
                                }}
                                className="relative shrink-0 w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full bg-black/20 hover:bg-black/40 transition-colors border border-white/20"
                              >
                                <Bookmark className={`w-4 h-4 ${savedItemIds?.includes(item.id) ? 'fill-[#19A7E8] text-[#19A7E8]' : 'text-white'}`} />
                              </button>
                            </div>

                            <div className="p-3 sm:p-4 flex flex-col flex-grow min-w-0">
                              <div className="mb-2 min-w-0 flex flex-col gap-1">
                                <h2 className={`text-[13px] sm:text-[14px] font-bold text-slate-900 dark:text-[#F4F7FB] leading-snug break-words ${isClickable ? 'group-hover:text-[#007DCC] dark:group-hover:text-[#9ccaff] transition-colors' : ''}`}>
                                  {item.title}
                                </h2>

                                <div className="flex items-start gap-1 text-slate-500 dark:text-[#A9B8CA] min-w-0">
                                  <MapPin className="w-3.5 h-3.5 shrink-0 mt-[2px] text-slate-400 dark:text-[#71839A]" />
                                  <span className="min-w-0 text-xs leading-snug break-words font-medium">
                                    {item.badgeSub || 'Mumbai'}
                                  </span>
                                </div>

                                {((isCollege && highestCutoff !== null) || (isCollege && item.subtitle?.includes('Cutoff:'))) && (
                                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                    <span className="text-sm font-extrabold text-[#007DCC] dark:text-[#86cfff] bg-[#007DCC]/10 dark:bg-[#86cfff]/10 px-2 py-0.5 rounded-md">
                                      {highestCutoff !== null ? `${highestCutoff}%` : item.subtitle!.split('Cutoff:')[1]?.trim()}
                                    </span>
                                    <span className="text-[11px] font-semibold text-slate-600 dark:text-[#A9B8CA] uppercase tracking-wide">
                                      FYJC Cutoff
                                    </span>
                                  </div>
                                )}
                              </div>

                              <div className="hidden sm:flex flex-col flex-grow min-w-0">
                                {streams.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 mb-3 min-w-0">
                                    {streams.slice(0, 2).map((stream, idx) => (
                                      <span key={idx} className="max-w-full px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-[#162133] border border-slate-200 dark:border-white/5 text-slate-600 dark:text-[#A9B8CA] text-[11px] leading-snug font-medium break-words">
                                        {stream}
                                      </span>
                                    ))}
                                  </div>
                                )}

                                {facts.length > 0 && (
                                  <div className="mt-auto flex items-stretch bg-slate-50 dark:bg-[#121E30] rounded-xl p-2 border border-slate-200 dark:border-white/5 mb-3 min-w-0">
                                    {facts.slice(0, 2).map((fact, idx) => {
                                      const FactIcon = fact.icon;
                                      return (
                                        <div key={idx} className="flex-1 flex flex-col items-center justify-center text-center px-1 border-r border-slate-200 dark:border-white/5 last:border-0 min-w-0">
                                          <FactIcon className="w-3.5 h-3.5 text-[#19A7E8] shrink-0 mb-1" />
                                          <span className="w-full text-slate-800 dark:text-[#F4F7FB] font-semibold text-xs leading-snug break-words">{fact.value}</span>
                                          <span className="w-full text-[10px] text-slate-500 dark:text-[#71839A] mt-0.5 leading-snug break-words">{fact.label}</span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                                <div className={`${facts.length === 0 ? 'mt-auto' : ''}`} />
                              </div>

                              <div className="flex sm:hidden flex-col flex-grow min-w-0 gap-1.5 mb-2 mt-auto text-[11px] text-slate-600 dark:text-[#A9B8CA] font-medium leading-snug">
                                {isCollege && !isCutoff && (
                                  <div><span className="text-slate-400 font-normal">Cutoff:</span> Check Details</div>
                                )}
                                {isCourse && (
                                  <>
                                    <div><span className="text-slate-400 font-normal">Stream:</span> {streams[0] || 'General'}</div>
                                    <div>
                                      <span className="text-slate-400 font-normal">Fees:</span>{' '}
                                      {item.subtitle?.includes('₹')
                                        ? item.subtitle.split('•').find((p: string) => p.includes('₹'))?.replace('Approx.', '').trim()
                                        : 'View Details'}
                                    </div>
                                  </>
                                )}
                                {isCareer && (
                                  <>
                                    <div><span className="text-slate-400 font-normal">Industry:</span> {streams[0] || 'General'}</div>
                                    {item.meta?.[0] && <div><span className="text-slate-400 font-normal">Level:</span> {item.meta[0]}</div>}
                                  </>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      }

                      return (
                        <article
                          key={item.id}
                          className="result-card-anim group flex flex-col justify-between p-3 sm:p-4 rounded-2xl bg-white dark:bg-[#0D1828] hover:bg-slate-50 dark:hover:bg-[#121f33] transition-all duration-200 shadow-sm hover:shadow-md border border-slate-200 dark:border-[#D3B5E8]/12 hover:border-[#007DCC]/50 dark:hover:border-[#D3B5E8]/30 text-left cursor-pointer min-w-0"
                          data-category={item.category}
                          onClick={() => handleActionClick(item)}
                        >
                          <div className="mb-2 min-w-0">
                            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 mb-1.5 min-w-0">
                              <span
                                className={`text-[9px] font-bold uppercase tracking-widest ${item.tagColor === 'tertiary'
                                  ? 'text-emerald-600 dark:text-[#51dcbc]'
                                  : item.tagColor === 'secondary'
                                    ? 'text-[#007DCC] dark:text-[#86cfff]'
                                    : item.tagColor === 'lavender'
                                      ? 'text-purple-500 dark:text-[#D3B5E8]'
                                      : 'text-[#007DCC] dark:text-[#86cfff]'
                                  }`}
                              >
                                {item.badgeCategory}
                              </span>
                              {item.badgeSub && (
                                <span className="min-w-0 text-[9px] sm:text-[10px] text-slate-400 dark:text-[#71839A] break-words">
                                  · {item.badgeSub}
                                </span>
                              )}
                            </div>

                            <h2 className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-[#F4F7FB] leading-snug tracking-tight group-hover:text-[#007DCC] dark:group-hover:text-[#9ccaff] transition-colors break-words">
                              {item.title}
                            </h2>

                            {item.category === 'colleges' && streams.length > 0 ? (
                              <p className="mt-1 text-[10px] sm:text-[11px] text-slate-500 dark:text-[#71839A] break-words">
                                {streams.join(' · ')}
                              </p>
                            ) : item.subtitle && (
                              <p className="mt-1 text-[10px] sm:text-[11px] text-slate-500 dark:text-[#71839A] break-words">
                                {item.subtitle.replace(/^Specialization:\s*/i, '')}
                              </p>
                            )}
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-12 mb-8">
                    <button
                      onClick={() => handlePageChange(Math.max(1, safePage - 1))}
                      disabled={safePage === 1}
                      className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 dark:text-[#A9B8CA] hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div className="flex items-center gap-1.5 mx-2">
                      {[...Array(totalPages)].map((_, i) => {
                        const page = i + 1;
                        if (
                          page === 1 ||
                          page === totalPages ||
                          (page >= safePage - 1 && page <= safePage + 1)
                        ) {
                          return (
                            <button
                              key={page}
                              onClick={() => handlePageChange(page)}
                              className={`w-9 h-9 rounded-xl text-sm font-bold flex items-center justify-center transition-all ${safePage === page
                                ? 'bg-[#007DCC] text-white shadow-sm'
                                : 'bg-white dark:bg-[#0D1828] text-slate-700 dark:text-[#A9B8CA] border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5'
                                }`}
                            >
                              {page}
                            </button>
                          );
                        }
                        if (page === safePage - 2 || page === safePage + 2) {
                          return <span key={page} className="text-slate-400 dark:text-slate-600 px-1">...</span>;
                        }
                        return null;
                      })}
                    </div>
                    <button
                      onClick={() => handlePageChange(Math.min(totalPages, safePage + 1))}
                      disabled={safePage === totalPages}
                      className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 dark:text-[#A9B8CA] hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <ResultFilterDrawer
        isOpen={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
        category={
          activeCategory === 'classes'
            ? 'classes'
            : activeCategory === 'courses'
              ? 'courses'
              : activeCategory === 'careers'
                ? 'careers'
                : 'colleges'
        }
      />
    </main>
  );
};