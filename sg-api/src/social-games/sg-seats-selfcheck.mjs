/** ponytail: smallest runnable check — active pending_payment holds a seat */

const OCCUPIES = new Set(["paid", "checked_in", "pending_payment"]);

function remaining(capacity, bookings, excludeId) {
  let booked = 0;
  for (const b of bookings) {
    if (!OCCUPIES.has(b.status)) continue;
    if (excludeId && b.id === excludeId) continue;
    booked += b.partySize;
  }
  return Math.max(0, capacity - booked);
}

const capacity = 8;
const bookings = [
  { id: "a", status: "paid", partySize: 3 },
  { id: "b", status: "pending_payment", partySize: 4 },
];
const left = remaining(capacity, bookings);
if (left !== 1) {
  console.error("expected 1 seat left, got", left);
  process.exit(1);
}
console.log("sg-seats-selfcheck ok");