type Line = [account: string, amount: number];
type Step = { title: string; debit: Line[]; credit: Line[] };
const pair = (title: string, d: string, c: string, amount: number): Step => ({title,debit:[[d,amount]],credit:[[c,amount]]});
export type Mode = 'trade' | 'card' | 'electronic' | 'notes' | 'note-loan';

export function settlementSteps(mode: Mode, alternative: boolean): Step[] {
  if (mode === 'trade') return alternative ? [
    pair('掛仕入れ', '仕入','買掛金',30000), pair('仕入返品','買掛金','仕入',6000), pair('支払い','買掛金','普通預金',24000),
  ] : [
    pair('掛売り','売掛金','売上',30000), pair('売上返品','売上','売掛金',6000), pair('回収','普通預金','売掛金',24000),
  ];
  if (mode === 'card') return alternative ? [
    pair('販売','クレジット売掛金','売上',30000),
    {title:'入金', debit:[['普通預金',29100],['支払手数料',900]],credit:[['クレジット売掛金',30000]]},
  ] : [
    {title:'販売',debit:[['クレジット売掛金',29100],['支払手数料',900]], credit:[['売上',30000]]},
    pair('入金','普通預金','クレジット売掛金',29100),
  ];
  if (mode === 'note-loan') return alternative ? [
    pair('手形で借り入れる','普通預金','手形借入金',50000), pair('期日に返済する','手形借入金','当座預金',50000),
  ] : [
    pair('手形を受け取って貸し付ける','手形貸付金','普通預金',50000), pair('期日に回収する','普通預金','手形貸付金',50000),
  ];
  const receivable = mode === 'electronic' ? '電子記録債権' : '受取手形';
  const payable = mode === 'electronic' ? '電子記録債務' : '支払手形';
  return alternative ? [
    pair('支払手段を切り替える','買掛金',payable,24000), pair('期日に支払う',payable,mode === 'notes' ? '当座預金' : '普通預金',24000),
  ] : [
    pair('回収手段を切り替える',receivable,'売掛金',24000), pair('期日に回収する','普通預金',receivable,24000),
  ];
}
