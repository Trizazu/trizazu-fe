export interface PackageMoneyInput {
  expectedTotalCost: number;
  sellingPricePerSeat: number;
  totalSeats: number;
}

export interface ExpenseAmount {
  amount: number;
}

export interface PackageFigures {
  expectedCostPerSeat: number;
  potentialTotalRevenue: number;
  expectedProfit: number;
  totalActualExpenses: number;
  remainingBudget: number;
  revenueAfterExpenses: number;
}

export function packageFigures(pkg: PackageMoneyInput, expenses: ExpenseAmount[]): PackageFigures {
  const potentialTotalRevenue = pkg.sellingPricePerSeat * pkg.totalSeats;
  const totalActualExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);

  return {
    expectedCostPerSeat: pkg.expectedTotalCost / pkg.totalSeats,
    potentialTotalRevenue,
    expectedProfit: potentialTotalRevenue - pkg.expectedTotalCost,
    totalActualExpenses,
    remainingBudget: pkg.expectedTotalCost - totalActualExpenses,
    revenueAfterExpenses: potentialTotalRevenue - totalActualExpenses,
  };
}

export function formatInr(amount: number): string {
  if (!Number.isFinite(amount)) return '—';
  const fractionDigits = Number.isInteger(amount) ? 0 : 2;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDateOnly(value?: string): string {
  if (!value) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return '—';
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function todayDateInput(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function durationLabel(days: number, nights: number): string {
  return `${days}D/${nights}N`;
}

export function nightsFromDays(days: string): string {
  if (!/^\d+$/.test(days.trim())) return '';
  const value = Number(days);
  if (value < 1) return '';
  return String(value - 1);
}

export function daysFromNights(nights: string): string {
  if (!/^\d+$/.test(nights.trim())) return '';
  return String(Number(nights) + 1);
}

export function addDaysToDateOnly(value: string, days: number): string {
  if (!isRealDate(value) || !Number.isInteger(days)) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return '';
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function nightsBetweenDates(departureDate: string, returnDate: string): string {
  if (!isRealDate(departureDate) || !isRealDate(returnDate) || returnDate < departureDate) return '';
  const start = Date.UTC(
    Number(departureDate.slice(0, 4)),
    Number(departureDate.slice(5, 7)) - 1,
    Number(departureDate.slice(8, 10)),
  );
  const end = Date.UTC(
    Number(returnDate.slice(0, 4)),
    Number(returnDate.slice(5, 7)) - 1,
    Number(returnDate.slice(8, 10)),
  );
  return String(Math.round((end - start) / 86_400_000));
}

export function applyPackageField(
  current: PackageFormValues,
  key: keyof PackageFormValues,
  value: string,
): PackageFormValues {
  const next = { ...current, [key]: value };

  if (key === 'days') {
    next.nights = nightsFromDays(value);
  } else if (key === 'nights' && !current.days.trim()) {
    next.days = daysFromNights(value);
  }

  if (key === 'returnDate') {
    if (next.departureDate && next.returnDate) {
      const nights = nightsBetweenDates(next.departureDate, next.returnDate);
      if (nights !== '') {
        next.nights = nights;
        next.days = daysFromNights(nights);
      }
    } else if (!next.departureDate && next.returnDate && /^\d+$/.test(next.nights.trim())) {
      next.departureDate = addDaysToDateOnly(next.returnDate, -Number(next.nights));
    }
    return next;
  }

  if (
    (key === 'days' || key === 'nights' || key === 'departureDate') &&
    next.departureDate &&
    /^\d+$/.test(next.nights.trim())
  ) {
    next.returnDate = addDaysToDateOnly(next.departureDate, Number(next.nights));
  } else if (key === 'nights' && !next.departureDate && next.returnDate && /^\d+$/.test(value.trim())) {
    next.departureDate = addDaysToDateOnly(next.returnDate, -Number(value));
  }

  return next;
}

export interface PackageFormValues {
  name: string;
  destination: string;
  days: string;
  nights: string;
  departureDate: string;
  returnDate: string;
  totalSeats: string;
  expectedTotalCost: string;
  sellingPricePerSeat: string;
  minimumSellingPricePerSeat: string;
}

export type PackageFormErrors = Partial<Record<keyof PackageFormValues, string>>;

function isWholeNumber(value: string): boolean {
  return /^\d+$/.test(value.trim());
}

function isPositiveMoney(value: string): boolean {
  return /^\d+(\.\d{1,2})?$/.test(value.trim()) && Number(value) > 0;
}

function isRealDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function validatePackageForm(values: PackageFormValues): PackageFormErrors {
  const errors: PackageFormErrors = {};

  if (!values.name.trim()) errors.name = 'Package name is required';
  if (!values.destination.trim()) errors.destination = 'Destination is required';

  if (!values.days.trim() || !isWholeNumber(values.days) || Number(values.days) < 1) {
    errors.days = 'Enter a whole number of days, at least 1';
  }
  if (!values.nights.trim() || !isWholeNumber(values.nights)) {
    errors.nights = 'Enter a whole number of nights, 0 or more';
  }

  if (!values.departureDate) errors.departureDate = 'Departure date is required';
  else if (!isRealDate(values.departureDate)) errors.departureDate = 'Departure date must be a valid date';

  if (!values.returnDate) errors.returnDate = 'Return date is required';
  else if (!isRealDate(values.returnDate)) errors.returnDate = 'Return date must be a valid date';
  else if (values.departureDate && values.returnDate < values.departureDate) {
    errors.returnDate = 'Return date must be on or after the departure date';
  }

  if (!values.totalSeats.trim() || !isWholeNumber(values.totalSeats) || Number(values.totalSeats) < 1) {
    errors.totalSeats = 'Enter a whole number of seats, at least 1';
  }
  if (!isPositiveMoney(values.expectedTotalCost)) {
    errors.expectedTotalCost = 'Enter an expected trip cost greater than 0';
  }
  if (!isPositiveMoney(values.sellingPricePerSeat)) {
    errors.sellingPricePerSeat = 'Enter a selling price per seat greater than 0';
  }
  if (!isPositiveMoney(values.minimumSellingPricePerSeat)) {
    errors.minimumSellingPricePerSeat = 'Enter a minimum price per seat greater than 0';
  } else if (
    isPositiveMoney(values.sellingPricePerSeat) &&
    Number(values.minimumSellingPricePerSeat) > Number(values.sellingPricePerSeat)
  ) {
    errors.minimumSellingPricePerSeat = 'Minimum price cannot be higher than the selling price';
  }

  return errors;
}

export function validateExpensePayment(values: { amount: string; date: string; bill?: File | null }) {
  const errors: Partial<Record<'amount' | 'date' | 'bill', string>> = {};
  if (!isPositiveMoney(values.amount)) errors.amount = 'Enter a price greater than 0';
  if (!values.date) errors.date = 'Date is required';
  else if (!isRealDate(values.date)) errors.date = 'Date must be a valid date';
  if (values.bill) {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowed.includes(values.bill.type)) errors.bill = 'Bill must be a JPG, PNG, WEBP, or PDF file';
    else if (values.bill.size > 5 * 1024 * 1024) errors.bill = 'Bill must be 5 MB or smaller';
  }
  return errors;
}
