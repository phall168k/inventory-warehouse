export const stocks = Array.from(
    { length: 75 },
    (_, index) => ({
        code: `PRD${String(index + 1).padStart(5, '0')}`,
        receipt: 100 + (index % 10) * 50,
        issue: 20 + (index % 5) * 10,
        transfer: 10 + (index % 4) * 5,
        adjustment: 5 + (index % 3) * 2,
    }),
);