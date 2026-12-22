import { create } from 'zustand';

const useValues = create<Record<string, unknown>>()(() => ({}));

/**
 * useState whose value lives outside the component: the PDF report draws a second copy of a
 * result view and has to show the same choices (picked curves, units) as the one on screen.
 */
export function useSharedState<T>(key: string, initial: T): [T, (v: T) => void] {
  const value = useValues((s) => (key in s ? (s[key] as T) : initial));
  return [value, (v) => useValues.setState({ [key]: v })];
}
