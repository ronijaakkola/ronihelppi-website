/**
 * The years an experience entry covers, from its machine range
 * ("2022-08" → "2022–", "2017-12/2022-08" → "2017–2022", "2017-02/2017-12" → "2017").
 */
export function yearsOf(datetime: string): string {
  const [start, end] = datetime.split('/').map((part) => part.slice(0, 4));
  if (!end) return `${start}–`;
  return start === end ? start : `${start}–${end}`;
}
