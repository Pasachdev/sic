import React, { useState } from 'react';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import { useAuth } from '../../hooks/useAuth';

export const PageWrapper = ({
  title,
  subtitle,
  action,
  breadcrumbs,
  children,
  showSidebar = true,
}) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { isAuthenticated } = useAuth();

  const displaySidebar = isAuthenticated && showSidebar;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar
        onMenuToggle={() => setIsSidebarOpen(!isSidebarOpen)}
        isSidebarOpen={isSidebarOpen}
      />

      <div className="flex-1 flex">
        {displaySidebar && (
          <Sidebar
            isOpen={isSidebarOpen}
            onClose={() => setIsSidebarOpen(false)}
          />
        )}

        <main
          className={`flex-1 transition-all duration-200 ${
            displaySidebar ? 'lg:pl-64' : ''
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Header section if title or action provided */}
            {(title || action || breadcrumbs) && (
              <div className="mb-6 sm:flex sm:items-center sm:justify-between">
                <div>
                  {breadcrumbs && (
                    <div className="mb-2 text-xs font-medium text-slate-500">
                      {breadcrumbs}
                    </div>
                  )}
                  {title && (
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                      {title}
                    </h1>
                  )}
                  {subtitle && (
                    <p className="mt-1 text-sm text-slate-500 max-w-2xl">
                      {subtitle}
                    </p>
                  )}
                </div>

                {action && (
                  <div className="mt-4 sm:mt-0 flex items-center gap-3">
                    {action}
                  </div>
                )}
              </div>
            )}

            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default PageWrapper;
