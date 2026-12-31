import React from "react";

interface FeatureCellProps {
  title: string;
  desc: string;
  className?: string;
  children: React.ReactNode;
}

export const FeatureCell: React.FC<FeatureCellProps> = ({ title, desc, className = "", children }) => (
  <article className={`flex flex-col min-w-0 ${className}`}>
    <div className="px-6 sm:px-10 pt-10 pb-8">
      <h3 className="text-2xl sm:text-3xl font-medium tracking-tight text-gray-900 dark:text-white">{title}</h3>
      <p className="mt-3 max-w-md text-base leading-relaxed text-gray-600 dark:text-neutral-300">{desc}</p>
    </div>
    {children}
  </article>
);
