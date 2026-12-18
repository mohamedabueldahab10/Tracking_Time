import { useEffect, useState } from 'react';
import { cairoDay } from './time';

const currentDay = () => cairoDay(Date.now());

/** Today's date in Cairo. Changes at midnight, also while the screen stays open. */
export function useCairoDay(): string {
  const [day, setDay] = useState(currentDay);
  useEffect(() => {
    const timer = setInterval(() => setDay(currentDay()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return day;
}
