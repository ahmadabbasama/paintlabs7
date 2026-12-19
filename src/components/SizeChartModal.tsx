import React, { useEffect } from 'react';
import { useShop } from '../context/ShopContext';
import { X, Ruler } from 'lucide-react';

export const SizeChartModal: React.FC = () => {
  const { isSizeChartOpen, setIsSizeChartOpen } = useShop();

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSizeChartOpen) {
        setIsSizeChartOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSizeChartOpen, setIsSizeChartOpen]);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isSizeChartOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isSizeChartOpen]);

  if (!isSizeChartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        onClick={() => setIsSizeChartOpen(false)}
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-xl bg-white rounded-xl shadow-2xl border border-stone-200 overflow-hidden z-10 flex flex-col my-auto max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between bg-[#FBFBFA]">
          <div className="flex items-center gap-2">
            <Ruler className="w-4 h-4 text-stone-800" />
            <h3 className="font-editorial text-lg text-stone-900 font-normal">
              Canvas & Frame Size Chart
            </h3>
          </div>
          <button
            onClick={() => setIsSizeChartOpen(false)}
            className="p-1.5 text-stone-500 hover:text-black rounded-full hover:bg-stone-200 transition-colors"
            aria-label="Close size chart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content with Image Only */}
        <div className="p-3 sm:p-5 overflow-y-auto bg-[#DCDCDC] flex items-center justify-center">
          <img
            src="/size-chart.png?v=3"
            alt="Paint Labs Canvas and Frame Size Chart"
            className="w-full h-auto max-h-[75vh] object-contain rounded-lg mx-auto"
          />
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-stone-200 bg-[#FBFBFA] flex justify-end">
          <button
            onClick={() => setIsSizeChartOpen(false)}
            className="px-5 py-2 text-xs font-semibold text-white bg-[#191918] rounded hover:bg-stone-800 transition-colors"
          >
            Close Chart
          </button>
        </div>
      </div>
    </div>
  );
};
