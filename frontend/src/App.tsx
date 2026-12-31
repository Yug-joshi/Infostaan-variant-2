import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { ShortlistItem } from './types';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomeScreen } from './components/HomeScreen';
import { SearchResultsScreen } from './components/SearchResultsScreen';
import { CategoryResultsPage } from './components/CategoryResultsPage';
import { CollegeDetailScreen } from './components/CollegeDetailScreen';
import { LawCutoffsPage } from './components/LawCutoffsPage';
import { ShortlistScreen } from './components/ShortlistScreen';
import { GuidanceScreen } from './components/GuidanceScreen';
import { CareerRoadmapScreen } from './components/CareerRoadmapScreen';
import { ConnectScreen } from './components/ConnectScreen';
import { MentorDetailScreen } from './components/MentorDetailScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { CompareModal } from './components/CompareModal';
import { SignInModal } from './components/SignInModal';
import { CutoffModal } from './components/CutoffModal';
import { ClassesModal } from './components/ClassesModal';
import { CategoryFilterModal, FilterCategoryType } from './components/CategoryFilterModal';
import { MobileSidebar } from './components/MobileSidebar';
import { TimetableSidebar } from './components/TimetableSidebar';
import type { TimetableLabel } from './components/TimetableSidebar';
import { Check } from 'lucide-react';
import logoImg from './assets/logo.png';
import { MascotArt } from './components/MascotArt';
import ClassDetailScreen from './components/ClassDetailScreen';
import { PDFResource } from './types';
import { PdfListingScreen } from './components/pdf/PdfListingScreen';
import { PdfDetailScreen } from './components/pdf/PdfDetailScreen';
import { CartScreen } from './components/cart/CartScreen';
import { CheckoutScreen } from './components/checkout/CheckoutScreen';
import { MyPurchasesScreen } from './components/purchases/MyPurchasesScreen';

const TIMETABLE_DISMISSED_KEY = 'infostaan_timetable_notice_dismissed_v2';

const ProtectedRoute: React.FC<{
  reason: string;
  children: React.ReactElement;
}> = ({ reason, children }) => {
  const { isAuthenticated, openSignIn } = useAuth();
  const location = useLocation();
  const promptedRef = useRef(false);

  useEffect(() => {
    if (!isAuthenticated && !promptedRef.current) {
      promptedRef.current = true;
      openSignIn(reason, {
        type: 'navigate',
        path: `${location.pathname}${location.search}`,
      });
    }
    if (isAuthenticated) {
      promptedRef.current = false;
    }
  }, [isAuthenticated, openSignIn, reason, location.pathname, location.search]);

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return children;
};

function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    isAuthenticated,
    isSignInOpen,
    openSignIn,
    closeSignIn,
    guardAction,
  } = useAuth();

  const [savedItems, setSavedItems] = useState<ShortlistItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = sessionStorage.getItem('infostaan_saved_items');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch (e) {
        console.error('Failed to parse saved items from sessionStorage', e);
      }
    }
    return [];
  });

  useEffect(() => {
    try {
      sessionStorage.setItem('infostaan_saved_items', JSON.stringify(savedItems));
    } catch (e) {
      console.error('Failed to save items to sessionStorage', e);
    }
  }, [savedItems]);

  const allSavedItemIds = useMemo(
    () => savedItems.flatMap((i) => [i.id, i.collegeId || '']).filter(Boolean),
    [savedItems]
  );
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);
  const [compareColleges, setCompareColleges] = useState<{ col1: string; col2: string }>({
    col1: 'mithibai',
    col2: 'hr-college',
  });
  const [isCutoffOpen, setIsCutoffOpen] = useState<boolean>(false);
  const [isClassesOpen, setIsClassesOpen] = useState<boolean>(false);
  const [isCategoryFilterOpen, setIsCategoryFilterOpen] = useState<boolean>(false);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<FilterCategoryType>('colleges');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [timetableView, setTimetableView] = useState<'popup' | 'sidebar' | null>(() => {
    try {
      return localStorage.getItem(TIMETABLE_DISMISSED_KEY) === 'true' ? null : 'popup';
    } catch (error) {
      console.error('Failed to read timetable notice state from localStorage', error);
      return 'popup';
    }
  });
  const [selectedTimetable, setSelectedTimetable] = useState<TimetableLabel>('SSC');
  const [toastState, setToastState] = useState<{ message: string; kind: 'success' | 'info' } | null>(null);
  const [isBooting, setIsBooting] = useState<boolean>(true);

  const showToast = useCallback((message: string, kind: 'success' | 'info' = 'info') => {
    setToastState({ message, kind });
    setTimeout(() => {
      setToastState(null);
    }, 2800);
  }, []);

  const handleGuardedNavigate = useCallback(
    (path: string, reason: string) => {
      const normalized = path.startsWith('/') ? path : `/${path}`;
      guardAction(reason, {
        type: 'callback',
        run: () => navigate(normalized),
      });
    },
    [guardAction, navigate]
  );

  const handleOpenCategoryFilter = (cat: FilterCategoryType) => {
    setActiveCategoryFilter(cat);
    setIsCategoryFilterOpen(true);
  };

  const handleCloseTimetableSidebar = useCallback(() => {
    setTimetableView(null);
    try {
      localStorage.setItem(TIMETABLE_DISMISSED_KEY, 'true');
    } catch (error) {
      console.error('Failed to save timetable notice state to localStorage', error);
    }
  }, []);

  const handleApplyCategoryFilters = (cat: FilterCategoryType, filters: Record<string, string>) => {
    setIsCategoryFilterOpen(false);
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v && !v.startsWith('All')) {
        params.set(k, v);
      }
    });
    const queryString = params.toString();
    navigate(queryString ? `/${cat}?${queryString}` : `/${cat}`);
  };

  const handleViewAllCategory = (cat: FilterCategoryType) => {
    setIsCategoryFilterOpen(false);
    navigate(`/${cat}`);
  };

  const handleViewAllClasses = () => {
    setIsClassesOpen(false);
    navigate('/classes');
  };

  const handleViewAllCutoffs = (educationLevel?: string) => {
    setIsCutoffOpen(false);
    if (educationLevel === 'law3') {
      navigate('/cutoffs/law-3yr');
    } else if (educationLevel === 'engineering') {
      navigate('/cutoffs?educationLevel=engineering');
    } else {
      navigate('/cutoffs');
    }
  };

  const handleApplyClassesFilters = (filters: {
    interest?: string;
    region?: string;
    specialization?: string;
    searchQuery?: string;
  }) => {
    setIsClassesOpen(false);
    const params = new URLSearchParams();
    if (filters.interest && !filters.interest.startsWith('All')) params.set('interest', filters.interest);
    if (filters.region && !filters.region.startsWith('All')) params.set('region', filters.region);
    if (filters.specialization && !filters.specialization.startsWith('All')) {
      params.set('specialization', filters.specialization);
    }
    if (filters.searchQuery) params.set('query', filters.searchQuery);
    const queryString = params.toString();
    navigate(queryString ? `/classes?${queryString}` : '/classes');
  };

  const handleApplyCutoffFilters = (filters: {
    educationLevel?: string;
    selectedRangeId?: string | null;
    percentageExact?: string;
    stream?: string;
    branch?: string;
    region?: string;
    searchQuery?: string;
    lawCategory?: string;
  }) => {
    setIsCutoffOpen(false);
    const params = new URLSearchParams();

    if (filters.educationLevel === 'law3') {
      if (filters.lawCategory) params.set('category', filters.lawCategory);
      if (filters.percentageExact) params.set('percentile', filters.percentageExact);
      if (filters.region && filters.region !== 'All Mumbai') params.set('region', filters.region);
      if (filters.searchQuery) params.set('query', filters.searchQuery);
      const queryString = params.toString();
      navigate(`/cutoffs/law-3yr${queryString ? '?' + queryString : ''}`);
      return;
    }

    if (filters.educationLevel) params.set('educationLevel', filters.educationLevel);
    if (filters.selectedRangeId && filters.selectedRangeId !== 'all') {
      params.set('range', filters.selectedRangeId);
    } else if (filters.percentageExact) {
      params.set('percentage', filters.percentageExact);
    }
    if (filters.educationLevel === 'engineering') {
      if (filters.branch && !filters.branch.startsWith('All')) params.set('branch', filters.branch);
      if (filters.region && filters.region !== 'All Maharashtra') params.set('region', filters.region);
    } else {
      if (filters.percentageExact) params.set('percentage', filters.percentageExact);
      if (filters.stream && !filters.stream.startsWith('All')) params.set('stream', filters.stream);
      if (filters.region && !filters.region.startsWith('All')) params.set('region', filters.region);
    }
    if (filters.searchQuery) params.set('query', filters.searchQuery);
    const queryString = params.toString();
    navigate(`/cutoffs${queryString ? '?' + queryString : ''}`);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsBooting(false);
    }, 1400);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname, location.search]);

  const handleSearch = (query: string, category: string = 'all') => {
    if (category === 'all') {
      navigate(`/search?query=${encodeURIComponent(query)}`);
    } else {
      navigate(`/${category}?query=${encodeURIComponent(query)}`);
    }
  };

  const handleSelectCollege = (collegeSlug: string) => {
    if (collegeSlug.startsWith('mh-law-3yr-')) {
      navigate(`/cutoffs/law-3yr?focus=${encodeURIComponent(collegeSlug)}`);
      return;
    }
    navigate(`/college/${collegeSlug}`);
  };

  const isCollegeSaved = (id: string) => savedItems.some((item) => item.collegeId === id);

  const handleToggleSaveCollege = (id: string) => {
    if (isCollegeSaved(id)) {
      setSavedItems(savedItems.filter((item) => item.collegeId !== id));
      showToast('Removed college from shortlist');
    } else {
      let collegeTitle = 'Mithibai College of Arts & Commerce';
      let region = 'Western Suburbs';
      let info = 'Vile Parle West, Mumbai • B.Com, BMS, BAF • Approx. ₹45,000/yr';
      let line = 'Western Line';

      if (id === 'hr-college') {
        collegeTitle = 'H.R. College of Commerce & Economics';
        region = 'South Mumbai';
        info = 'Churchgate, Mumbai • B.Com, BAF, BFM • Approx. ₹38,000/yr';
        line = 'South Mumbai';
      } else if (id === 'hinduja') {
        collegeTitle = 'K.P.B. Hinduja College of Commerce';
        region = 'South Mumbai';
        info = 'Charni Road, Mumbai • B.Com, BAF, BFM, BMS • Approx. ₹32,000/yr';
        line = 'Western Line (South)';
      } else if (id === 'podar') {
        collegeTitle = 'R.A. Podar College of Commerce & Economics';
        region = 'Central Mumbai';
        info = 'Matunga, Mumbai • B.Com, BMS, BAF • Approx. ₹28,000/yr';
        line = 'Central Line';
      } else if (id === 'jai-hind') {
        collegeTitle = 'Jai Hind College (Autonomous)';
        region = 'South Mumbai';
        info = 'Churchgate, Mumbai • BMS, BAF, Data Science • Approx. ₹48,000/yr';
        line = 'Western Line (Marine Drive)';
      } else if (id === 'nm-college') {
        collegeTitle = 'Narsee Monjee College of Commerce & Economics';
        region = 'Western Suburbs';
        info = 'Vile Parle West, Mumbai • B.Com, BAF, BMS • Approx. ₹42,000/yr';
        line = 'Western Line';
      } else if (id === 'xaviers') {
        collegeTitle = "St. Xavier's College (Autonomous)";
        region = 'South Mumbai';
        info = 'Fort / Dhobi Talao, Mumbai • B.Com, BMS, BA, B.Sc • Approx. ₹45,000/yr';
        line = 'Central / Western Line (CSMT)';
      }

      const newItem: ShortlistItem = {
        id: `item-${Date.now()}`,
        category: 'college',
        title: collegeTitle,
        regionBadge: region,
        badgeType: region,
        locationInfo: info,
        timeSavedText: 'Saved just now',
        lineText: line,
        iconType: 'school',
        canCompare: true,
        collegeId: id,
      };
      setSavedItems([newItem, ...savedItems]);
      showToast('Saved to shortlist!', 'success');
    }
  };

  const handleToggleSaveItem = (item: any) => {
    const itemCollegeId = item.collegeSlug || item.collegeId;
    const isSaved = savedItems.some(
      (i) => i.id === item.id || (itemCollegeId && i.collegeId && i.collegeId === itemCollegeId)
    );

    if (isSaved) {
      setSavedItems(
        savedItems.filter(
          (i) => i.id !== item.id && (!itemCollegeId || !i.collegeId || i.collegeId !== itemCollegeId)
        )
      );
      showToast('Removed from shortlist');
    } else {
      const isCollege = item.category === 'colleges' || item.category === 'cutoffs';
      const newItem: ShortlistItem = {
        id: item.id,
        category: isCollege
          ? 'college'
          : item.category === 'courses'
            ? 'course'
            : item.category === 'classes'
              ? 'class'
              : 'career',
        title: item.title,
        regionBadge: item.badgeSub || 'Mumbai',
        badgeType: item.badgeCategory || (isCollege ? 'COLLEGE' : 'INFO'),
        locationInfo: item.subtitle || item.badgeSub || 'Mumbai',
        timeSavedText: 'Saved just now',
        lineText: item.badgeSub || 'General',
        iconType: isCollege ? 'school' : item.category === 'courses' ? 'library_books' : 'work',
        canCompare: isCollege,
        collegeId: itemCollegeId,
      };
      setSavedItems([newItem, ...savedItems]);
      showToast('Saved to shortlist!', 'success');
    }
  };

  const isPdfSaved = (pdfId: string) =>
    savedItems.some((i) => i.id === `pdf-${pdfId}` || i.pdfId === pdfId);

  const handleToggleSavePdf = (pdf: PDFResource) => {
    if (isPdfSaved(pdf.id)) {
      setSavedItems(savedItems.filter((i) => i.id !== `pdf-${pdf.id}` && i.pdfId !== pdf.id));
      showToast('Removed publication from shortlist');
    } else {
      const newItem: ShortlistItem = {
        id: `pdf-${pdf.id}`,
        category: 'pdf',
        title: pdf.title,
        regionBadge: pdf.category,
        badgeType: 'PDF RESOURCE',
        locationInfo: `₹${pdf.price} • ${pdf.pages} Pages • ${pdf.edition}`,
        timeSavedText: 'Saved just now',
        lineText: pdf.category,
        iconType: 'file_text',
        canCompare: false,
        pdfId: pdf.id,
        pdfSlug: pdf.slug,
        price: pdf.price,
      };
      setSavedItems([newItem, ...savedItems]);
      showToast('Saved to shortlist!', 'success');
    }
  };

  const handleRemoveSavedItem = (id: string) => {
    setSavedItems(savedItems.filter((item) => item.id !== id));
    showToast('Item removed from shortlist');
  };

  const handleOpenCompare = (primaryCollegeId?: string) => {
    if (primaryCollegeId) {
      setCompareColleges({
        col1: primaryCollegeId,
        col2: primaryCollegeId === 'mithibai' ? 'hr-college' : 'mithibai',
      });
    }
    setIsCompareOpen(true);
  };

  const isLaw3Query = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return params.get('educationLevel') === 'law3' || params.get('exam') === 'law3';
  }, [location.search]);

  if (isBooting) {
    return (
      <div className="min-h-screen flex items-center justify-center font-sans transition-colors duration-200 bg-slate-100 dark:bg-[#070D18] relative overflow-hidden">
        <img
          src={logoImg}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute select-none object-contain"
          style={{
            width: 'min(55vw, 280px)',
            top: '40%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
          }}
        />
        <div className="absolute z-10 text-center px-4 animate-in fade-in duration-150 top-[68%] sm:top-[75%] left-1/2 sm:left-[49%] -translate-x-1/2 -translate-y-1/2 w-full max-w-sm sm:max-w-none">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-[#F4F7FB]">
            Infostaan<span className="text-[#007DCC]">.</span>
          </h1>
          <p className="text-sm sm:text-sm font-semibold tracking-wide text-slate-500 dark:text-[#71839A] mt-1.5">
            Guiding your journey
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B111E] text-slate-900 dark:text-[#F8FAFC] flex flex-col font-sans transition-colors duration-200 selection:bg-amber-300/40 selection:text-slate-900">
      {toastState && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-[#141E2E] border border-slate-700 dark:border-amber-400/40 text-sm text-white dark:text-[#F8FAFC] shadow-xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-2 duration-200">
          {toastState.kind === 'success' && (
            <div className="w-10 h-10 shrink-0 rounded-full bg-white/5 ring-1 ring-white/10 flex items-center justify-center">
              <MascotArt
                variant="success"
                className="w-8 h-8"
                alt="InfoBuddy cheering after a successful action"
              />
            </div>
          )}
          {toastState.kind === 'success' && (
            <Check className="w-4 h-4 text-emerald-400 dark:text-[#51dcbc] hidden" />
          )}
          <span>{toastState.message}</span>
        </div>
      )}

      <Navbar
        savedCount={savedItems.length}
        onOpenSignIn={() => {
          if (isAuthenticated) navigate('/profile');
          else openSignIn();
        }}
        onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
        onOpenTimetableSidebar={() => {
          setSelectedTimetable('SSC');
          setTimetableView('sidebar');
        }}
      />

      <div className="flex-1 flex flex-col">
        <Routes>
          <Route
            path="/"
            element={
              <HomeScreen
                onSearch={handleSearch}
                onNavigate={(path) => navigate(path.startsWith('/') ? path : `/${path}`)}
                onSelectCollege={handleSelectCollege}
                onOpenCutoff={() => setIsCutoffOpen(true)}
                onOpenClasses={() => setIsClassesOpen(true)}
                onOpenCategoryFilter={handleOpenCategoryFilter}
                onOpenSignIn={() => openSignIn()}
                onOpenTimetable={(label) => {
                  setSelectedTimetable(label);
                  setTimetableView('sidebar');
                }}
              />
            }
          />
          <Route path="/class/:slug" element={<ClassDetailScreen />} />
          <Route
            path="/search"
            element={
              <SearchResultsScreen
                defaultCategory="all"
                onNavigate={(path) => navigate(path)}
                onSelectCollege={handleSelectCollege}
                savedItemIds={allSavedItemIds}
                onOpenCutoff={() => setIsCutoffOpen(true)}
                onSaveItem={handleToggleSaveItem}
                onOpenSignIn={() => openSignIn()}
              />
            }
          />
          <Route
            path="/colleges"
            element={
              <CategoryResultsPage
                category="colleges"
                onSelectCollege={handleSelectCollege}
                savedItemIds={allSavedItemIds}
                onOpenCategoryFilter={handleOpenCategoryFilter}
                onSaveItem={handleToggleSaveItem}
              />
            }
          />
          <Route
            path="/courses"
            element={
              <CategoryResultsPage
                category="courses"
                onSelectCollege={handleSelectCollege}
                savedItemIds={allSavedItemIds}
                onOpenCategoryFilter={handleOpenCategoryFilter}
                onSaveItem={handleToggleSaveItem}
              />
            }
          />
          <Route
            path="/careers"
            element={
              <CategoryResultsPage
                category="careers"
                onSelectCollege={handleSelectCollege}
                savedItemIds={allSavedItemIds}
                onOpenCategoryFilter={handleOpenCategoryFilter}
                onSaveItem={handleToggleSaveItem}
              />
            }
          />
          <Route
            path="/classes"
            element={
              <CategoryResultsPage
                category="classes"
                onSelectCollege={handleSelectCollege}
                savedItemIds={allSavedItemIds}
                onOpenClasses={() => setIsClassesOpen(true)}
                onSaveItem={handleToggleSaveItem}
              />
            }
          />
          <Route
            path="/cutoffs/law-3yr"
            element={<LawCutoffsPage onSelectCollege={handleSelectCollege} />}
          />
          <Route
            path="/cutoffs"
            element={
              isLaw3Query ? (
                <Navigate to={`/cutoffs/law-3yr${location.search}`} replace />
              ) : (
                <SearchResultsScreen
                  defaultCategory="cutoffs"
                  onNavigate={(path) => navigate(path)}
                  onSelectCollege={handleSelectCollege}
                  savedItemIds={allSavedItemIds}
                  onOpenCutoff={() => setIsCutoffOpen(true)}
                  onSaveItem={handleToggleSaveItem}
                  onOpenSignIn={() => openSignIn()}
                />
              )
            }
          />
          <Route
            path="/college/:slug"
            element={
              <CollegeDetailScreen
                savedItems={savedItems}
                onToggleSave={handleToggleSaveCollege}
                onOpenCompare={handleOpenCompare}
                onNavigate={(path) => navigate(path)}
              />
            }
          />
          <Route
            path="/pdf-resources"
            element={
              <PdfListingScreen
                onNavigate={(path) => {
                  if (path.includes('/cart') || path.includes('/checkout')) {
                    handleGuardedNavigate(
                      path,
                      'Sign in to add resources to your cart and continue.'
                    );
                    return;
                  }
                  navigate(path);
                }}
                onSavePdf={handleToggleSavePdf}
                isSaved={isPdfSaved}
                onToast={showToast}
              />
            }
          />
          <Route
            path="/pdf-resources/:slug"
            element={
              <PdfDetailScreen
                onNavigate={(path) => {
                  if (path.includes('/cart') || path.includes('/checkout')) {
                    handleGuardedNavigate(
                      path,
                      'Sign in to add resources to your cart and continue.'
                    );
                    return;
                  }
                  navigate(path);
                }}
                onSavePdf={handleToggleSavePdf}
                isSaved={isPdfSaved}
                onToast={showToast}
              />
            }
          />
          <Route
            path="/cart"
            element={
              <CartScreen
                onNavigate={(path) => {
                  if (path.includes('/checkout')) {
                    handleGuardedNavigate(path, 'Sign in to proceed to checkout.');
                    return;
                  }
                  navigate(path);
                }}
                onToast={showToast}
              />
            }
          />
          <Route
            path="/checkout"
            element={
              <ProtectedRoute reason="Sign in to complete your checkout.">
                <CheckoutScreen onNavigate={(path) => navigate(path)} onToast={showToast} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-purchases"
            element={
              <ProtectedRoute reason="Sign in to view your purchases.">
                <MyPurchasesScreen onNavigate={(path) => navigate(path)} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute reason="Sign in to view your student profile.">
                <ProfileScreen savedCount={savedItems.length} onToast={showToast} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/saved"
            element={
              <ShortlistScreen
                savedItems={savedItems}
                onRemoveItem={handleRemoveSavedItem}
                onOpenCompare={handleOpenCompare}
                onSelectCollege={handleSelectCollege}
                onNavigate={(path) => navigate(path)}
                onToast={showToast}
              />
            }
          />
          <Route
            path="/help-me-decide"
            element={
              <GuidanceScreen
                onNavigate={(path) => navigate(path)}
                onSelectCollege={handleSelectCollege}
                savedCollegeIds={savedItems.map((i) => i.collegeId).filter(Boolean) as string[]}
                onToggleSave={handleToggleSaveCollege}
                onOpenCompare={handleOpenCompare}
              />
            }
          />
          <Route
            path="/career-roadmap"
            element={
              <CareerRoadmapScreen
                onNavigate={(path) => navigate(path)}
                onSelectCollege={handleSelectCollege}
              />
            }
          />
          <Route
            path="/mentor/:id"
            element={
              <ProtectedRoute reason="Sign in to connect with professionals and book 1:1 sessions.">
                <MentorDetailScreen onNavigate={(path) => navigate(path)} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute reason="Sign in to connect with professionals and book 1:1 sessions.">
                <ConnectScreen onNavigate={(path) => navigate(path)} />
              </ProtectedRoute>
            }
          />

          <Route path="/pdfs" element={<Navigate to="/pdf-resources" replace />} />
          <Route path="/purchases" element={<Navigate to="/my-purchases" replace />} />
          <Route path="/guidance" element={<Navigate to="/help-me-decide" replace />} />
          <Route path="/connect" element={<Navigate to="/dashboard" replace />} />
          <Route path="/explore" element={<Navigate to="/" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      <MobileSidebar
        isOpen={isMobileSidebarOpen}
        onClose={() => setIsMobileSidebarOpen(false)}
        savedCount={savedItems.length}
        onSearch={handleSearch}
        onOpenSignIn={() => {
          if (isAuthenticated) navigate('/profile');
          else openSignIn();
        }}
        onSelectCollege={handleSelectCollege}
        onOpenCategoryFilter={handleOpenCategoryFilter}
        onOpenClasses={() => setIsClassesOpen(true)}
        onOpenCutoff={() => setIsCutoffOpen(true)}
      />

      <TimetableSidebar
        isOpen={timetableView !== null}
        presentation={timetableView ?? 'sidebar'}
        initialTimetable={selectedTimetable}
        onClose={handleCloseTimetableSidebar}
      />

      <CompareModal
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        defaultCollege1={compareColleges.col1}
        defaultCollege2={compareColleges.col2}
      />

      <SignInModal
        isOpen={isSignInOpen}
        onClose={closeSignIn}
        onSave={(name, loc) => {
          showToast(`Signed in as ${name} (${loc})`, 'success');
        }}
      />

      <CutoffModal
        isOpen={isCutoffOpen}
        onClose={() => setIsCutoffOpen(false)}
        onSelectCollege={handleSelectCollege}
        onApplyFilters={handleApplyCutoffFilters}
        onViewAll={handleViewAllCutoffs}
      />

      <ClassesModal
        isOpen={isClassesOpen}
        onClose={() => setIsClassesOpen(false)}
        onApplyFilters={handleApplyClassesFilters}
        onViewAll={handleViewAllClasses}
        onViewClass={(slug) => {
          setIsClassesOpen(false);
          navigate(`/class/${slug}`);
        }}
      />

      <CategoryFilterModal
        isOpen={isCategoryFilterOpen}
        onClose={() => setIsCategoryFilterOpen(false)}
        category={activeCategoryFilter}
        onApplyFilters={handleApplyCategoryFilters}
        onViewAll={handleViewAllCategory}
      />

      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}