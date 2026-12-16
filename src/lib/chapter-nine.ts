const purchasePrice = 1_200;
const salePrice = 1_800;

export function merchandiseEntry(mode: 'three' | 'freight' | 'returns', sells: boolean, input: number) {
  const merchandise = (sells ? salePrice : purchasePrice) * (mode === 'freight' ? (sells ? 4 : 6) : input);
  const shipping = mode === 'freight' ? input : 0;
  const rows = mode === 'returns'
    ? sells
      ? [[ '借方', '売上', merchandise ], [ '貸方', '現金', merchandise ]]
      : [[ '借方', '現金', merchandise ], [ '貸方', '仕入', merchandise ]]
    : sells
      ? [[ '借方', '現金', merchandise ], [ '貸方', '売上', merchandise ],
         ...(shipping ? [['借方', '発送費', shipping], ['貸方', '現金', shipping]] : [])]
      : [[ '借方', '仕入', merchandise + shipping ], [ '貸方', '現金', merchandise + shipping ]];
  return { merchandise, shipping, rows: rows as [string, string, number][] };
}
