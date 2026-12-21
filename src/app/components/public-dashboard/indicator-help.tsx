"use client";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { InfoCircleIcon } from "@/icons";

interface IndicatorHelpProps {
  title: string;
  description: string;
  formula?: string;
}

export default function IndicatorHelp({
  title,
  description,
  formula,
}: IndicatorHelpProps) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={`Bantuan istilah ${title}`}
        title={`Penjelasan ${title}`}
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-brand-600 focus-visible:outline-2 focus-visible:outline-brand-500 dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-brand-400"
      >
        <InfoCircleIcon className="size-3.5" />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        side="top"
        className="max-w-xs border border-gray-200 p-3.5 text-xs shadow-theme-md dark:border-gray-700"
      >
        <p className="font-semibold text-gray-900 dark:text-white">{title}</p>
        <p className="mt-1 leading-relaxed text-gray-600 dark:text-gray-300">
          {description}
        </p>
        {formula && (
          <div className="mt-2 rounded-lg bg-gray-50 px-2.5 py-1.5 font-mono text-[11px] text-gray-700 dark:bg-gray-800/80 dark:text-gray-300">
            {formula}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
