export async function scheduleBillReminder(_input: {
  billId: string;
  name: string;
  amountLabel: string;
  dueAt: number;
  paid?: boolean;
}): Promise<string | null> {
  return null;
}

export async function cancelBillReminder(_billId: string): Promise<void> {}
