/**
 * Renders an opening-hours string so the clock range stays left-to-right even
 * inside an Arabic right-to-left sentence. Without isolation, `9:00–21:00`
 * is reordered as `21:00–9:00` by the bidi algorithm.
 */
export function HoursValue({ value }: { value: string }) {
  const match = value.match(/^(.*?)(\d{1,2}:\d{2}\s*[–-]\s*\d{1,2}:\d{2})$/);

  if (!match) {
    return <>{value}</>;
  }

  return (
    <>
      {match[1]}
      <bdi dir="ltr">{match[2]}</bdi>
    </>
  );
}
