import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date) {
  return new Intl.DateTimeFormat('ar-SA', {
    dateStyle: 'full',
  }).format(date);
}

export function formatTime(time: string) {
  return new Intl.DateTimeFormat('ar-SA', {
    timeStyle: 'short',
  }).format(new Date(`2000-01-01T${time}`));
}
