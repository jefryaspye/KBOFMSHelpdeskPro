
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { pullReportsFromSupabase, syncReportsToSupabase } from '../services/supabaseService';
import { analyzeReport } from '../services/geminiService';
import { ReportData } from '../types';

// --- Supabase Hooks ---

export const useSupabasePull = () => {
  return useMutation({
    mutationFn: pullReportsFromSupabase,
    onSuccess: (data) => {
      // You can handle side effects here or in the component
      if (!data) {
        throw new Error("No data returned from pull");
      }
    }
  });
};

export const useSupabasePush = () => {
  return useMutation({
    mutationFn: (reports: Record<string, ReportData>) => syncReportsToSupabase(reports),
  });
};

// --- Gemini Hooks ---

export const useGeminiAnalysis = () => {
  return useMutation({
    mutationFn: (data: ReportData) => analyzeReport(data),
  });
};
