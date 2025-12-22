// =================================================================
// UTILITÁRIOS: EXPORTAÇÕES CENTRALIZADAS
// =================================================================

// Performance
export {
    debounce,
    throttle,
    rafThrottle,
    memoize
} from './performance.js';

// Renderização
export {
    RenderOptimizer
} from './render-optimizer.js';

// Loading States
export {
    LoadingStateManager,
    loadingStateManager,
    showButtonLoading,
    hideButtonLoading
} from './loading-states.js';

// Toast Notifications
export {
    showToast,
    toastSuccess,
    toastError,
    toastWarning,
    toastInfo
} from './toast.js';

// Skeleton Loaders
export {
    createCardSkeleton,
    createListSkeleton,
    createTableSkeleton,
    createDashboardSkeleton,
    addSkeletonStyles
} from './skeleton-loader.js';

// Acessibilidade
export {
    addAriaAttributes,
    addAriaLabel,
    addAriaDescription,
    makeKeyboardAccessible,
    announceToScreenReader,
    enhanceButton,
    enhanceModal,
    enhanceForm,
    enhanceInput,
    FocusManager
} from './accessibility.js';

// Formatadores
export {
    formatDate,
    formatNumber,
    formatPercent,
    formatFileSize,
    formatDuration,
    truncateText,
    capitalize,
    formatProperName
} from './formatters.js';

// Validação de Formulários
export {
    FormValidator,
    ValidationRules,
    createFormValidator
} from './form-validation.js';

// Segurança
export {
    sanitizeString,
    escapeHtml,
    sanitizeInput,
    isSafeString,
    generateCSRFToken,
    validateCSRFToken,
    RateLimiter,
    globalRateLimiter
} from './security.js';

// Logger
export {
    Logger,
    LogLevel,
    logger
} from './logger.js';

// Analytics
export {
    Analytics,
    AnalyticsEvents,
    analytics
} from './analytics.js';

// Storage
export {
    StorageManager,
    Cache
} from './storage.js';

// i18n
export {
    I18n,
    i18n
} from './i18n.js';

// Dev Tools
export {
    inspectAppState,
    clearAllCache,
    exportAppData,
    PerformanceMonitor,
    enableDebugMode,
    disableDebugMode
} from './dev-tools.js';

// Test Helpers
export {
    mockAsync,
    mockError,
    waitForElement,
    simulateEvent,
    simulateClick,
    simulateInput,
    waitForCondition,
    clearDOM,
    createTestElement,
    isVisible,
    containsText
} from './test-helpers.js';

// Otimização de Imagens
export {
    compressImage,
    generateThumbnail,
    supportsWebP,
    optimizeImage,
    isImageFile,
    getImageInfo,
    blobToDataURL,
    dataURLToBlob
} from './image-optimizer.js';

// Lazy Loading de Imagens
export {
    setupLazyImages,
    lazyLoadImage,
    loadImageWithPlaceholder,
    preloadImages,
    getImageDimensions
} from './lazy-image.js';

// Gerenciamento de Sessão
export {
    SessionManager,
    initSessionManager,
    getSessionManager
} from './session-manager.js';

// Auditoria
export {
    AuditLogger,
    AuditActionType,
    AuditSeverity,
    auditLogger,
    auditAction
} from './audit-logger.js';

// HTML Seguro
export {
    setSafeHTML,
    sanitizeHTML,
    createSafeElement,
    safeInnerHTML,
    createElementWithClasses,
    createElementWithHTML
} from './safe-html.js';

// Touch Gestures
export {
    TouchGestureManager,
    createTouchGestures,
    onTouchGesture,
    offTouchGesture,
    isTouchDevice,
    isMobileDevice,
    isTabletDevice
} from './touch-gestures.js';

// Responsividade
export {
    Breakpoints,
    ResponsiveManager,
    getResponsiveManager,
    isMobile,
    isTablet,
    isDesktop,
    applyResponsiveClasses,
    hideOnBreakpoints,
    showOnBreakpoints
} from './responsive.js';

// Error Reporting
export {
    initErrorReporting,
    reportError,
    reportMessage,
    setUserContext,
    addBreadcrumb,
    setErrorReportingEnabled,
    getErrorReportingConfig,
    ReportingServices
} from './error-reporting.js';

// Error Boundary
export {
    createErrorBoundary,
    withErrorBoundary,
    createMultipleErrorBoundaries
} from './error-boundary.js';

// Health Check
export {
    HealthStatus,
    healthChecker,
    initHealthChecks
} from './health-check.js';

// Performance Metrics
export {
    performanceMetrics,
    initPerformanceMetrics
} from './performance-metrics.js';

// Business Metrics
export {
    businessMetrics
} from './business-metrics.js';

// User Behavior
export {
    userBehaviorAnalyzer,
    initUserBehaviorTracking
} from './user-behavior.js';

// Metrics Reports
export {
    metricsReports
} from './metrics-reports.js';

// Service Validation
export {
    validateServices,
    ensureServices,
    withServiceValidation,
    requireService
} from './service-validator.js';
