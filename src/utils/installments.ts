import { addMonthsClamped, parseLocalDate } from './period';

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export type InstallmentRow = { installmentNumber: number; installmentTotal: number; amount: number; date: string };

export function splitInstallments(totalAmount: number, installments: number, purchaseDateStr: string): InstallmentRow[] {
  const per = Math.round((totalAmount / installments) * 100) / 100;
  const rows: InstallmentRow[] = [];
  let sumSoFar = 0;
  const purchase = parseLocalDate(purchaseDateStr) || new Date();
  for (let i = 1; i <= installments; i++) {
    const amount = i === installments ? Math.round((totalAmount - sumSoFar) * 100) / 100 : per;
    sumSoFar += amount;
    const d = addMonthsClamped(purchase, i - 1);
    const dateStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    rows.push({ installmentNumber: i, installmentTotal: installments, amount, date: dateStr });
  }
  return rows;
}
