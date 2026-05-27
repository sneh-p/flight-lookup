function getLocalTimeFromUTC(unixTimestamp, timezoneOffsetHours) {
  const utcDate = new Date(unixTimestamp * 1000);
  const localDate = new Date(utcDate.getTime() + (timezoneOffsetHours * 60 * 60 * 1000));
  const hours = localDate.getUTCHours().toString().padStart(2, '0');
  const minutes = localDate.getUTCMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
}

const testTime = 1779677100; // Mon, 25 May 2026 02:45:00 UTC

const tests = [
  { name: "Wellington (WLG)", lon: 174.80, expectedOffset: 12, expectedTime: "14:45" },
  { name: "Toronto (YYZ)", lon: -79.62, expectedOffset: -5, expectedTime: "21:45" },
  { name: "London (LHR)", lon: -0.45, expectedOffset: 0, expectedTime: "02:45" },
  { name: "New Delhi (DEL)", lon: 77.10, expectedOffset: 5, expectedTime: "07:45" }
];

for (const t of tests) {
  const calculatedOffset = Math.round(t.lon / 15);
  const calculatedTime = getLocalTimeFromUTC(testTime, calculatedOffset);
  console.log(`${t.name}:`);
  console.log("  Calculated Offset:", calculatedOffset, `(Expected: ${t.expectedOffset})`);
  console.log("  Calculated Time:", calculatedTime, `(Expected: ${t.expectedTime})`);
}
