import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
  title?: string;
  showBackButton?: boolean;
  onBack?: () => void;
}

const Layout: React.FC<LayoutProps> = ({ 
  children, 
  title, 
  showBackButton = false, 
  onBack 
}) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-100">
      {/* Header */}
      {(title || showBackButton) && (
        <header className="bg-white shadow-sm border-b border-secondary-200">
          <div className="max-w-md mx-auto px-4 py-4 flex items-center justify-between">
            {showBackButton && (
              <button
                onClick={onBack}
                className="p-2 rounded-lg text-secondary-600 hover:bg-secondary-100 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
            )}
            {title && (
              <h1 className="text-xl font-semibold text-secondary-800 text-center flex-1">
                {title}
              </h1>
            )}
            {showBackButton && <div className="w-10" />} {/* Spacer for centering */}
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className="max-w-md mx-auto p-4">
        {children}
      </main>
    </div>
  );
};

export default Layout;
